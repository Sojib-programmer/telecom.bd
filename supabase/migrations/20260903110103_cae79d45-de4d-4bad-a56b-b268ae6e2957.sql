
-- 1. Suppliers: hide sensitive columns from client roles
REVOKE SELECT (nid_url, trade_license_url, telegram_chat_id, address, payout_method, payout_details)
  ON public.suppliers FROM authenticated, anon;

CREATE OR REPLACE FUNCTION public.my_supplier_profile()
RETURNS SETOF public.suppliers
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT * FROM public.suppliers WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.admin_list_suppliers()
RETURNS SETOF public.suppliers
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT * FROM public.suppliers
  WHERE public.has_role(auth.uid(), 'admin')
  ORDER BY created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.my_supplier_profile() FROM public, anon;
REVOKE ALL ON FUNCTION public.admin_list_suppliers() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_supplier_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_suppliers() TO authenticated;

-- 2. Orders: no direct writes from clients
REVOKE UPDATE ON public.orders FROM authenticated, anon;
REVOKE INSERT ON public.order_status_events FROM authenticated, anon;

CREATE OR REPLACE FUNCTION public.order_record_payment(
  p_order_id uuid, p_method text, p_reference text
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.orders%ROWTYPE;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF o.buyer_id <> auth.uid() AND NOT public.has_role(auth.uid(),'admin') THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF o.status <> 'accepted' THEN RAISE EXCEPTION 'Order is not awaiting payment'; END IF;
  IF coalesce(btrim(p_reference),'') = '' THEN RAISE EXCEPTION 'Payment reference required'; END IF;
  IF p_method NOT IN ('bkash','nagad','rocket','bank','cod','card') THEN RAISE EXCEPTION 'Invalid payment method'; END IF;

  UPDATE public.orders
     SET payment_method = p_method,
         payment_reference = btrim(p_reference),
         status = 'paid',
         payment_confirmed_at = now(),
         updated_at = now()
   WHERE id = p_order_id;

  INSERT INTO public.order_status_events(order_id, from_status, to_status, changed_by, note)
  VALUES (p_order_id, o.status, 'paid', auth.uid(), 'Payment via ' || p_method || ' (' || btrim(p_reference) || ')');
END;
$$;

CREATE OR REPLACE FUNCTION public.order_advance_status(p_order_id uuid)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.orders%ROWTYPE; nxt text; is_supplier boolean;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;

  SELECT EXISTS(SELECT 1 FROM public.suppliers s WHERE s.id = o.supplier_id AND s.user_id = auth.uid())
    INTO is_supplier;
  IF NOT is_supplier AND NOT public.has_role(auth.uid(),'admin') THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;

  nxt := CASE o.status
           WHEN 'paid' THEN 'processing'
           WHEN 'processing' THEN 'dispatched'
           WHEN 'dispatched' THEN 'delivered'
           ELSE NULL END;
  IF nxt IS NULL THEN RAISE EXCEPTION 'No further transition from %', o.status; END IF;

  UPDATE public.orders
     SET status = nxt,
         delivered_at = CASE WHEN nxt = 'delivered' THEN now() ELSE delivered_at END,
         updated_at = now()
   WHERE id = p_order_id;

  INSERT INTO public.order_status_events(order_id, from_status, to_status, changed_by)
  VALUES (p_order_id, o.status, nxt, auth.uid());

  RETURN nxt;
END;
$$;

REVOKE ALL ON FUNCTION public.order_record_payment(uuid, text, text) FROM public, anon;
REVOKE ALL ON FUNCTION public.order_advance_status(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.order_record_payment(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.order_advance_status(uuid) TO authenticated;

-- 3. Marketplace order items: sellers may only touch fulfilment columns
REVOKE UPDATE ON public.marketplace_order_items FROM authenticated, anon;
GRANT UPDATE (fulfilment_status, courier, tracking_code, shipped_at, delivered_at, updated_at)
  ON public.marketplace_order_items TO authenticated;

-- 4. Quotes: server-side commission computation
CREATE OR REPLACE FUNCTION public.quotes_enforce_margin()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pct numeric; req public.requests%ROWTYPE;
BEGIN
  SELECT * INTO req FROM public.requests WHERE id = NEW.request_id;
  SELECT margin_percent INTO pct
    FROM public.commission_rules
   WHERE is_active
     AND (category_id IS NULL OR category_id = req.category_id)
     AND (urgency IS NULL OR urgency = req.urgency)
   ORDER BY (category_id IS NOT NULL) DESC, (urgency IS NOT NULL) DESC
   LIMIT 1;
  pct := coalesce(pct, 10);

  NEW.buyer_price := round(NEW.supplier_price * (1 + pct / 100.0));
  NEW.margin_amount := NEW.buyer_price - NEW.supplier_price;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS quotes_enforce_margin_trg ON public.quotes;
CREATE TRIGGER quotes_enforce_margin_trg
BEFORE INSERT OR UPDATE OF supplier_price, buyer_price, margin_amount ON public.quotes
FOR EACH ROW EXECUTE FUNCTION public.quotes_enforce_margin();
