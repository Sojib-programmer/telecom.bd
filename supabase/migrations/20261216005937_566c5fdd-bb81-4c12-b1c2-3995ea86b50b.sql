-- 1. Shop applications: server decides approval, never the caller
CREATE OR REPLACE FUNCTION public.guard_supplier_insert()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF public.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
  NEW.approval_status := 'pending';
  NEW.rejection_reason := NULL;
  NEW.is_verified := false;
  NEW.reliability_score := 0;
  NEW.total_orders := 0; NEW.completed_orders := 0; NEW.on_time_orders := 0;
  NEW.commission_percent_override := NULL;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.create_supplier_application(_business_name text, _slug text, _contact_phone text, _whatsapp text, _district text, _address text, _description text, _categories text[], _nid_url text, _trade_license_url text, _logo_url text, _banner_url text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_id uuid; v_slug text; a record;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF EXISTS (SELECT 1 FROM public.suppliers WHERE user_id = auth.uid()) THEN
    RAISE EXCEPTION 'You already have a shop';
  END IF;
  IF length(btrim(coalesce(_business_name,''))) < 2 THEN RAISE EXCEPTION 'Shop name is required'; END IF;
  IF length(btrim(coalesce(_contact_phone,''))) < 8 THEN RAISE EXCEPTION 'A valid phone number is required'; END IF;
  IF coalesce(array_length(_categories,1),0) = 0 THEN RAISE EXCEPTION 'Pick at least one category'; END IF;

  v_slug := lower(btrim(coalesce(NULLIF(btrim(_slug),''),
            regexp_replace(_business_name, '[^a-zA-Z0-9]+', '-', 'g'))));
  v_slug := btrim(v_slug, '-');
  IF v_slug = '' THEN v_slug := 'shop'; END IF;
  WHILE EXISTS (SELECT 1 FROM public.suppliers WHERE lower(slug) = v_slug) LOOP
    v_slug := v_slug || '-' || substring(replace(gen_random_uuid()::text,'-',''), 1, 4);
  END LOOP;

  INSERT INTO public.suppliers (
    user_id, business_name, slug, contact_phone, whatsapp_number, district, address,
    description, categories_supplied, nid_url, trade_license_url, logo_url, banner_url,
    approval_status
  ) VALUES (
    auth.uid(), btrim(_business_name), v_slug, btrim(_contact_phone), NULLIF(btrim(coalesce(_whatsapp,'')),''),
    btrim(coalesce(_district,'')), NULLIF(btrim(coalesce(_address,'')),''),
    NULLIF(btrim(coalesce(_description,'')),''), _categories,
    NULLIF(_nid_url,''), NULLIF(_trade_license_url,''), NULLIF(_logo_url,''), NULLIF(_banner_url,''),
    'pending'
  ) RETURNING id INTO v_id;

  INSERT INTO public.user_roles (user_id, role) VALUES (auth.uid(), 'supplier')
  ON CONFLICT (user_id, role) DO NOTHING;

  FOR a IN SELECT user_id FROM public.user_roles WHERE role = 'admin' LOOP
    PERFORM public.notify_user(a.user_id, 'supplier_application',
      'New shop application: ' || btrim(_business_name),
      'Review the documents, then approve or reject the shop.', '/admin/moderation');
  END LOOP;

  RETURN v_id;
END
$function$;

-- 2. Listings: instant publish only for approved + verified shops
CREATE OR REPLACE FUNCTION public.enforce_product_moderation()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_trusted boolean;
BEGIN
  IF public.has_role(auth.uid(), 'admin') THEN
    IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN
      NEW.moderated_at := now();
      IF NEW.status::text = 'active' THEN NEW.approved_at := COALESCE(NEW.approved_at, now()); END IF;
    END IF;
    RETURN NEW;
  END IF;

  v_trusted := EXISTS (SELECT 1 FROM public.suppliers s
                       WHERE s.id = NEW.seller_id AND s.approval_status = 'approved' AND s.is_verified);

  IF TG_OP = 'INSERT' THEN
    NEW.rejection_reason := NULL;
    NEW.moderated_at := NULL;
    IF NEW.status::text = 'draft' THEN
      NEW.approved_at := NULL;
    ELSIF v_trusted THEN
      NEW.status := 'active'::public.product_status;
      NEW.approved_at := now();
    ELSE
      NEW.status := 'pending_review'::public.product_status;
      NEW.approved_at := NULL;
    END IF;
    RETURN NEW;
  END IF;

  -- sellers cannot rewrite moderation metadata
  NEW.rejection_reason := OLD.rejection_reason;
  NEW.moderated_at := OLD.moderated_at;
  NEW.approved_at := OLD.approved_at;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status::text = 'rejected' THEN
      RAISE EXCEPTION 'Sellers cannot set moderation statuses';
    END IF;
    -- a listing an admin rejected stays down until an admin clears it
    IF OLD.status::text = 'rejected' AND NEW.status::text IN ('active','pending_review') THEN
      RAISE EXCEPTION 'This listing was removed by the platform. Contact support to restore it.';
    END IF;
    IF NEW.status::text IN ('active','pending_review') THEN
      IF v_trusted THEN
        NEW.status := 'active'::public.product_status;
        NEW.approved_at := COALESCE(OLD.approved_at, now());
      ELSE
        NEW.status := 'pending_review'::public.product_status;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END
$function$;

-- 3. Revoking the seller role also takes the shop offline
CREATE OR REPLACE FUNCTION public.admin_set_role(_user_id uuid, _role app_role, _grant boolean)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Admin only'; END IF;
  IF _grant THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, _role) ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    DELETE FROM public.user_roles WHERE user_id = _user_id AND role = _role;
    IF _role = 'supplier' THEN
      UPDATE public.suppliers SET approval_status = 'suspended'
       WHERE user_id = _user_id AND approval_status IN ('approved','pending');
    END IF;
  END IF;
END $function$;

-- 4. Order items: status changes only through the fulfilment functions
DROP POLICY IF EXISTS mkt_items_seller_update ON public.marketplace_order_items;
REVOKE UPDATE ON public.marketplace_order_items FROM anon, authenticated;
REVOKE UPDATE (fulfilment_status, courier, tracking_code, shipped_at, delivered_at, updated_at, cancel_reason)
  ON public.marketplace_order_items FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.mark_item_shipped(_item_id uuid, _courier text, _tracking text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_seller uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT seller_id INTO v_seller FROM public.marketplace_order_items WHERE id=_item_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item not found'; END IF;
  IF NOT (EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id=v_seller AND s.user_id=auth.uid()) OR public.has_role(auth.uid(),'admin')) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF length(btrim(COALESCE(_courier,''))) < 2 THEN RAISE EXCEPTION 'Courier name required'; END IF;
  IF length(btrim(COALESCE(_tracking,''))) < 4 THEN RAISE EXCEPTION 'Tracking code required'; END IF;
  UPDATE public.marketplace_order_items
     SET fulfilment_status='shipped', courier=left(btrim(_courier),80), tracking_code=left(btrim(_tracking),80), shipped_at=now()
   WHERE id=_item_id AND fulfilment_status IN ('pending','packed');
  IF NOT FOUND THEN RAISE EXCEPTION 'Item must be pending or packed to ship'; END IF;
END $function$;

CREATE OR REPLACE FUNCTION public.mark_item_delivered(_item_id uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_seller uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT seller_id INTO v_seller FROM public.marketplace_order_items WHERE id=_item_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item not found'; END IF;
  IF NOT (EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id=v_seller AND s.user_id=auth.uid()) OR public.has_role(auth.uid(),'admin')) THEN RAISE EXCEPTION 'Not authorized'; END IF;
  UPDATE public.marketplace_order_items SET fulfilment_status='delivered', delivered_at=now()
   WHERE id=_item_id AND fulfilment_status='shipped'
     AND shipped_at IS NOT NULL AND length(btrim(COALESCE(tracking_code,''))) >= 4;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item must be shipped with a tracking code first'; END IF;
END $function$;

-- 5. Quotes: only the buyer (or an admin) decides acceptance, on insert too
CREATE OR REPLACE FUNCTION public.guard_quote_status()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF public.has_role(auth.uid(),'admin') THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.status := 'pending';
    RETURN NEW;
  END IF;
  IF EXISTS (SELECT 1 FROM public.requests r WHERE r.id=NEW.request_id AND r.buyer_id=auth.uid()) THEN RETURN NEW; END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('accepted','rejected') THEN
    RAISE EXCEPTION 'Only the buyer can accept or reject a quote';
  END IF;
  RETURN NEW;
END $function$;

DROP TRIGGER IF EXISTS guard_quote_status ON public.quotes;
CREATE TRIGGER guard_quote_status BEFORE INSERT OR UPDATE ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION public.guard_quote_status();
REVOKE EXECUTE ON FUNCTION public.guard_quote_status() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_supplier_insert() FROM PUBLIC, anon, authenticated;

-- 6. Commission ledger: amounts are non-negative and fixed once recorded
CREATE OR REPLACE FUNCTION public.ledger_protect_amounts()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.amount_bdt IS NULL OR NEW.amount_bdt < 0 THEN
    RAISE EXCEPTION 'Ledger amount cannot be negative';
  END IF;
  IF TG_OP = 'UPDATE' AND (
       NEW.amount_bdt IS DISTINCT FROM OLD.amount_bdt
    OR NEW.seller_id IS DISTINCT FROM OLD.seller_id
    OR NEW.order_item_id IS DISTINCT FROM OLD.order_item_id
    OR NEW.entry_type IS DISTINCT FROM OLD.entry_type) THEN
    RAISE EXCEPTION 'Ledger amount and identity fields are immutable';
  END IF;
  RETURN NEW;
END $function$;
REVOKE EXECUTE ON FUNCTION public.ledger_protect_amounts() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_ledger_protect_amounts ON public.seller_commission_ledger;
CREATE TRIGGER trg_ledger_protect_amounts BEFORE INSERT OR UPDATE ON public.seller_commission_ledger
  FOR EACH ROW EXECUTE FUNCTION public.ledger_protect_amounts();