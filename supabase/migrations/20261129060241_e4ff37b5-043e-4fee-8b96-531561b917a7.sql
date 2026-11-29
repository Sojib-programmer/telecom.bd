-- Guest COD checkout + public-shop filters (rewritten 29 Nov 2026).
--
-- The guest_checkout_cart function here is the scoped version the app code
-- calls: (_full_name, _buyer_phone, _district, _address, _items, _notes)
-- returning jsonb {order_id, order_number}. An earlier draft of this file
-- defined a different 4-parameter signature returning uuid and a later
-- migration revoked anon access, which would have broken guest checkout
-- entirely; both are replaced by this file.
--
-- The "clear all product photos" UPDATE that was in the earlier draft is
-- DELIBERATELY NOT in this file: it removes every product photo from the
-- live site and needs Sojib's explicit confirm first (see
-- supabase-changes-needed.md §3).
--
-- Apply in the Supabase SQL Editor for project nzunaidfexphsqnhnbim.

-- (a) Allow guest orders: buyer_id NULL means "guest order, no account".
ALTER TABLE public.marketplace_orders ALTER COLUMN buyer_id DROP NOT NULL;

-- (b) Guest checkout function.
CREATE OR REPLACE FUNCTION public.guest_checkout_cart(
  _full_name text,
  _buyer_phone text,
  _district text,
  _address text,
  _items jsonb,               -- [{"product_id": "<uuid>", "qty": <int>}, ...]
  _notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_order uuid; v_number text; v_subtotal numeric := 0; v_shipping numeric := 0;
  r record; v_comm numeric; v_comm_amt numeric; v_line numeric; v_item_id uuid;
  v_flat numeric; v_free_above numeric; v_addr jsonb;
BEGIN
  IF _full_name IS NULL OR length(btrim(_full_name)) < 2 THEN RAISE EXCEPTION 'Full name required'; END IF;
  IF _buyer_phone IS NULL OR btrim(_buyer_phone) !~ '^01[0-9]{9}$' THEN RAISE EXCEPTION 'Enter a valid BD phone (01XXXXXXXXX)'; END IF;
  IF _district IS NULL OR length(btrim(_district)) < 2 THEN RAISE EXCEPTION 'District required'; END IF;
  IF _address IS NULL OR length(btrim(_address)) < 5 THEN RAISE EXCEPTION 'Address required'; END IF;
  IF _items IS NULL OR jsonb_array_length(_items) = 0 THEN RAISE EXCEPTION 'Cart is empty'; END IF;

  v_addr := jsonb_build_object('full_name', btrim(_full_name), 'district', btrim(_district), 'address', btrim(_address));

  SELECT (value->>'flat_fee_bdt')::numeric, (value->>'free_above_bdt')::numeric
    INTO v_flat, v_free_above FROM public.platform_settings WHERE key = 'shipping';
  v_flat := COALESCE(v_flat, 80); v_free_above := COALESCE(v_free_above, 3000);

  -- Lock the ordered products first so concurrent guests cannot oversell.
  PERFORM 1 FROM public.products p
    WHERE p.id IN (SELECT (e->>'product_id')::uuid FROM jsonb_array_elements(_items) e)
    FOR UPDATE OF p;

  FOR r IN
    SELECT p.id AS product_id, p.title, p.stock_qty, p.status, p.min_order_qty,
           p.price_bdt, p.seller_id, p.category_id, (e->>'qty')::int AS qty
    FROM jsonb_array_elements(_items) e
    JOIN public.products p ON p.id = (e->>'product_id')::uuid
  LOOP
    IF r.status <> 'active' THEN RAISE EXCEPTION 'Product no longer available: %', r.title; END IF;
    IF r.qty < COALESCE(r.min_order_qty, 1) THEN
      RAISE EXCEPTION 'Minimum order quantity for % is %', r.title, r.min_order_qty;
    END IF;
    IF r.qty > r.stock_qty THEN RAISE EXCEPTION 'Insufficient stock for %', r.title; END IF;
    v_subtotal := v_subtotal + (r.qty * r.price_bdt);
  END LOOP;
  IF v_subtotal <= 0 THEN RAISE EXCEPTION 'Cart is empty'; END IF;
  v_shipping := CASE WHEN v_subtotal >= v_free_above THEN 0 ELSE v_flat END;

  INSERT INTO public.marketplace_orders (buyer_id, subtotal_bdt, shipping_fee_bdt, total_bdt, payment_method,
    payment_status, shipping_address, buyer_phone, notes, payment_channel, payment_reference)
  VALUES (NULL, v_subtotal, v_shipping, v_subtotal + v_shipping, 'cod',
    'cod_pending', v_addr, btrim(_buyer_phone), _notes, NULL, NULL)
  RETURNING id INTO v_order;

  SELECT order_number INTO v_number FROM public.marketplace_orders WHERE id = v_order;

  FOR r IN
    SELECT p.id AS product_id, p.title, p.seller_id, p.category_id,
           (e->>'qty')::int AS qty, p.price_bdt
    FROM jsonb_array_elements(_items) e
    JOIN public.products p ON p.id = (e->>'product_id')::uuid
  LOOP
    v_comm := public.mkt_commission_percent(r.seller_id, r.category_id);
    v_line := r.qty * r.price_bdt;
    v_comm_amt := round(v_line * v_comm / 100.0, 2);
    INSERT INTO public.marketplace_order_items (order_id, seller_id, product_id, title_snapshot, unit_price_bdt, qty,
      line_total_bdt, commission_percent, commission_amount_bdt, seller_payout_bdt)
    VALUES (v_order, r.seller_id, r.product_id, r.title, r.price_bdt, r.qty, v_line, v_comm, v_comm_amt, v_line - v_comm_amt)
    RETURNING id INTO v_item_id;
    UPDATE public.products SET stock_qty = stock_qty - r.qty WHERE id = r.product_id;
    INSERT INTO public.seller_commission_ledger (seller_id, order_item_id, entry_type, amount_bdt, status, period_month)
    VALUES (r.seller_id, v_item_id, 'cod_owed', v_comm_amt, 'accrued', date_trunc('month', now())::date);
  END LOOP;

  RETURN jsonb_build_object('order_id', v_order, 'order_number', v_number);
END $function$;

REVOKE ALL ON FUNCTION public.guest_checkout_cart(text, text, text, text, jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.guest_checkout_cart(text, text, text, text, jsonb, text) TO anon, authenticated;

-- Public shop listings: verified sellers with a real name only.
-- Placeholder shops (e.g. "Ps") and unverified shops never reach public pages.
CREATE OR REPLACE FUNCTION public.public_shops()
RETURNS TABLE(id uuid, business_name text, slug text, district text, description text, logo_url text, banner_url text, reliability_score numeric, is_verified boolean, live_listings bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.id, s.business_name, s.slug, s.district, s.description,
         s.logo_url, s.banner_url,
         (SELECT avg(r.stars) FROM public.ratings r WHERE r.supplier_id = s.id),
         s.is_verified, count(p.id)
  FROM public.suppliers s
  JOIN public.products p ON p.seller_id = s.id AND p.status = 'active'
  WHERE s.approval_status = 'approved'
    AND s.is_verified
    AND s.slug IS NOT NULL
    AND length(btrim(s.business_name)) >= 3
  GROUP BY s.id
  ORDER BY count(p.id) DESC, s.business_name;
$$;

CREATE OR REPLACE FUNCTION public.public_shop(_slug text)
RETURNS TABLE(id uuid, business_name text, slug text, district text, description text, logo_url text, banner_url text, reliability_score numeric, is_verified boolean, created_at timestamp with time zone, live_listings bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.id, s.business_name, s.slug, s.district, s.description,
         s.logo_url, s.banner_url,
         (SELECT avg(r.stars) FROM public.ratings r WHERE r.supplier_id = s.id),
         s.is_verified, s.created_at,
         (SELECT count(*) FROM public.products p WHERE p.seller_id = s.id AND p.status = 'active')
  FROM public.suppliers s
  WHERE lower(s.slug) = lower(btrim(_slug))
    AND s.approval_status = 'approved'
    AND s.is_verified
    AND length(btrim(s.business_name)) >= 3;
$$;

CREATE OR REPLACE FUNCTION public.public_seller_card(_seller_id uuid)
RETURNS TABLE(id uuid, business_name text, slug text, district text, reliability_score numeric, is_verified boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.id, s.business_name, s.slug, s.district,
         (SELECT avg(r.stars) FROM public.ratings r WHERE r.supplier_id = s.id),
         s.is_verified
  FROM public.suppliers s
  WHERE s.id = _seller_id
    AND s.approval_status = 'approved'
    AND s.is_verified
    AND length(btrim(s.business_name)) >= 3
    AND EXISTS (SELECT 1 FROM public.products p WHERE p.seller_id = s.id AND p.status = 'active');
$$;

-- Device names that already contain the brand: strip the duplicated prefix.
UPDATE public.device_models
SET model_name = btrim(substr(model_name, length(brand) + 1))
WHERE brand IN ('Oppo', 'Vivo')
  AND model_name ILIKE brand || ' %';
