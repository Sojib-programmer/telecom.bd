alter function public.has_role(uuid, public.app_role) set search_path = public;
alter function public.handle_new_user() set search_path = public;
alter function public.set_updated_at() set search_path = public;
alter function public.gen_order_number() set search_path = public;
alter function public.validate_rating() set search_path = public;

revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.gen_order_number() from public, anon, authenticated;
revoke execute on function public.validate_rating() from public, anon, authenticated;

insert into public.categories (slug, name, description, display_order) values
  ('screens',      'Screens (LCD/OLED)',      'Display assemblies — LCD, OLED, incell, hard OLED', 1),
  ('batteries',    'Batteries',                'Phone batteries — original and aftermarket',         2),
  ('charging',     'Charging IC & Ports',      'Charging IC, USB-C / Lightning ports, flex cables',  3),
  ('back-panels',  'Back Panels',              'Back glass, housing, frames',                        4),
  ('cameras',      'Cameras',                  'Front and rear camera modules',                      5),
  ('motherboard',  'Motherboard Components',   'PMIC, audio IC, baseband, small components',         6)
on conflict (slug) do nothing;

insert into public.device_models (brand, model_name, release_year) values
  ('Apple', 'iPhone 11', 2019), ('Apple', 'iPhone 12', 2020), ('Apple', 'iPhone 13', 2021),
  ('Apple', 'iPhone 14', 2022), ('Apple', 'iPhone 15', 2023), ('Apple', 'iPhone X', 2017),
  ('Apple', 'iPhone XR', 2018), ('Samsung', 'Galaxy A52', 2021), ('Samsung', 'Galaxy A54', 2023),
  ('Samsung', 'Galaxy S22', 2022), ('Samsung', 'Galaxy S23', 2023), ('Samsung', 'Galaxy M32', 2021),
  ('Xiaomi', 'Redmi Note 11', 2022), ('Xiaomi', 'Redmi Note 12', 2023), ('Xiaomi', 'Redmi 10C', 2022),
  ('Oppo', 'A77', 2022), ('Oppo', 'Reno 8', 2022), ('Vivo', 'Y22', 2022), ('Vivo', 'V25', 2022),
  ('Realme', 'C55', 2023), ('Realme', 'Narzo 50', 2022)
on conflict do nothing;

insert into public.commission_rules (urgency, margin_percent) values
  ('normal', 10), ('urgent', 15), ('emergency', 20)
on conflict do nothing;

ALTER TABLE public.requests ADD COLUMN IF NOT EXISTS short_code TEXT UNIQUE;

CREATE OR REPLACE FUNCTION public.gen_request_short_code()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.short_code IS NULL OR NEW.short_code = '' THEN
    NEW.short_code := upper(substring(replace(gen_random_uuid()::text,'-',''), 1, 8));
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.gen_request_short_code() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_gen_request_short_code ON public.requests;
CREATE TRIGGER trg_gen_request_short_code BEFORE INSERT ON public.requests
  FOR EACH ROW EXECUTE FUNCTION public.gen_request_short_code();

DROP POLICY IF EXISTS "request_photos_buyer_insert" ON storage.objects;
CREATE POLICY "request_photos_buyer_insert" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'request-photos' AND EXISTS (
  SELECT 1 FROM public.requests r WHERE r.id::text = (storage.foldername(name))[1] AND r.buyer_id = auth.uid()));

DROP POLICY IF EXISTS "request_photos_buyer_select" ON storage.objects;
CREATE POLICY "request_photos_buyer_select" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'request-photos' AND EXISTS (
  SELECT 1 FROM public.requests r WHERE r.id::text = (storage.foldername(name))[1] AND r.buyer_id = auth.uid()));

DROP POLICY IF EXISTS "request_photos_supplier_select" ON storage.objects;
CREATE POLICY "request_photos_supplier_select" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'request-photos' AND EXISTS (
  SELECT 1 FROM public.request_matches rm JOIN public.suppliers s ON s.id = rm.supplier_id
  WHERE rm.request_id::text = (storage.foldername(name))[1] AND s.user_id = auth.uid()));

DROP POLICY IF EXISTS "request_photos_admin_select" ON storage.objects;
CREATE POLICY "request_photos_admin_select" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'request-photos' AND public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "supplier_docs_owner_all" ON storage.objects;
CREATE POLICY "supplier_docs_owner_all" ON storage.objects
FOR ALL TO authenticated
USING (bucket_id = 'supplier-docs' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'supplier-docs' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "supplier_docs_admin_select" ON storage.objects;
CREATE POLICY "supplier_docs_admin_select" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'supplier-docs' AND public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS ratings_select_all ON public.ratings;
CREATE POLICY ratings_select_parties ON public.ratings
  FOR SELECT TO authenticated
  USING (auth.uid() = buyer_id OR public.has_role(auth.uid(), 'admin')
    OR EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = ratings.supplier_id AND s.user_id = auth.uid()));

DROP POLICY IF EXISTS suppliers_select_authenticated ON public.suppliers;
CREATE POLICY suppliers_select_scoped ON public.suppliers
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin')
    OR (approval_status = 'approved' AND (
      EXISTS (SELECT 1 FROM public.quotes q JOIN public.requests r ON r.id = q.request_id
              WHERE q.supplier_id = suppliers.id AND r.buyer_id = auth.uid())
      OR EXISTS (SELECT 1 FROM public.orders o WHERE o.supplier_id = suppliers.id AND o.buyer_id = auth.uid()))));

REVOKE SELECT ON public.suppliers FROM authenticated;
GRANT SELECT (
  id, user_id, business_name, contact_phone, whatsapp_number, district,
  categories_supplied, is_verified, reliability_score, avg_response_time_minutes,
  total_orders, completed_orders, on_time_orders, availability_active,
  approval_status, rejection_reason, created_at, updated_at
) ON public.suppliers TO authenticated;

DROP POLICY IF EXISTS suppliers_update_own_or_admin ON public.suppliers;
CREATE POLICY suppliers_update_own_or_admin ON public.suppliers
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.prevent_supplier_privilege_escalation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;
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
END; $$;
REVOKE EXECUTE ON FUNCTION public.prevent_supplier_privilege_escalation() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS prevent_supplier_escalation ON public.suppliers;
CREATE TRIGGER prevent_supplier_escalation BEFORE UPDATE ON public.suppliers
  FOR EACH ROW EXECUTE FUNCTION public.prevent_supplier_privilege_escalation();

DROP POLICY IF EXISTS commission_select_all ON public.commission_rules;
CREATE POLICY commission_select_admin ON public.commission_rules
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS orders_insert_buyer ON public.orders;

DROP POLICY IF EXISTS quotes_update_supplier_or_admin ON public.quotes;
CREATE POLICY quotes_update_supplier_or_admin ON public.quotes
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')
    OR EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = quotes.supplier_id AND s.user_id = auth.uid()))
  WITH CHECK (public.has_role(auth.uid(), 'admin')
    OR EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = quotes.supplier_id AND s.user_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.accept_quote(_quote_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
  IF v_quote.status IN ('accepted','rejected') THEN
    RAISE EXCEPTION 'Quote no longer acceptable';
  END IF;
  INSERT INTO public.orders (
    request_id, quote_id, buyer_id, supplier_id,
    buyer_price, supplier_price, margin_amount, status, order_number
  ) VALUES (
    v_request.id, v_quote.id, v_request.buyer_id, v_quote.supplier_id,
    v_quote.buyer_price, v_quote.supplier_price, v_quote.margin_amount, 'accepted', ''
  ) RETURNING id INTO v_order_id;
  UPDATE public.quotes SET status = 'accepted' WHERE id = v_quote.id;
  UPDATE public.quotes SET status = 'rejected'
    WHERE request_id = v_request.id AND id <> v_quote.id AND status NOT IN ('accepted','rejected');
  UPDATE public.requests SET status = 'accepted' WHERE id = v_request.id;
  INSERT INTO public.order_status_events (order_id, to_status, changed_by, note)
    VALUES (v_order_id, 'accepted', auth.uid(), 'Quote accepted by buyer');
  RETURN v_order_id;
END; $$;
REVOKE EXECUTE ON FUNCTION public.accept_quote(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_quote(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_rating(_order_id uuid, _stars int, _comment text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
  IF v_order.status <> 'delivered' THEN RAISE EXCEPTION 'Order is not delivered'; END IF;
  INSERT INTO public.ratings (order_id, buyer_id, supplier_id, stars, comment)
  VALUES (_order_id, auth.uid(), v_order.supplier_id, _stars, NULLIF(trim(_comment), ''));
  SELECT avg(stars)::numeric(4,2) INTO v_avg FROM public.ratings WHERE supplier_id = v_order.supplier_id;
  UPDATE public.suppliers SET reliability_score = coalesce(v_avg, 0) WHERE id = v_order.supplier_id;
END; $$;
REVOKE EXECUTE ON FUNCTION public.submit_rating(uuid, int, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_rating(uuid, int, text) TO authenticated;