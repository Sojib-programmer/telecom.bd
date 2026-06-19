
CREATE OR REPLACE FUNCTION public.submit_rating(_order_id uuid, _stars int, _comment text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_avg numeric;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _stars < 1 OR _stars > 5 THEN RAISE EXCEPTION 'stars must be 1..5'; END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = _order_id;
  IF NOT FOUND OR v_order.buyer_id <> auth.uid() THEN
    RAISE EXCEPTION 'Not authorized for this order';
  END IF;
  IF v_order.status <> 'delivered' THEN
    RAISE EXCEPTION 'Order is not delivered';
  END IF;

  INSERT INTO public.ratings (order_id, buyer_id, supplier_id, stars, comment)
  VALUES (_order_id, auth.uid(), v_order.supplier_id, _stars, NULLIF(trim(_comment), ''));

  SELECT avg(stars)::numeric(4,2) INTO v_avg
  FROM public.ratings WHERE supplier_id = v_order.supplier_id;

  UPDATE public.suppliers SET reliability_score = coalesce(v_avg, 0)
  WHERE id = v_order.supplier_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.submit_rating(uuid, int, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_rating(uuid, int, text) TO authenticated;
