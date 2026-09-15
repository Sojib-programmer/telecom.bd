CREATE TABLE IF NOT EXISTS public.platform_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.platform_settings TO anon;
GRANT SELECT ON public.platform_settings TO authenticated;
GRANT ALL ON public.platform_settings TO service_role;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS settings_read ON public.platform_settings;
CREATE POLICY settings_read ON public.platform_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS settings_admin_write ON public.platform_settings;
CREATE POLICY settings_admin_write ON public.platform_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

INSERT INTO public.platform_settings (key, value) VALUES
  ('shipping', '{"flat_fee_bdt":80,"free_above_bdt":3000}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- remove test orders from end-to-end checks
DELETE FROM public.seller_commission_ledger WHERE order_item_id IN (
  SELECT i.id FROM public.marketplace_order_items i
  JOIN public.marketplace_orders o ON o.id = i.order_id
  WHERE o.order_number IN ('TB-260915-49444C','TB-260915-817EAE')
);
DELETE FROM public.marketplace_order_items WHERE order_id IN (
  SELECT id FROM public.marketplace_orders WHERE order_number IN ('TB-260915-49444C','TB-260915-817EAE')
);
DELETE FROM public.marketplace_orders WHERE order_number IN ('TB-260915-49444C','TB-260915-817EAE');

-- block reuse of a mobile wallet transaction id
CREATE UNIQUE INDEX IF NOT EXISTS mkt_orders_payment_reference_uniq
  ON public.marketplace_orders (lower(btrim(payment_reference)))
  WHERE payment_reference IS NOT NULL AND btrim(payment_reference) <> '';

CREATE OR REPLACE FUNCTION public.checkout_cart(_payment_method mkt_payment_method, _shipping_address jsonb, _buyer_phone text, _notes text DEFAULT NULL::text, _payment_channel text DEFAULT NULL::text, _payment_reference text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_cart uuid; v_order uuid; v_subtotal numeric := 0; v_shipping numeric := 0;
  r record; v_comm numeric; v_comm_amt numeric; v_line numeric; v_item_id uuid;
  v_flat numeric; v_free_above numeric;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _buyer_phone IS NULL OR length(trim(_buyer_phone)) < 8 THEN RAISE EXCEPTION 'Buyer phone required'; END IF;
  IF _shipping_address IS NULL THEN RAISE EXCEPTION 'Shipping address required'; END IF;
  IF _payment_method = 'online' THEN
    IF COALESCE(btrim(_payment_channel),'') NOT IN ('bkash','nagad','rocket') THEN
      RAISE EXCEPTION 'Choose bKash, Nagad or Rocket';
    END IF;
    IF length(COALESCE(btrim(_payment_reference),'')) < 6 THEN
      RAISE EXCEPTION 'Enter the transaction ID from your payment app';
    END IF;
    IF EXISTS (SELECT 1 FROM public.marketplace_orders
               WHERE lower(btrim(payment_reference)) = lower(btrim(_payment_reference))) THEN
      RAISE EXCEPTION 'This transaction ID has already been used on another order';
    END IF;
  END IF;

  SELECT (value->>'flat_fee_bdt')::numeric, (value->>'free_above_bdt')::numeric
    INTO v_flat, v_free_above FROM public.platform_settings WHERE key = 'shipping';
  v_flat := COALESCE(v_flat, 80); v_free_above := COALESCE(v_free_above, 3000);

  SELECT id INTO v_cart FROM public.carts WHERE buyer_id = auth.uid();
  IF v_cart IS NULL THEN RAISE EXCEPTION 'Cart is empty'; END IF;

  PERFORM 1 FROM public.products p JOIN public.cart_items ci ON ci.product_id = p.id WHERE ci.cart_id = v_cart FOR UPDATE OF p;

  -- always bill the live listing price
  UPDATE public.cart_items ci SET unit_price_snapshot = p.price_bdt
    FROM public.products p WHERE p.id = ci.product_id AND ci.cart_id = v_cart;

  FOR r IN SELECT ci.product_id, ci.qty, ci.unit_price_snapshot, p.title, p.stock_qty, p.status, p.min_order_qty
    FROM public.cart_items ci JOIN public.products p ON p.id = ci.product_id WHERE ci.cart_id = v_cart
  LOOP
    IF r.status <> 'active' THEN RAISE EXCEPTION 'Product no longer available: %', r.title; END IF;
    IF r.qty < COALESCE(r.min_order_qty,1) THEN
      RAISE EXCEPTION 'Minimum order quantity for % is %', r.title, r.min_order_qty;
    END IF;
    IF r.qty > r.stock_qty THEN RAISE EXCEPTION 'Insufficient stock for %', r.title; END IF;
    v_subtotal := v_subtotal + (r.qty * r.unit_price_snapshot);
  END LOOP;
  IF v_subtotal <= 0 THEN RAISE EXCEPTION 'Cart is empty'; END IF;
  v_shipping := CASE WHEN v_subtotal >= v_free_above THEN 0 ELSE v_flat END;

  INSERT INTO public.marketplace_orders (buyer_id, subtotal_bdt, shipping_fee_bdt, total_bdt, payment_method,
    payment_status, shipping_address, buyer_phone, notes, payment_channel, payment_reference)
  VALUES (auth.uid(), v_subtotal, v_shipping, v_subtotal + v_shipping, _payment_method,
    CASE WHEN _payment_method = 'cod' THEN 'cod_pending'::public.mkt_payment_status ELSE 'pending'::public.mkt_payment_status END,
    _shipping_address, _buyer_phone, _notes,
    CASE WHEN _payment_method = 'online' THEN btrim(_payment_channel) ELSE NULL END,
    CASE WHEN _payment_method = 'online' THEN btrim(_payment_reference) ELSE NULL END)
  RETURNING id INTO v_order;

  FOR r IN SELECT ci.product_id, ci.qty, ci.unit_price_snapshot, p.title, p.seller_id, p.category_id
    FROM public.cart_items ci JOIN public.products p ON p.id = ci.product_id WHERE ci.cart_id = v_cart
  LOOP
    v_comm := public.mkt_commission_percent(r.seller_id, r.category_id);
    v_line := r.qty * r.unit_price_snapshot;
    v_comm_amt := round(v_line * v_comm / 100.0, 2);
    INSERT INTO public.marketplace_order_items (order_id, seller_id, product_id, title_snapshot, unit_price_bdt, qty,
      line_total_bdt, commission_percent, commission_amount_bdt, seller_payout_bdt)
    VALUES (v_order, r.seller_id, r.product_id, r.title, r.unit_price_snapshot, r.qty, v_line, v_comm, v_comm_amt, v_line - v_comm_amt)
    RETURNING id INTO v_item_id;
    UPDATE public.products SET stock_qty = stock_qty - r.qty WHERE id = r.product_id;
    IF _payment_method = 'cod' THEN
      INSERT INTO public.seller_commission_ledger (seller_id, order_item_id, entry_type, amount_bdt, status, period_month)
      VALUES (r.seller_id, v_item_id, 'cod_owed', v_comm_amt, 'accrued', date_trunc('month', now())::date);
    ELSE
      INSERT INTO public.seller_commission_ledger (seller_id, order_item_id, entry_type, amount_bdt, status, period_month)
      VALUES (r.seller_id, v_item_id, 'online_split', v_comm_amt, 'accrued', date_trunc('month', now())::date);
    END IF;
  END LOOP;
  DELETE FROM public.cart_items WHERE cart_id = v_cart;
  PERFORM public.notify_user(auth.uid(), 'order_placed', 'Order placed', 'We have sent it to the sellers.', '/account/orders/' || v_order::text);
  RETURN v_order;
END $function$;