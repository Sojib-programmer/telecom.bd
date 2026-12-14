-- Pure COD: accepted RFQ quote orders advance directly to processing.
-- No online payment step exists, so 'paid' must not gate fulfilment.
CREATE OR REPLACE FUNCTION public.order_advance_status(p_order_id uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.orders%ROWTYPE; nxt text; is_supplier boolean;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  SELECT EXISTS(SELECT 1 FROM public.suppliers s WHERE s.id = o.supplier_id AND s.user_id = auth.uid()) INTO is_supplier;
  IF NOT is_supplier AND NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  nxt := CASE o.status
    WHEN 'accepted' THEN 'processing'
    WHEN 'paid' THEN 'processing'
    WHEN 'processing' THEN 'dispatched'
    WHEN 'dispatched' THEN 'delivered'
    ELSE NULL END;
  IF nxt IS NULL THEN RAISE EXCEPTION 'No further transition from %', o.status; END IF;
  UPDATE public.orders SET status = nxt,
    payment_method = CASE WHEN o.status = 'accepted' THEN coalesce(payment_method, 'cod') ELSE payment_method END,
    delivered_at = CASE WHEN nxt = 'delivered' THEN now() ELSE delivered_at END,
    updated_at = now() WHERE id = p_order_id;
  INSERT INTO public.order_status_events(order_id, from_status, to_status, changed_by, note)
  VALUES (p_order_id, o.status, nxt, auth.uid(),
    CASE WHEN o.status = 'accepted' THEN 'COD: accepted quote advanced without online payment' ELSE NULL END);
  RETURN nxt;
END; $$;
REVOKE ALL ON FUNCTION public.order_advance_status(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.order_advance_status(uuid) TO authenticated;
