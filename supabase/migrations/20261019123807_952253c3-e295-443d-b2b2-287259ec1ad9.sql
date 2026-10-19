-- ============ EPS payment gateway ============
CREATE TABLE public.eps_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.marketplace_orders(id) ON DELETE CASCADE,
  buyer_id uuid NOT NULL,
  merchant_txn_id text NOT NULL UNIQUE,
  eps_txn_id text UNIQUE,
  amount_bdt numeric NOT NULL,
  status text NOT NULL DEFAULT 'initiated',
  gateway_status text,
  financial_entity text,
  gateway_payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT eps_payments_status_chk CHECK (status IN ('initiated','paid','failed','cancelled','needs_refund'))
);
GRANT SELECT ON public.eps_payments TO authenticated;
GRANT ALL ON public.eps_payments TO service_role;
ALTER TABLE public.eps_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Buyers see own EPS payments" ON public.eps_payments FOR SELECT TO authenticated
  USING (buyer_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE INDEX eps_payments_order_idx ON public.eps_payments(order_id);
CREATE TRIGGER eps_payments_updated_at BEFORE UPDATE ON public.eps_payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Settlement: only the server (service_role) may call this, after verifying with EPS.
CREATE OR REPLACE FUNCTION public.eps_settle_payment(
  _merchant_txn text, _eps_txn text, _gateway_amount numeric, _success boolean,
  _gateway_status text, _financial_entity text, _payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.eps_payments%ROWTYPE; o public.marketplace_orders%ROWTYPE;
BEGIN
  SELECT * INTO p FROM public.eps_payments WHERE merchant_txn_id = _merchant_txn FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown payment'; END IF;
  SELECT * INTO o FROM public.marketplace_orders WHERE id = p.order_id FOR UPDATE;

  IF p.status = 'paid' THEN
    RETURN jsonb_build_object('order_id', p.order_id, 'status', 'paid', 'idempotent', true);
  END IF;

  IF NOT _success THEN
    UPDATE public.eps_payments SET status = CASE WHEN p.status = 'initiated' THEN 'failed' ELSE p.status END,
      gateway_status = _gateway_status, gateway_payload = _payload WHERE id = p.id;
    RETURN jsonb_build_object('order_id', p.order_id, 'status', 'failed');
  END IF;

  -- Amount must match what we asked EPS to collect, which equals the server-computed order total.
  IF _gateway_amount IS NULL OR abs(_gateway_amount - p.amount_bdt) > 0.009 OR abs(p.amount_bdt - o.total_bdt) > 0.009 THEN
    UPDATE public.eps_payments SET status = 'needs_refund', eps_txn_id = NULLIF(_eps_txn,''),
      gateway_status = 'amount_mismatch', gateway_payload = _payload WHERE id = p.id;
    RETURN jsonb_build_object('order_id', p.order_id, 'status', 'needs_refund', 'reason', 'amount_mismatch');
  END IF;

  IF o.payment_status <> 'pending' THEN
    -- e.g. buyer cancelled before paying: money arrived for a dead order
    UPDATE public.eps_payments SET status = 'needs_refund', eps_txn_id = NULLIF(_eps_txn,''),
      gateway_status = _gateway_status, financial_entity = _financial_entity, gateway_payload = _payload WHERE id = p.id;
    RETURN jsonb_build_object('order_id', p.order_id, 'status', 'needs_refund', 'reason', 'order_not_pending');
  END IF;

  UPDATE public.eps_payments SET status = 'paid', eps_txn_id = NULLIF(_eps_txn,''),
    gateway_status = _gateway_status, financial_entity = _financial_entity, gateway_payload = _payload WHERE id = p.id;
  UPDATE public.marketplace_orders SET payment_status = 'paid', paid_at = now(),
    payment_channel = 'eps', payment_reference = COALESCE(NULLIF(_eps_txn,''), _merchant_txn)
   WHERE id = o.id;
  PERFORM public.notify_user(o.buyer_id, 'payment_paid', 'Payment received', 'Your online payment was confirmed.', '/account/orders/' || o.id::text);
  RETURN jsonb_build_object('order_id', o.id, 'status', 'paid');
END $$;
REVOKE ALL ON FUNCTION public.eps_settle_payment(text,text,numeric,boolean,text,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.eps_settle_payment(text,text,numeric,boolean,text,text,jsonb) TO service_role;

-- checkout_cart: allow online payment through EPS (no buyer-typed reference)
CREATE OR REPLACE FUNCTION public.checkout_cart(_payment_method mkt_payment_method, _shipping_address jsonb, _buyer_phone text, _notes text DEFAULT NULL::text, _payment_channel text DEFAULT NULL::text, _payment_reference text DEFAULT NULL::text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_cart uuid; v_order uuid; v_subtotal numeric := 0; v_shipping numeric := 0;
  r record; v_comm numeric; v_comm_amt numeric; v_line numeric; v_item_id uuid;
  v_flat numeric; v_free_above numeric; v_channel text := lower(btrim(COALESCE(_payment_channel,'')));
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _buyer_phone IS NULL OR length(trim(_buyer_phone)) < 8 THEN RAISE EXCEPTION 'Buyer phone required'; END IF;
  IF _shipping_address IS NULL THEN RAISE EXCEPTION 'Shipping address required'; END IF;
  IF _payment_method = 'online' THEN
    IF v_channel = 'eps' THEN
      NULL; -- reference is assigned by the gateway after verification
    ELSIF v_channel IN ('bkash','nagad','rocket') THEN
      IF length(COALESCE(btrim(_payment_reference),'')) < 6 THEN
        RAISE EXCEPTION 'Enter the transaction ID from your payment app';
      END IF;
      IF EXISTS (SELECT 1 FROM public.marketplace_orders
                 WHERE lower(btrim(payment_reference)) = lower(btrim(_payment_reference))) THEN
        RAISE EXCEPTION 'This transaction ID has already been used on another order';
      END IF;
    ELSE
      RAISE EXCEPTION 'Choose a payment method';
    END IF;
  END IF;

  SELECT (value->>'flat_fee_bdt')::numeric, (value->>'free_above_bdt')::numeric
    INTO v_flat, v_free_above FROM public.platform_settings WHERE key = 'shipping';
  v_flat := COALESCE(v_flat, 80); v_free_above := COALESCE(v_free_above, 3000);

  SELECT id INTO v_cart FROM public.carts WHERE buyer_id = auth.uid();
  IF v_cart IS NULL THEN RAISE EXCEPTION 'Cart is empty'; END IF;

  PERFORM 1 FROM public.products p JOIN public.cart_items ci ON ci.product_id = p.id WHERE ci.cart_id = v_cart FOR UPDATE OF p;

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
    CASE WHEN _payment_method = 'online' THEN v_channel ELSE NULL END,
    CASE WHEN _payment_method = 'online' AND v_channel <> 'eps' THEN btrim(_payment_reference) ELSE NULL END)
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
    INSERT INTO public.seller_commission_ledger (seller_id, order_item_id, entry_type, amount_bdt, status, period_month)
    VALUES (r.seller_id, v_item_id, CASE WHEN _payment_method = 'cod' THEN 'cod_owed'::ledger_entry_type ELSE 'online_split'::ledger_entry_type END,
            v_comm_amt, 'accrued', date_trunc('month', now())::date);
  END LOOP;
  DELETE FROM public.cart_items WHERE cart_id = v_cart;
  PERFORM public.notify_user(auth.uid(), 'order_placed', 'Order placed', 'We have sent it to the sellers.', '/account/orders/' || v_order::text);
  RETURN v_order;
END $function$;

-- ============ Privilege review ============
-- Legacy RFQ flow let a buyer self-attest payment (status -> paid). RFQ is disabled; admin-only now.
REVOKE EXECUTE ON FUNCTION public.order_record_payment(uuid, text, text) FROM PUBLIC, anon, authenticated;
-- Public storefront readers: explicit grants instead of PUBLIC.
REVOKE EXECUTE ON FUNCTION public.public_shop(text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.public_shops() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_shop(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.public_shops() TO anon, authenticated;
-- Slug check is only used by signed-in sellers; stop anonymous slug enumeration.
REVOKE EXECUTE ON FUNCTION public.shop_slug_available(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.shop_slug_available(text) TO authenticated;

-- ============ Database invariant tests (private schema, service_role only) ============
CREATE SCHEMA IF NOT EXISTS qa;
REVOKE ALL ON SCHEMA qa FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION qa.as_user(_uid uuid) RETURNS void LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', json_build_object('sub', _uid, 'role', 'authenticated')::text, true);
  SELECT set_config('request.jwt.claim.sub', _uid::text, true);
$$;

CREATE OR REPLACE FUNCTION qa.run_marketplace_tests()
RETURNS TABLE(test text, passed boolean, detail text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, qa AS $$
DECLARE
  res jsonb := '[]'::jsonb;
  buyer_a uuid; buyer_b uuid; seller_a public.suppliers%ROWTYPE; seller_b public.suppliers%ROWTYPE;
  prod uuid; prod_price numeric; v_order uuid; v_order2 uuid; v_item uuid; v_total numeric; v_stock int; v_err text;
  addr jsonb := '{"recipient":"QA","street":"QA road","district":"Dhaka"}'::jsonb;
BEGIN
  BEGIN
    SELECT u.id INTO buyer_a FROM auth.users u WHERE NOT EXISTS (SELECT 1 FROM public.suppliers s WHERE s.user_id=u.id) ORDER BY u.created_at LIMIT 1;
    SELECT u.id INTO buyer_b FROM auth.users u WHERE NOT EXISTS (SELECT 1 FROM public.suppliers s WHERE s.user_id=u.id) AND u.id <> buyer_a ORDER BY u.created_at LIMIT 1;
    SELECT * INTO seller_a FROM public.suppliers ORDER BY created_at LIMIT 1;
    SELECT * INTO seller_b FROM public.suppliers WHERE id <> seller_a.id ORDER BY created_at LIMIT 1;
    IF buyer_a IS NULL OR buyer_b IS NULL OR seller_b.id IS NULL THEN RAISE EXCEPTION 'Need 2 buyers and 2 sellers'; END IF;

    -- fixture: a 1-unit product for seller A
    INSERT INTO public.products (seller_id, title, price_bdt, stock_qty, min_order_qty, images, status)
    VALUES (seller_a.id, 'QA last unit', 500, 1, 1, '{}', 'active') RETURNING id, price_bdt INTO prod, prod_price;
    UPDATE public.products SET status='active' WHERE id = prod;

    -- 1. Price tampering: buyer sets a fake cart price; server must bill the live price
    PERFORM qa.as_user(buyer_a);
    DELETE FROM public.cart_items WHERE cart_id IN (SELECT id FROM public.carts WHERE buyer_id = buyer_a);
    PERFORM public.add_to_cart(prod, 1);
    UPDATE public.cart_items SET unit_price_snapshot = 1 WHERE product_id = prod
      AND cart_id IN (SELECT id FROM public.carts WHERE buyer_id = buyer_a);
    v_order := public.checkout_cart('cod', addr, '01711111111');
    SELECT subtotal_bdt INTO v_total FROM public.marketplace_orders WHERE id = v_order;
    res := res || jsonb_build_object('test','price_tampering_ignored','passed', v_total = 500,'detail','billed '||v_total||' (live price 500, tampered 1)');
    SELECT unit_price_bdt INTO v_total FROM public.marketplace_order_items WHERE order_id = v_order;
    res := res || jsonb_build_object('test','order_item_uses_live_price','passed', v_total = 500,'detail','line unit '||v_total);

    -- 2. Last unit: second buyer must be refused, stock never negative
    SELECT stock_qty INTO v_stock FROM public.products WHERE id = prod;
    res := res || jsonb_build_object('test','stock_decremented_to_zero','passed', v_stock = 0,'detail','stock '||v_stock);
    PERFORM qa.as_user(buyer_b);
    BEGIN
      DELETE FROM public.cart_items WHERE cart_id IN (SELECT id FROM public.carts WHERE buyer_id = buyer_b);
      INSERT INTO public.carts (buyer_id) VALUES (buyer_b) ON CONFLICT DO NOTHING;
      INSERT INTO public.cart_items (cart_id, product_id, qty, unit_price_snapshot)
        SELECT id, prod, 1, 500 FROM public.carts WHERE buyer_id = buyer_b;
      v_order2 := public.checkout_cart('cod', addr, '01722222222');
      res := res || jsonb_build_object('test','last_unit_second_buyer_refused','passed', false,'detail','second order created');
    EXCEPTION WHEN others THEN
      res := res || jsonb_build_object('test','last_unit_second_buyer_refused','passed', SQLERRM ILIKE '%stock%','detail',SQLERRM);
    END;
    res := res || jsonb_build_object('test','checkout_locks_product_rows','passed',
      (SELECT prosrc ILIKE '%FOR UPDATE OF p%' FROM pg_proc WHERE proname='checkout_cart' AND pronamespace='public'::regnamespace),
      'detail','checkout_cart takes row locks before the stock check, so concurrent buyers are serialized');

    -- 3. Cross-seller access: seller B cannot touch seller A's item
    SELECT id INTO v_item FROM public.marketplace_order_items WHERE order_id = v_order;
    PERFORM qa.as_user(seller_b.user_id);
    res := res || jsonb_build_object('test','other_seller_not_order_seller','passed', NOT public.is_marketplace_order_seller(v_order),'detail','is_marketplace_order_seller for seller B');
    BEGIN PERFORM public.mark_item_packed(v_item);
      res := res || jsonb_build_object('test','other_seller_cannot_pack','passed', false,'detail','packed');
    EXCEPTION WHEN others THEN res := res || jsonb_build_object('test','other_seller_cannot_pack','passed', true,'detail',SQLERRM); END;
    BEGIN PERFORM public.seller_cancel_item(v_item, 'qa');
      res := res || jsonb_build_object('test','other_seller_cannot_cancel','passed', false,'detail','cancelled');
    EXCEPTION WHEN others THEN res := res || jsonb_build_object('test','other_seller_cannot_cancel','passed', true,'detail',SQLERRM); END;
    PERFORM qa.as_user(buyer_b);
    BEGIN PERFORM public.buyer_cancel_order(v_order, 'qa');
      res := res || jsonb_build_object('test','other_buyer_cannot_cancel','passed', false,'detail','cancelled');
    EXCEPTION WHEN others THEN res := res || jsonb_build_object('test','other_buyer_cannot_cancel','passed', true,'detail',SQLERRM); END;
    PERFORM qa.as_user(seller_a.user_id);
    res := res || jsonb_build_object('test','own_seller_is_order_seller','passed', public.is_marketplace_order_seller(v_order),'detail','seller A');

    -- 4. Cancellation restocks exactly once and voids commission
    PERFORM qa.as_user(buyer_a);
    PERFORM public.buyer_cancel_order(v_order, 'qa');
    SELECT stock_qty INTO v_stock FROM public.products WHERE id = prod;
    res := res || jsonb_build_object('test','cancel_restocks','passed', v_stock = 1,'detail','stock '||v_stock);
    BEGIN PERFORM public.buyer_cancel_order(v_order, 'qa again');
      res := res || jsonb_build_object('test','double_cancel_refused','passed', false,'detail','second cancel accepted');
    EXCEPTION WHEN others THEN res := res || jsonb_build_object('test','double_cancel_refused','passed', true,'detail',SQLERRM); END;
    SELECT stock_qty INTO v_stock FROM public.products WHERE id = prod;
    res := res || jsonb_build_object('test','no_double_restock','passed', v_stock = 1,'detail','stock '||v_stock);
    res := res || jsonb_build_object('test','commission_voided','passed',
      NOT EXISTS (SELECT 1 FROM public.seller_commission_ledger WHERE order_item_id = v_item AND status <> 'void'),'detail','ledger');

    -- 5. EPS settlement: amount mismatch never marks paid; correct amount does; replay is idempotent
    PERFORM public.add_to_cart(prod, 1);
    v_order := public.checkout_cart('online', addr, '01711111111', NULL, 'eps', NULL);
    SELECT total_bdt INTO v_total FROM public.marketplace_orders WHERE id = v_order;
    INSERT INTO public.eps_payments (order_id, buyer_id, merchant_txn_id, amount_bdt) VALUES (v_order, buyer_a, 'QA-MTX-1', v_total);
    PERFORM public.eps_settle_payment('QA-MTX-1', 'QA-EPS-1', v_total - 1, true, 'Success', 'bKash', '{}');
    res := res || jsonb_build_object('test','eps_amount_mismatch_not_paid','passed',
      (SELECT payment_status FROM public.marketplace_orders WHERE id = v_order) = 'pending','detail','underpaid by 1');
    UPDATE public.eps_payments SET status='initiated' WHERE merchant_txn_id='QA-MTX-1';
    PERFORM public.eps_settle_payment('QA-MTX-1', 'QA-EPS-1', v_total, true, 'Success', 'bKash', '{}');
    res := res || jsonb_build_object('test','eps_verified_marks_paid','passed',
      (SELECT payment_status FROM public.marketplace_orders WHERE id = v_order) = 'paid','detail','exact amount');
    res := res || jsonb_build_object('test','eps_replay_idempotent','passed',
      (public.eps_settle_payment('QA-MTX-1', 'QA-EPS-1', v_total, true, 'Success', 'bKash', '{}')->>'idempotent') = 'true','detail','second callback');

    RAISE EXCEPTION 'qa_rollback';
  EXCEPTION WHEN others THEN
    IF SQLERRM <> 'qa_rollback' THEN
      res := res || jsonb_build_object('test','harness','passed',false,'detail',SQLERRM);
    END IF;
  END;
  RETURN QUERY SELECT e->>'test', (e->>'passed')::boolean, e->>'detail' FROM jsonb_array_elements(res) e;
END $$;
REVOKE ALL ON FUNCTION qa.run_marketplace_tests() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION qa.as_user(uuid) FROM PUBLIC, anon, authenticated;