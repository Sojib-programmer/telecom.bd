
-- 1) Shops auto-approve on application
CREATE OR REPLACE FUNCTION public.create_supplier_application(
  _business_name text, _slug text, _contact_phone text, _whatsapp text,
  _district text, _address text, _description text, _categories text[],
  _nid_url text, _trade_license_url text, _logo_url text, _banner_url text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $fn$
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
    'approved'
  ) RETURNING id INTO v_id;

  INSERT INTO public.user_roles (user_id, role) VALUES (auth.uid(), 'supplier')
  ON CONFLICT (user_id, role) DO NOTHING;

  FOR a IN SELECT user_id FROM public.user_roles WHERE role = 'admin' LOOP
    PERFORM public.notify_user(a.user_id, 'supplier_application',
      'New shop is live: ' || btrim(_business_name),
      'Opened via open publishing. Review documents and verify or suspend.', '/admin/suppliers');
  END LOOP;

  RETURN v_id;
END
$fn$;

-- 2) Listings publish immediately; admins retain moderation control
CREATE OR REPLACE FUNCTION public.enforce_product_moderation()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $fn$
BEGIN
  IF public.has_role(auth.uid(), 'admin') THEN
    IF NEW.status IS DISTINCT FROM COALESCE(OLD.status, NULL) THEN
      NEW.moderated_at := now();
      IF NEW.status::text = 'active' THEN NEW.approved_at := COALESCE(NEW.approved_at, now()); END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.rejection_reason := NULL;
    NEW.moderated_at := NULL;
    IF NEW.status::text = 'draft' THEN
      NEW.approved_at := NULL;
    ELSE
      NEW.status := 'active'::public.product_status;
      NEW.approved_at := now();
    END IF;
    RETURN NEW;
  END IF;

  -- sellers cannot rewrite moderation metadata
  NEW.rejection_reason := OLD.rejection_reason;
  NEW.moderated_at := OLD.moderated_at;
  NEW.approved_at := OLD.approved_at;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status::text IN ('rejected', 'pending_review') THEN
      RAISE EXCEPTION 'Sellers cannot set moderation statuses';
    END IF;
    -- a listing an admin rejected stays down until an admin clears it
    IF OLD.status::text = 'rejected' AND NEW.status::text = 'active' THEN
      RAISE EXCEPTION 'This listing was removed by the platform. Contact support to restore it.';
    END IF;
    IF NEW.status::text = 'active' THEN
      NEW.approved_at := COALESCE(OLD.approved_at, now());
    END IF;
  END IF;

  RETURN NEW;
END
$fn$;
