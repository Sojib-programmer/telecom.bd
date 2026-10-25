CREATE OR REPLACE FUNCTION qa.run_marketplace_tests()
RETURNS TABLE(test text, passed boolean, detail text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, qa AS $$
DECLARE
  res jsonb := '[]'::jsonb;
  buyer_a uuid; buyer_b uuid; seller_a public.suppliers%ROWTYPE; seller_b public.suppliers%ROWTYPE;
  prod uuid; prod_price numeric; v_order uuid; v_order2 uuid; v_item uuid; v_total numeric; v_stock int;
  addr jsonb := '{"recipient":"QA","street":"QA road","district":"Dhaka"}'::jsonb;
BEGIN
  BEGIN
    SELECT u.id INTO buyer_a FROM auth.users u WHERE NOT EXISTS (SELECT 1 FROM public.suppliers s WHERE s.user_id=u.id) AND NOT public.has_role(u.id,'admin') ORDER BY u.created_at LIMIT 1;
    SELECT u.id INTO buyer_b FROM auth.users u WHERE NOT EXISTS (SELECT 1 FROM public.suppliers s WHERE s.user_id=u.id) AND NOT public.has_role(u.id,'admin') AND u.id <> buyer_a ORDER BY u.created_at LIMIT 1;
    SELECT * INTO seller_a FROM public.suppliers ORDER BY created_at LIMIT 1;
    SELECT * INTO seller_b FROM public.suppliers WHERE id <> seller_a.id ORDER BY created_at LIMIT 1;
    IF buyer_a IS NULL OR buyer_b IS NULL OR seller_b.id IS NULL THEN RAISE EXCEPTION 'Need 2 non-admin buyers and 2 sellers'; END IF;

    INSERT INTO public.products (seller_id, title, price_bdt, stock_qty, min_order_qty, images, status)
    VALUES (seller_a.id, 'QA last unit', 500, 1, 1, '{}', 'active') RETURNING id, price_bdt INTO prod, prod_price;
    UPDATE public.products SET status='active' WHERE id = prod;

    -- 1. Price tampering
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

    -- 2. Last unit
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
      'detail','row locks taken before the stock check serialize concurrent buyers');

    -- 3. Cross-seller / cross-buyer access
    SELECT id INTO v_item FROM public.marketplace_order_items WHERE order_id = v_order;
    PERFORM qa.as_user(seller_b.user_id);
    res := res || jsonb_build_object('test','other_seller_not_order_seller','passed', NOT public.is_marketplace_order_seller(v_order),'detail','seller B');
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

    -- 4. Cancellation & restock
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

    -- 5. EPS settlement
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