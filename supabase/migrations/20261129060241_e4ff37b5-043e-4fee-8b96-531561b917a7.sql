ALTER TABLE public.marketplace_orders ALTER COLUMN buyer_id DROP NOT NULL;

CREATE OR REPLACE FUNCTION public.guest_checkout_cart(
  _items jsonb,
  _shipping_address jsonb,
  _buyer_phone text,
  _notes text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order uuid;
  v_subtotal numeric := 0;
  v_shipping numeric := 0;
  v_flat numeric;
  v_free_above numeric;
  v_comm numeric;
  v_comm_amt numeric;
  v_line numeric;
  r record;
BEGIN
  IF _items IS NULL OR jsonb_typeof(_items) <> 'array'
     OR jsonb_array_length(_items) < 1 OR jsonb_array_length(_items) > 50 THEN
    RAISE EXCEPTION 'Cart is empty or too large';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_to_recordset(_items) AS x(product_id uuid, qty integer)
    WHERE product_id IS NULL OR qty IS NULL OR qty < 1 OR qty > 100
  ) THEN
    RAISE EXCEPTION 'Invalid cart item';
  END IF;

  IF (SELECT count(*) FROM jsonb_to_recordset(_items) AS x(product_id uuid, qty integer))
     <> (SELECT count(DISTINCT product_id) FROM jsonb_to_recordset(_items) AS x(product_id uuid, qty integer)) THEN
    RAISE EXCEPTION 'Duplicate cart item';
  END IF;

  IF _buyer_phone IS NULL OR btrim(_buyer_phone) !~ '^01[0-9]{9}$' THEN
    RAISE EXCEPTION 'Enter a valid BD phone (01XXXXXXXXX)';
  END IF;
  IF _shipping_address IS NULL
     OR length(btrim(COALESCE(_shipping_address->>'full_name', ''))) NOT BETWEEN 2 AND 100
     OR length(btrim(COALESCE(_shipping_address->>'district', ''))) NOT BETWEEN 2 AND 60
     OR length(btrim(COALESCE(_shipping_address->>'address', ''))) NOT BETWEEN 5 AND 300 THEN
    RAISE EXCEPTION 'Valid shipping name, district and address required';
  END IF;
  IF length(COALESCE(_notes, '')) > 500 THEN
    RAISE EXCEPTION 'Notes must be at most 500 characters';
  END IF;

  SELECT (value->>'flat_fee_bdt')::numeric, (value->>'free_above_bdt')::numeric
    INTO v_flat, v_free_above
    FROM public.platform_settings WHERE key = 'shipping';
  v_flat := COALESCE(v_flat, 80);
  v_free_above := COALESCE(v_free_above, 3000);

  FOR r IN
    SELECT p.id AS product_id, p.title, p.stock_qty, p.status, p.min_order_qty,
           p.price_bdt, x.qty
    FROM jsonb_to_recordset(_items) AS x(product_id uuid, qty integer)
    JOIN public.products p ON p.id = x.product_id
    ORDER BY p.id
    FOR UPDATE OF p
  LOOP
    IF r.status <> 'active' THEN
      RAISE EXCEPTION 'Product no longer available: %', r.title;
    END IF;
    IF r.qty < COALESCE(r.min_order_qty, 1) THEN
      RAISE EXCEPTION 'Minimum order quantity for % is %', r.title, r.min_order_qty;
    END IF;
    IF r.qty > r.stock_qty THEN
      RAISE EXCEPTION 'Insufficient stock for %', r.title;
    END IF;
    v_subtotal := v_subtotal + (r.qty * r.price_bdt);
  END LOOP;

  IF v_subtotal <= 0 THEN
    RAISE EXCEPTION 'Cart is empty';
  END IF;
  v_shipping := CASE WHEN v_subtotal >= v_free_above THEN 0 ELSE v_flat END;

  INSERT INTO public.marketplace_orders (
    buyer_id, subtotal_bdt, shipping_fee_bdt, total_bdt,
    payment_method, payment_status, shipping_address, buyer_phone, notes,
    payment_channel, payment_reference
  ) VALUES (
    NULL, v_subtotal, v_shipping, v_subtotal + v_shipping,
    'cod', 'cod_pending',
    jsonb_build_object(
      'full_name', btrim(_shipping_address->>'full_name'),
      'district', btrim(_shipping_address->>'district'),
      'address', btrim(_shipping_address->>'address'),
      'guest', true
    ),
    btrim(_buyer_phone), NULLIF(btrim(COALESCE(_notes, '')), ''), NULL, NULL
  ) RETURNING id INTO v_order;

  FOR r IN
    SELECT p.id AS product_id, p.title, p.seller_id, p.category_id, p.price_bdt, x.qty
    FROM jsonb_to_recordset(_items) AS x(product_id uuid, qty integer)
    JOIN public.products p ON p.id = x.product_id
    ORDER BY p.id
  LOOP
    v_comm := public.mkt_commission_percent(r.seller_id, r.category_id);
    v_line := r.qty * r.price_bdt;
    v_comm_amt := round(v_line * v_comm / 100.0, 2);
    INSERT INTO public.marketplace_order_items (
      order_id, seller_id, product_id, title_snapshot, unit_price_bdt, qty,
      line_total_bdt, commission_percent, commission_amount_bdt, seller_payout_bdt
    ) VALUES (
      v_order, r.seller_id, r.product_id, r.title, r.price_bdt, r.qty,
      v_line, v_comm, v_comm_amt, v_line - v_comm_amt
    );
    UPDATE public.products SET stock_qty = stock_qty - r.qty WHERE id = r.product_id;
  END LOOP;

  RETURN v_order;
END;
$$;

REVOKE ALL ON FUNCTION public.guest_checkout_cart(jsonb,jsonb,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.guest_checkout_cart(jsonb,jsonb,text,text) TO anon;
GRANT EXECUTE ON FUNCTION public.guest_checkout_cart(jsonb,jsonb,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.guest_checkout_cart(jsonb,jsonb,text,text) TO service_role;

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

UPDATE public.device_models
SET model_name = btrim(substr(model_name, length(brand) + 1))
WHERE brand IN ('Oppo', 'Vivo')
  AND model_name ILIKE brand || ' %';

UPDATE public.products
SET images = '{}'
WHERE EXISTS (
  SELECT 1 FROM unnest(images) AS image_url
  WHERE image_url LIKE '/products/%'
);
