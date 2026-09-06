-- 1) Remove the over-permissive direct UPDATE path on orders.
--    Order writes already go exclusively through the SECURITY DEFINER RPCs
--    order_record_payment() and order_advance_status(), which enforce their own checks.
DROP POLICY IF EXISTS orders_update_parties ON public.orders;

-- 2) Immutability guard for order financial/identity columns.
CREATE OR REPLACE FUNCTION public.orders_protect_financials()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF NEW.buyer_price      IS DISTINCT FROM OLD.buyer_price
     OR NEW.supplier_price IS DISTINCT FROM OLD.supplier_price
     OR NEW.margin_amount  IS DISTINCT FROM OLD.margin_amount
     OR NEW.buyer_id       IS DISTINCT FROM OLD.buyer_id
     OR NEW.supplier_id    IS DISTINCT FROM OLD.supplier_id
     OR NEW.request_id     IS DISTINCT FROM OLD.request_id
     OR NEW.quote_id       IS DISTINCT FROM OLD.quote_id
     OR NEW.order_number   IS DISTINCT FROM OLD.order_number THEN
    RAISE EXCEPTION 'Order pricing and identity fields are immutable';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_protect_financials ON public.orders;
CREATE TRIGGER trg_orders_protect_financials
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.orders_protect_financials();

-- 3) Immutability guard for marketplace order item financial columns.
CREATE OR REPLACE FUNCTION public.mkt_items_protect_financials()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF NEW.unit_price_bdt        IS DISTINCT FROM OLD.unit_price_bdt
     OR NEW.qty                IS DISTINCT FROM OLD.qty
     OR NEW.line_total_bdt     IS DISTINCT FROM OLD.line_total_bdt
     OR NEW.commission_percent IS DISTINCT FROM OLD.commission_percent
     OR NEW.commission_amount_bdt IS DISTINCT FROM OLD.commission_amount_bdt
     OR NEW.seller_payout_bdt  IS DISTINCT FROM OLD.seller_payout_bdt
     OR NEW.order_id           IS DISTINCT FROM OLD.order_id
     OR NEW.seller_id          IS DISTINCT FROM OLD.seller_id
     OR NEW.product_id         IS DISTINCT FROM OLD.product_id
     OR NEW.title_snapshot     IS DISTINCT FROM OLD.title_snapshot THEN
    RAISE EXCEPTION 'Commission and payout fields are immutable';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_mkt_items_protect_financials ON public.marketplace_order_items;
CREATE TRIGGER trg_mkt_items_protect_financials
BEFORE UPDATE ON public.marketplace_order_items
FOR EACH ROW EXECUTE FUNCTION public.mkt_items_protect_financials();

-- 4) Keep the seller UPDATE policy but make the WITH CHECK explicit: a seller may not
--    reassign a line to another seller, and only fulfilment columns are grantable anyway.
DROP POLICY IF EXISTS mkt_items_seller_update ON public.marketplace_order_items;
CREATE POLICY mkt_items_seller_update
ON public.marketplace_order_items
FOR UPDATE
TO authenticated
USING (public.is_my_supplier(seller_id) OR public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.is_my_supplier(seller_id) OR public.has_role(auth.uid(), 'admin'));

-- 5) Belt and braces: ensure no table-wide UPDATE grant sneaks back in.
REVOKE UPDATE ON public.orders FROM authenticated, anon;
REVOKE UPDATE ON public.marketplace_order_items FROM authenticated, anon;
GRANT UPDATE (fulfilment_status, courier, tracking_code, shipped_at, delivered_at, updated_at)
  ON public.marketplace_order_items TO authenticated;