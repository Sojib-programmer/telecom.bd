
-- 1. Wallet payment fields
ALTER TABLE public.marketplace_orders
  ADD COLUMN IF NOT EXISTS payment_channel text,
  ADD COLUMN IF NOT EXISTS payment_reference text;

-- 2. Checkout accepts wallet channel + reference
DROP FUNCTION IF EXISTS public.checkout_cart(public.mkt_payment_method, jsonb, text, text);

CREATE OR REPLACE FUNCTION public.checkout_cart(
  _payment_method public.mkt_payment_method,
  _shipping_address jsonb,
  _buyer_phone text,
  _notes text DEFAULT NULL,
  _payment_channel text DEFAULT NULL,
  _payment_reference text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_cart uuid; v_order uuid; v_subtotal numeric := 0; v_shipping numeric := 0;
  r record; v_comm numeric; v_comm_amt numeric; v_line numeric; v_item_id uuid;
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
  END IF;
  SELECT id INTO v_cart FROM public.carts WHERE buyer_id = auth.uid();
  IF v_cart IS NULL THEN RAISE EXCEPTION 'Cart is empty'; END IF;
  PERFORM 1 FROM public.products p JOIN public.cart_items ci ON ci.product_id = p.id WHERE ci.cart_id = v_cart FOR UPDATE OF p;
  FOR r IN SELECT ci.product_id, ci.qty, ci.unit_price_snapshot, p.title, p.stock_qty, p.status
    FROM public.cart_items ci JOIN public.products p ON p.id = ci.product_id WHERE ci.cart_id = v_cart
  LOOP
    IF r.status <> 'active' THEN RAISE EXCEPTION 'Product no longer available: %', r.title; END IF;
    IF r.qty > r.stock_qty THEN RAISE EXCEPTION 'Insufficient stock for %', r.title; END IF;
    v_subtotal := v_subtotal + (r.qty * r.unit_price_snapshot);
  END LOOP;
  IF v_subtotal <= 0 THEN RAISE EXCEPTION 'Cart is empty'; END IF;
  v_shipping := CASE WHEN v_subtotal >= 3000 THEN 0 ELSE 80 END;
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

REVOKE EXECUTE ON FUNCTION public.checkout_cart(public.mkt_payment_method, jsonb, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.checkout_cart(public.mkt_payment_method, jsonb, text, text, text, text) TO authenticated;

-- 3. Admin confirms / rejects a payment
CREATE OR REPLACE FUNCTION public.admin_set_payment_status(_order_id uuid, _status public.mkt_payment_status)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_buyer uuid;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin only'; END IF;
  UPDATE public.marketplace_orders
     SET payment_status = _status,
         paid_at = CASE WHEN _status = 'paid' THEN now() ELSE paid_at END
   WHERE id = _order_id
   RETURNING buyer_id INTO v_buyer;
  IF v_buyer IS NULL THEN RAISE EXCEPTION 'Order not found'; END IF;
  PERFORM public.notify_user(v_buyer, 'payment_' || _status::text,
    'Payment ' || _status::text, NULL, '/account/orders/' || _order_id::text);
END $function$;

REVOKE EXECUTE ON FUNCTION public.admin_set_payment_status(uuid, public.mkt_payment_status) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_payment_status(uuid, public.mkt_payment_status) TO authenticated;

-- 4. Admin seller management
DROP POLICY IF EXISTS suppliers_admin_insert ON public.suppliers;
CREATE POLICY suppliers_admin_insert ON public.suppliers FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS suppliers_admin_delete ON public.suppliers;
CREATE POLICY suppliers_admin_delete ON public.suppliers FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.admin_find_user(_email text)
RETURNS TABLE(user_id uuid, email text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT u.id, u.email::text FROM auth.users u
  WHERE public.has_role(auth.uid(),'admin') AND lower(u.email) = lower(btrim(_email));
$function$;

REVOKE EXECUTE ON FUNCTION public.admin_find_user(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_find_user(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_delete_supplier(_supplier_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin only'; END IF;
  IF EXISTS (SELECT 1 FROM public.marketplace_order_items WHERE seller_id = _supplier_id) THEN
    RAISE EXCEPTION 'This shop has orders — suspend it instead of deleting';
  END IF;
  DELETE FROM public.products WHERE seller_id = _supplier_id;
  DELETE FROM public.suppliers WHERE id = _supplier_id;
END $function$;

REVOKE EXECUTE ON FUNCTION public.admin_delete_supplier(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_supplier(uuid) TO authenticated;

-- 5. Admin can grant/revoke the supplier role when creating shops
CREATE OR REPLACE FUNCTION public.admin_set_role(_user_id uuid, _role public.app_role, _grant boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin only'; END IF;
  IF _grant THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, _role) ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    DELETE FROM public.user_roles WHERE user_id = _user_id AND role = _role;
  END IF;
END $function$;

REVOKE EXECUTE ON FUNCTION public.admin_set_role(uuid, public.app_role, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_role(uuid, public.app_role, boolean) TO authenticated;
