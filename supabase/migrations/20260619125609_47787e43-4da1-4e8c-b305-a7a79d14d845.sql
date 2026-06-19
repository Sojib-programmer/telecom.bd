
-- 1. RATINGS
DROP POLICY IF EXISTS ratings_select_all ON public.ratings;
CREATE POLICY ratings_select_parties ON public.ratings
  FOR SELECT TO authenticated
  USING (
    auth.uid() = buyer_id
    OR public.has_role(auth.uid(), 'admin')
    OR EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = ratings.supplier_id AND s.user_id = auth.uid())
  );

-- 2. SUPPLIERS SELECT
DROP POLICY IF EXISTS suppliers_select_authenticated ON public.suppliers;
CREATE POLICY suppliers_select_scoped ON public.suppliers
  FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR public.has_role(auth.uid(), 'admin')
    OR (
      approval_status = 'approved'
      AND (
        EXISTS (
          SELECT 1 FROM public.quotes q
          JOIN public.requests r ON r.id = q.request_id
          WHERE q.supplier_id = suppliers.id AND r.buyer_id = auth.uid()
        )
        OR EXISTS (
          SELECT 1 FROM public.orders o
          WHERE o.supplier_id = suppliers.id AND o.buyer_id = auth.uid()
        )
      )
    )
  );

-- Column-level privileges: hide nid_url, trade_license_url, telegram_chat_id, address from non-admins
REVOKE SELECT ON public.suppliers FROM authenticated;
GRANT SELECT (
  id, user_id, business_name, contact_phone, whatsapp_number, district,
  categories_supplied, is_verified, reliability_score, avg_response_time_minutes,
  total_orders, completed_orders, on_time_orders, availability_active,
  approval_status, rejection_reason, created_at, updated_at
) ON public.suppliers TO authenticated;

-- Owners need to update sensitive fields they own; admins need full reads via service_role or direct cols.
-- Admin reads of sensitive columns will go through a SECURITY DEFINER RPC.

-- 2b. SUPPLIERS UPDATE: prevent self-escalation via trigger
DROP POLICY IF EXISTS suppliers_update_own_or_admin ON public.suppliers;
CREATE POLICY suppliers_update_own_or_admin ON public.suppliers
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.prevent_supplier_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;
  IF NEW.approval_status IS DISTINCT FROM OLD.approval_status
     OR NEW.is_verified IS DISTINCT FROM OLD.is_verified
     OR NEW.reliability_score IS DISTINCT FROM OLD.reliability_score
     OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
     OR NEW.total_orders IS DISTINCT FROM OLD.total_orders
     OR NEW.completed_orders IS DISTINCT FROM OLD.completed_orders
     OR NEW.on_time_orders IS DISTINCT FROM OLD.on_time_orders
     OR NEW.avg_response_time_minutes IS DISTINCT FROM OLD.avg_response_time_minutes
     OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Cannot modify platform-controlled supplier fields';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_supplier_escalation ON public.suppliers;
CREATE TRIGGER prevent_supplier_escalation
  BEFORE UPDATE ON public.suppliers
  FOR EACH ROW EXECUTE FUNCTION public.prevent_supplier_privilege_escalation();

-- 3. COMMISSION RULES: admin-only reads
DROP POLICY IF EXISTS commission_select_all ON public.commission_rules;
CREATE POLICY commission_select_admin ON public.commission_rules
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 4. ORDERS: remove buyer direct insert
DROP POLICY IF EXISTS orders_insert_buyer ON public.orders;

-- 5. QUOTES: tighten UPDATE to supplier/admin (no buyer)
DROP POLICY IF EXISTS quotes_update_supplier_or_admin ON public.quotes;
CREATE POLICY quotes_update_supplier_or_admin ON public.quotes
  FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = quotes.supplier_id AND s.user_id = auth.uid())
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = quotes.supplier_id AND s.user_id = auth.uid())
  );

-- 6. accept_quote RPC
CREATE OR REPLACE FUNCTION public.accept_quote(_quote_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_quote public.quotes%ROWTYPE;
  v_request public.requests%ROWTYPE;
  v_order_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  SELECT * INTO v_quote FROM public.quotes WHERE id = _quote_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Quote not found'; END IF;

  SELECT * INTO v_request FROM public.requests WHERE id = v_quote.request_id;
  IF NOT FOUND OR v_request.buyer_id <> auth.uid() THEN
    RAISE EXCEPTION 'Not authorized for this quote';
  END IF;

  IF v_quote.status IN ('accepted','rejected','expired') THEN
    RAISE EXCEPTION 'Quote no longer acceptable';
  END IF;

  INSERT INTO public.orders (
    request_id, quote_id, buyer_id, supplier_id,
    buyer_price, supplier_price, margin_amount, status, order_number
  ) VALUES (
    v_request.id, v_quote.id, v_request.buyer_id, v_quote.supplier_id,
    v_quote.buyer_price, v_quote.supplier_price, v_quote.margin_amount,
    'accepted', ''
  ) RETURNING id INTO v_order_id;

  UPDATE public.quotes SET status = 'accepted' WHERE id = v_quote.id;
  UPDATE public.quotes SET status = 'rejected'
    WHERE request_id = v_request.id AND id <> v_quote.id
      AND status NOT IN ('accepted','rejected');
  UPDATE public.requests SET status = 'accepted' WHERE id = v_request.id;
  INSERT INTO public.order_status_events (order_id, to_status, changed_by, note)
    VALUES (v_order_id, 'accepted', auth.uid(), 'Quote accepted by buyer');

  RETURN v_order_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.accept_quote(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_quote(uuid) TO authenticated;

-- 7. Lock down has_role from anon
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;
