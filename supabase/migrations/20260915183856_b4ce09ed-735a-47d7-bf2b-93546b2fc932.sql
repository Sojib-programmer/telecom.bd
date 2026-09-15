DROP POLICY IF EXISTS products_public_read_active ON public.products;
CREATE POLICY products_public_read_active ON public.products FOR SELECT TO anon
USING (status = 'active'::public.product_status);

DROP POLICY IF EXISTS "Compatibility readable for visible products" ON public.product_compatibility;
CREATE POLICY "Compatibility readable for active products" ON public.product_compatibility
FOR SELECT TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_compatibility.product_id AND p.status = 'active'));

REVOKE SELECT (nid_url, trade_license_url, telegram_chat_id, address, payout_method, payout_details)
  ON public.suppliers FROM authenticated, anon;

CREATE OR REPLACE FUNCTION public.my_supplier_profile()
RETURNS SETOF public.suppliers LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT * FROM public.suppliers WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.admin_list_suppliers()
RETURNS SETOF public.suppliers LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT * FROM public.suppliers WHERE public.has_role(auth.uid(), 'admin') ORDER BY created_at DESC;
$$;
REVOKE ALL ON FUNCTION public.my_supplier_profile() FROM public, anon;
REVOKE ALL ON FUNCTION public.admin_list_suppliers() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_supplier_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_suppliers() TO authenticated;

REVOKE UPDATE ON public.orders FROM authenticated, anon;
REVOKE INSERT ON public.order_status_events FROM authenticated, anon;

CREATE OR REPLACE FUNCTION public.order_record_payment(p_order_id uuid, p_method text, p_reference text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.orders%ROWTYPE;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF o.buyer_id <> auth.uid() AND NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF o.status <> 'accepted' THEN RAISE EXCEPTION 'Order is not awaiting payment'; END IF;
  IF coalesce(btrim(p_reference),'') = '' THEN RAISE EXCEPTION 'Payment reference required'; END IF;
  IF p_method NOT IN ('bkash','nagad','rocket','bank','cod','card') THEN RAISE EXCEPTION 'Invalid payment method'; END IF;
  UPDATE public.orders SET payment_method = p_method, payment_reference = btrim(p_reference),
    status = 'paid', payment_confirmed_at = now(), updated_at = now() WHERE id = p_order_id;
  INSERT INTO public.order_status_events(order_id, from_status, to_status, changed_by, note)
  VALUES (p_order_id, o.status, 'paid', auth.uid(), 'Payment via ' || p_method || ' (' || btrim(p_reference) || ')');
END; $$;

CREATE OR REPLACE FUNCTION public.order_advance_status(p_order_id uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.orders%ROWTYPE; nxt text; is_supplier boolean;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  SELECT EXISTS(SELECT 1 FROM public.suppliers s WHERE s.id = o.supplier_id AND s.user_id = auth.uid()) INTO is_supplier;
  IF NOT is_supplier AND NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  nxt := CASE o.status WHEN 'paid' THEN 'processing' WHEN 'processing' THEN 'dispatched' WHEN 'dispatched' THEN 'delivered' ELSE NULL END;
  IF nxt IS NULL THEN RAISE EXCEPTION 'No further transition from %', o.status; END IF;
  UPDATE public.orders SET status = nxt,
    delivered_at = CASE WHEN nxt = 'delivered' THEN now() ELSE delivered_at END, updated_at = now() WHERE id = p_order_id;
  INSERT INTO public.order_status_events(order_id, from_status, to_status, changed_by)
  VALUES (p_order_id, o.status, nxt, auth.uid());
  RETURN nxt;
END; $$;
REVOKE ALL ON FUNCTION public.order_record_payment(uuid, text, text) FROM public, anon;
REVOKE ALL ON FUNCTION public.order_advance_status(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.order_record_payment(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.order_advance_status(uuid) TO authenticated;

REVOKE UPDATE ON public.marketplace_order_items FROM authenticated, anon;
GRANT UPDATE (fulfilment_status, courier, tracking_code, shipped_at, delivered_at, updated_at)
  ON public.marketplace_order_items TO authenticated;

CREATE OR REPLACE FUNCTION public.quotes_enforce_margin()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pct numeric; req public.requests%ROWTYPE;
BEGIN
  SELECT * INTO req FROM public.requests WHERE id = NEW.request_id;
  SELECT margin_percent INTO pct FROM public.commission_rules
   WHERE is_active AND (category_id IS NULL OR category_id = req.category_id)
     AND (urgency IS NULL OR urgency = req.urgency)
   ORDER BY (category_id IS NOT NULL) DESC, (urgency IS NOT NULL) DESC LIMIT 1;
  pct := coalesce(pct, 10);
  NEW.buyer_price := round(NEW.supplier_price * (1 + pct / 100.0));
  NEW.margin_amount := NEW.buyer_price - NEW.supplier_price;
  RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.quotes_enforce_margin() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS quotes_enforce_margin_trg ON public.quotes;
CREATE TRIGGER quotes_enforce_margin_trg
BEFORE INSERT OR UPDATE OF supplier_price, buyer_price, margin_amount ON public.quotes
FOR EACH ROW EXECUTE FUNCTION public.quotes_enforce_margin();

CREATE OR REPLACE FUNCTION public.is_my_supplier(_supplier_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = _supplier_id AND s.user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.buyer_dealt_with_supplier(_supplier_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.quotes q JOIN public.requests r ON r.id = q.request_id
    WHERE q.supplier_id = _supplier_id AND r.buyer_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.orders o WHERE o.supplier_id = _supplier_id AND o.buyer_id = auth.uid())
  OR EXISTS (SELECT 1 FROM public.marketplace_order_items i JOIN public.marketplace_orders mo ON mo.id = i.order_id
    WHERE i.seller_id = _supplier_id AND mo.buyer_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.supplier_matched_request(_request_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.request_matches rm JOIN public.suppliers s ON s.id = rm.supplier_id
    WHERE rm.request_id = _request_id AND s.user_id = auth.uid());
$$;
REVOKE ALL ON FUNCTION public.is_my_supplier(uuid) FROM public;
REVOKE ALL ON FUNCTION public.buyer_dealt_with_supplier(uuid) FROM public;
REVOKE ALL ON FUNCTION public.supplier_matched_request(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.is_my_supplier(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.buyer_dealt_with_supplier(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.supplier_matched_request(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS suppliers_select_scoped ON public.suppliers;
CREATE POLICY suppliers_select_scoped ON public.suppliers FOR SELECT TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin')
  OR (approval_status = 'approved' AND public.buyer_dealt_with_supplier(id)));

DROP POLICY IF EXISTS products_auth_read ON public.products;
CREATE POLICY products_auth_read ON public.products FOR SELECT TO authenticated
USING (status = 'active'::product_status OR public.is_my_supplier(seller_id) OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS products_seller_update ON public.products;
CREATE POLICY products_seller_update ON public.products FOR UPDATE TO authenticated
USING (public.is_my_supplier(seller_id) OR public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.is_my_supplier(seller_id) OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS products_seller_delete ON public.products;
CREATE POLICY products_seller_delete ON public.products FOR DELETE TO authenticated
USING (public.is_my_supplier(seller_id) OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS orders_select_parties ON public.orders;
CREATE POLICY orders_select_parties ON public.orders FOR SELECT TO authenticated
USING (auth.uid() = buyer_id OR public.has_role(auth.uid(), 'admin') OR public.is_my_supplier(supplier_id));

DROP POLICY IF EXISTS quotes_select_visible ON public.quotes;
CREATE POLICY quotes_select_visible ON public.quotes FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin')
  OR EXISTS (SELECT 1 FROM public.requests r WHERE r.id = quotes.request_id AND r.buyer_id = auth.uid())
  OR public.is_my_supplier(quotes.supplier_id));

DROP POLICY IF EXISTS requests_select_visible ON public.requests;
CREATE POLICY requests_select_visible ON public.requests FOR SELECT TO authenticated
USING (auth.uid() = buyer_id OR public.has_role(auth.uid(), 'admin') OR public.supplier_matched_request(id));

GRANT SELECT (slug, logo_url, banner_url) ON public.suppliers TO authenticated;

CREATE OR REPLACE FUNCTION public.public_seller_card(_seller_id uuid)
RETURNS TABLE (id uuid, business_name text, slug text, district text, reliability_score numeric, is_verified boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id, s.business_name, s.slug, s.district, s.reliability_score, s.is_verified
  FROM public.suppliers s
  WHERE s.id = _seller_id AND s.approval_status = 'approved'
    AND EXISTS (SELECT 1 FROM public.products p WHERE p.seller_id = s.id AND p.status = 'active');
$$;
REVOKE ALL ON FUNCTION public.public_seller_card(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.public_seller_card(uuid) TO anon, authenticated, service_role;