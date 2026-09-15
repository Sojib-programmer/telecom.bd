DROP POLICY IF EXISTS orders_update_parties ON public.orders;

CREATE OR REPLACE FUNCTION public.orders_protect_financials()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;
  IF NEW.buyer_price IS DISTINCT FROM OLD.buyer_price
     OR NEW.supplier_price IS DISTINCT FROM OLD.supplier_price
     OR NEW.margin_amount IS DISTINCT FROM OLD.margin_amount
     OR NEW.buyer_id IS DISTINCT FROM OLD.buyer_id
     OR NEW.supplier_id IS DISTINCT FROM OLD.supplier_id
     OR NEW.request_id IS DISTINCT FROM OLD.request_id
     OR NEW.quote_id IS DISTINCT FROM OLD.quote_id
     OR NEW.order_number IS DISTINCT FROM OLD.order_number THEN
    RAISE EXCEPTION 'Order pricing and identity fields are immutable';
  END IF;
  RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.orders_protect_financials() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_orders_protect_financials ON public.orders;
CREATE TRIGGER trg_orders_protect_financials BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.orders_protect_financials();

CREATE OR REPLACE FUNCTION public.mkt_items_protect_financials()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;
  IF NEW.unit_price_bdt IS DISTINCT FROM OLD.unit_price_bdt
     OR NEW.qty IS DISTINCT FROM OLD.qty
     OR NEW.line_total_bdt IS DISTINCT FROM OLD.line_total_bdt
     OR NEW.commission_percent IS DISTINCT FROM OLD.commission_percent
     OR NEW.commission_amount_bdt IS DISTINCT FROM OLD.commission_amount_bdt
     OR NEW.seller_payout_bdt IS DISTINCT FROM OLD.seller_payout_bdt
     OR NEW.order_id IS DISTINCT FROM OLD.order_id
     OR NEW.seller_id IS DISTINCT FROM OLD.seller_id
     OR NEW.product_id IS DISTINCT FROM OLD.product_id
     OR NEW.title_snapshot IS DISTINCT FROM OLD.title_snapshot THEN
    RAISE EXCEPTION 'Commission and payout fields are immutable';
  END IF;
  RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.mkt_items_protect_financials() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_mkt_items_protect_financials ON public.marketplace_order_items;
CREATE TRIGGER trg_mkt_items_protect_financials BEFORE UPDATE ON public.marketplace_order_items
FOR EACH ROW EXECUTE FUNCTION public.mkt_items_protect_financials();

DROP POLICY IF EXISTS mkt_items_seller_update ON public.marketplace_order_items;
CREATE POLICY mkt_items_seller_update ON public.marketplace_order_items FOR UPDATE TO authenticated
USING (public.is_my_supplier(seller_id) OR public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.is_my_supplier(seller_id) OR public.has_role(auth.uid(), 'admin'));

REVOKE UPDATE ON public.orders FROM authenticated, anon;
REVOKE UPDATE ON public.marketplace_order_items FROM authenticated, anon;
GRANT UPDATE (fulfilment_status, courier, tracking_code, shipped_at, delivered_at, updated_at)
  ON public.marketplace_order_items TO authenticated;

CREATE TABLE IF NOT EXISTS public.saved_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (buyer_id, product_id)
);
GRANT SELECT, INSERT, DELETE ON public.saved_items TO authenticated;
GRANT ALL ON public.saved_items TO service_role;
ALTER TABLE public.saved_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY saved_items_own ON public.saved_items FOR ALL TO authenticated
  USING (buyer_id = auth.uid()) WITH CHECK (buyer_id = auth.uid());
CREATE INDEX IF NOT EXISTS idx_saved_items_buyer ON public.saved_items(buyer_id);

CREATE TABLE IF NOT EXISTS public.addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Home',
  recipient text NOT NULL,
  phone text NOT NULL,
  district text NOT NULL,
  area text,
  street text NOT NULL,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.addresses TO authenticated;
GRANT ALL ON public.addresses TO service_role;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
CREATE POLICY addresses_own ON public.addresses FOR ALL TO authenticated
  USING (buyer_id = auth.uid()) WITH CHECK (buyer_id = auth.uid());
CREATE TRIGGER trg_addresses_updated_at BEFORE UPDATE ON public.addresses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE INDEX IF NOT EXISTS idx_addresses_buyer ON public.addresses(buyer_id);

CREATE OR REPLACE FUNCTION public.addresses_single_default()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.is_default THEN
    UPDATE public.addresses SET is_default = false
     WHERE buyer_id = NEW.buyer_id AND id <> NEW.id AND is_default;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.addresses_single_default() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_addresses_single_default AFTER INSERT OR UPDATE OF is_default ON public.addresses
  FOR EACH ROW WHEN (NEW.is_default) EXECUTE FUNCTION public.addresses_single_default();

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.notifications TO authenticated;
GRANT UPDATE (read_at) ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY notifications_own_read ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY notifications_own_update ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, read_at, created_at DESC);

CREATE OR REPLACE FUNCTION public.notify_user(_user_id uuid, _type text, _title text, _body text, _link text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.notifications (user_id, type, title, body, link)
  SELECT _user_id, _type, _title, _body, _link WHERE _user_id IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.notify_user(uuid, text, text, text, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.notify_fulfilment_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_buyer uuid; v_msg text;
BEGIN
  IF NEW.fulfilment_status IS NOT DISTINCT FROM OLD.fulfilment_status THEN RETURN NEW; END IF;
  SELECT buyer_id INTO v_buyer FROM public.marketplace_orders WHERE id = NEW.order_id;
  v_msg := CASE NEW.fulfilment_status
    WHEN 'packed' THEN 'is packed and ready to ship'
    WHEN 'shipped' THEN 'has been shipped'
    WHEN 'delivered' THEN 'was delivered'
    WHEN 'cancelled' THEN 'was cancelled'
    WHEN 'returned' THEN 'was returned'
    ELSE NULL END;
  IF v_msg IS NULL THEN RETURN NEW; END IF;
  PERFORM public.notify_user(v_buyer, 'order_' || NEW.fulfilment_status::text,
    NEW.title_snapshot || ' ' || v_msg,
    CASE WHEN NEW.tracking_code IS NOT NULL THEN 'Courier: ' || COALESCE(NEW.courier,'-') || ' · ' || NEW.tracking_code ELSE NULL END,
    '/account/orders/' || NEW.order_id::text);
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_fulfilment_change() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_notify_fulfilment AFTER UPDATE OF fulfilment_status ON public.marketplace_order_items
  FOR EACH ROW EXECUTE FUNCTION public.notify_fulfilment_change();

CREATE OR REPLACE FUNCTION public.notify_product_moderation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_user uuid;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
  IF NEW.status::text NOT IN ('active','rejected') THEN RETURN NEW; END IF;
  SELECT user_id INTO v_user FROM public.suppliers WHERE id = NEW.seller_id;
  PERFORM public.notify_user(v_user, 'product_' || NEW.status::text,
    CASE WHEN NEW.status::text = 'active' THEN 'Listing approved: ' || NEW.title
         ELSE 'Listing rejected: ' || NEW.title END,
    NEW.rejection_reason, '/seller/products/' || NEW.id::text || '/edit');
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_product_moderation() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_notify_product_moderation AFTER UPDATE OF status ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.notify_product_moderation();

CREATE OR REPLACE FUNCTION public.notify_new_invoice()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_user uuid;
BEGIN
  SELECT user_id INTO v_user FROM public.suppliers WHERE id = NEW.seller_id;
  PERFORM public.notify_user(v_user, 'invoice_new',
    'New commission invoice: ' || to_char(NEW.total_owed_bdt, 'FM999,999,990') || ' BDT',
    'Due ' || COALESCE(NEW.due_date::text, 'soon'), '/seller/orders');
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_new_invoice() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_notify_new_invoice AFTER INSERT ON public.seller_invoices
  FOR EACH ROW EXECUTE FUNCTION public.notify_new_invoice();

ALTER TABLE public.marketplace_order_items ADD COLUMN IF NOT EXISTS cancel_reason text;
GRANT UPDATE (cancel_reason) ON public.marketplace_order_items TO authenticated;

CREATE OR REPLACE FUNCTION public.buyer_cancel_order(_order_id uuid, _reason text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_buyer uuid; v_pay public.mkt_payment_status; r record;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT buyer_id, payment_status INTO v_buyer, v_pay FROM public.marketplace_orders WHERE id = _order_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF v_buyer <> auth.uid() AND NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF EXISTS (SELECT 1 FROM public.marketplace_order_items WHERE order_id = _order_id
             AND fulfilment_status IN ('shipped','delivered','returned')) THEN
    RAISE EXCEPTION 'Some items have already shipped — contact support instead';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.marketplace_order_items WHERE order_id = _order_id
                 AND fulfilment_status IN ('pending','packed')) THEN
    RAISE EXCEPTION 'Nothing left to cancel';
  END IF;
  FOR r IN SELECT id, product_id, qty FROM public.marketplace_order_items
           WHERE order_id = _order_id AND fulfilment_status IN ('pending','packed')
  LOOP
    UPDATE public.products SET stock_qty = stock_qty + r.qty WHERE id = r.product_id;
    UPDATE public.marketplace_order_items
       SET fulfilment_status = 'cancelled', cancel_reason = COALESCE(NULLIF(btrim(_reason),''), 'Cancelled by buyer')
     WHERE id = r.id;
    UPDATE public.seller_commission_ledger SET status = 'void' WHERE order_item_id = r.id AND status = 'accrued';
  END LOOP;
  UPDATE public.marketplace_orders
     SET payment_status = CASE WHEN v_pay = 'paid' THEN 'refunded'::public.mkt_payment_status
                               ELSE 'failed'::public.mkt_payment_status END
   WHERE id = _order_id;
END $$;
REVOKE ALL ON FUNCTION public.buyer_cancel_order(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.buyer_cancel_order(uuid, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.seller_cancel_item(_item_id uuid, _reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE it public.marketplace_order_items%ROWTYPE; v_buyer uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF COALESCE(btrim(_reason),'') = '' THEN RAISE EXCEPTION 'A reason is required'; END IF;
  SELECT * INTO it FROM public.marketplace_order_items WHERE id = _item_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item not found'; END IF;
  IF NOT (public.is_my_supplier(it.seller_id) OR public.has_role(auth.uid(),'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  IF it.fulfilment_status NOT IN ('pending','packed') THEN
    RAISE EXCEPTION 'This item can no longer be cancelled';
  END IF;
  UPDATE public.products SET stock_qty = stock_qty + it.qty WHERE id = it.product_id;
  UPDATE public.marketplace_order_items
     SET fulfilment_status = 'cancelled', cancel_reason = btrim(_reason) WHERE id = _item_id;
  UPDATE public.seller_commission_ledger SET status = 'void' WHERE order_item_id = _item_id AND status = 'accrued';
  SELECT buyer_id INTO v_buyer FROM public.marketplace_orders WHERE id = it.order_id;
  PERFORM public.notify_user(v_buyer, 'order_cancelled',
    'Seller cancelled: ' || it.title_snapshot, btrim(_reason), '/account/orders/' || it.order_id::text);
END $$;
REVOKE ALL ON FUNCTION public.seller_cancel_item(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.seller_cancel_item(uuid, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.buyer_dashboard()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'active_orders', (SELECT count(*) FROM public.marketplace_orders o WHERE o.buyer_id = auth.uid()
        AND EXISTS (SELECT 1 FROM public.marketplace_order_items i WHERE i.order_id = o.id
                    AND i.fulfilment_status IN ('pending','packed','shipped'))),
    'delivered_orders', (SELECT count(*) FROM public.marketplace_orders o WHERE o.buyer_id = auth.uid()
        AND NOT EXISTS (SELECT 1 FROM public.marketplace_order_items i WHERE i.order_id = o.id
                        AND i.fulfilment_status <> 'delivered')
        AND EXISTS (SELECT 1 FROM public.marketplace_order_items i WHERE i.order_id = o.id)),
    'total_spent', (SELECT COALESCE(sum(total_bdt),0) FROM public.marketplace_orders
        WHERE buyer_id = auth.uid() AND payment_status <> 'failed'),
    'unpaid_orders', (SELECT count(*) FROM public.marketplace_orders
        WHERE buyer_id = auth.uid() AND payment_status IN ('pending','cod_pending')),
    'in_transit', (SELECT count(*) FROM public.marketplace_order_items i
        JOIN public.marketplace_orders o ON o.id = i.order_id
        WHERE o.buyer_id = auth.uid() AND i.fulfilment_status = 'shipped'),
    'cart_count', (SELECT COALESCE(sum(ci.qty),0) FROM public.cart_items ci
        JOIN public.carts c ON c.id = ci.cart_id WHERE c.buyer_id = auth.uid()),
    'saved_count', (SELECT count(*) FROM public.saved_items WHERE buyer_id = auth.uid()),
    'unread_notifications', (SELECT count(*) FROM public.notifications WHERE user_id = auth.uid() AND read_at IS NULL)
  );
$$;
REVOKE ALL ON FUNCTION public.buyer_dashboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.buyer_dashboard() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.seller_dashboard()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_seller uuid;
BEGIN
  SELECT id INTO v_seller FROM public.suppliers WHERE user_id = auth.uid();
  IF v_seller IS NULL THEN RETURN '{}'::jsonb; END IF;
  RETURN jsonb_build_object(
    'seller_id', v_seller,
    'month_sales', (SELECT COALESCE(sum(line_total_bdt),0) FROM public.marketplace_order_items
        WHERE seller_id = v_seller AND fulfilment_status <> 'cancelled' AND created_at >= date_trunc('month', now())),
    'month_payout', (SELECT COALESCE(sum(seller_payout_bdt),0) FROM public.marketplace_order_items
        WHERE seller_id = v_seller AND fulfilment_status <> 'cancelled' AND created_at >= date_trunc('month', now())),
    'commission_owed', (SELECT COALESCE(sum(amount_bdt),0) FROM public.seller_commission_ledger
        WHERE seller_id = v_seller AND entry_type = 'cod_owed' AND status IN ('accrued','invoiced')),
    'next_invoice_due', (SELECT min(due_date) FROM public.seller_invoices
        WHERE seller_id = v_seller AND status IN ('open','overdue')),
    'to_pack', (SELECT count(*) FROM public.marketplace_order_items WHERE seller_id = v_seller AND fulfilment_status = 'pending'),
    'to_ship', (SELECT count(*) FROM public.marketplace_order_items WHERE seller_id = v_seller AND fulfilment_status = 'packed'),
    'low_stock', (SELECT count(*) FROM public.products WHERE seller_id = v_seller AND status = 'active' AND stock_qty > 0 AND stock_qty <= 3),
    'out_of_stock', (SELECT count(*) FROM public.products WHERE seller_id = v_seller AND status = 'active' AND stock_qty = 0),
    'pending_review', (SELECT count(*) FROM public.products WHERE seller_id = v_seller AND status = 'pending_review'),
    'rejected', (SELECT count(*) FROM public.products WHERE seller_id = v_seller AND status = 'rejected'),
    'unread_notifications', (SELECT count(*) FROM public.notifications WHERE user_id = auth.uid() AND read_at IS NULL)
  );
END $$;
REVOKE ALL ON FUNCTION public.seller_dashboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.seller_dashboard() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_dashboard()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin only'; END IF;
  RETURN jsonb_build_object(
    'pending_suppliers', (SELECT count(*) FROM public.suppliers WHERE approval_status = 'pending'),
    'pending_products', (SELECT count(*) FROM public.products WHERE status = 'pending_review'),
    'open_requests', (SELECT count(*) FROM public.requests WHERE status IN ('open','quoted')),
    'stuck_orders', (SELECT count(*) FROM public.marketplace_order_items
        WHERE fulfilment_status IN ('pending','packed') AND created_at < now() - interval '48 hours'),
    'month_gmv', (SELECT COALESCE(sum(total_bdt),0) FROM public.marketplace_orders
        WHERE payment_status <> 'failed' AND placed_at >= date_trunc('month', now())),
    'month_commission', (SELECT COALESCE(sum(commission_amount_bdt),0) FROM public.marketplace_order_items
        WHERE fulfilment_status <> 'cancelled' AND created_at >= date_trunc('month', now())),
    'sellers_active', (SELECT count(*) FROM public.suppliers WHERE approval_status = 'approved'),
    'unread_notifications', (SELECT count(*) FROM public.notifications WHERE user_id = auth.uid() AND read_at IS NULL)
  );
END $$;
REVOKE ALL ON FUNCTION public.admin_dashboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_dashboard() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_marketplace_order_buyer(_order_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.marketplace_orders o WHERE o.id = _order_id AND o.buyer_id = auth.uid());
$$;
REVOKE ALL ON FUNCTION public.is_marketplace_order_buyer(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_marketplace_order_buyer(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_marketplace_order_seller(_order_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.marketplace_order_items i
    WHERE i.order_id = _order_id AND public.is_my_supplier(i.seller_id));
$$;
REVOKE ALL ON FUNCTION public.is_marketplace_order_seller(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_marketplace_order_seller(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS mkt_items_read ON public.marketplace_order_items;
DROP POLICY IF EXISTS mkt_orders_seller_read ON public.marketplace_orders;

CREATE POLICY mkt_items_read ON public.marketplace_order_items FOR SELECT TO authenticated
  USING (public.is_marketplace_order_buyer(order_id) OR public.is_my_supplier(seller_id)
         OR public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE POLICY mkt_orders_seller_read ON public.marketplace_orders FOR SELECT TO authenticated
  USING (public.is_marketplace_order_seller(id) OR public.has_role(auth.uid(), 'admin'::public.app_role));