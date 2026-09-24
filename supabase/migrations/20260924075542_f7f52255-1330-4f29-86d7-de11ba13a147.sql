
ALTER TABLE public.suppliers ADD COLUMN IF NOT EXISTS description text;

UPDATE public.suppliers SET slug = lower(regexp_replace(business_name, '[^a-zA-Z0-9]+', '-', 'g'))
WHERE slug IS NULL OR btrim(slug) = '';

CREATE UNIQUE INDEX IF NOT EXISTS suppliers_slug_key ON public.suppliers (lower(slug)) WHERE slug IS NOT NULL;

CREATE OR REPLACE FUNCTION public.shop_slug_available(_slug text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT length(btrim(coalesce(_slug,''))) >= 3
     AND btrim(_slug) ~ '^[a-z0-9-]+$'
     AND NOT EXISTS (
       SELECT 1 FROM public.suppliers s
        WHERE lower(s.slug) = lower(btrim(_slug))
          AND s.user_id IS DISTINCT FROM auth.uid()
     );
$$;

CREATE OR REPLACE FUNCTION public.public_shop(_slug text)
RETURNS TABLE(
  id uuid, business_name text, slug text, district text, description text,
  logo_url text, banner_url text, reliability_score numeric, is_verified boolean,
  created_at timestamptz, live_listings bigint
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id, s.business_name, s.slug, s.district, s.description,
         s.logo_url, s.banner_url, s.reliability_score, s.is_verified, s.created_at,
         (SELECT count(*) FROM public.products p WHERE p.seller_id = s.id AND p.status = 'active')
  FROM public.suppliers s
  WHERE lower(s.slug) = lower(btrim(_slug))
    AND s.approval_status = 'approved';
$$;

CREATE OR REPLACE FUNCTION public.public_shops()
RETURNS TABLE(
  id uuid, business_name text, slug text, district text, description text,
  logo_url text, banner_url text, reliability_score numeric, is_verified boolean,
  live_listings bigint
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id, s.business_name, s.slug, s.district, s.description,
         s.logo_url, s.banner_url, s.reliability_score, s.is_verified,
         count(p.id)
  FROM public.suppliers s
  JOIN public.products p ON p.seller_id = s.id AND p.status = 'active'
  WHERE s.approval_status = 'approved' AND s.slug IS NOT NULL
  GROUP BY s.id
  ORDER BY s.is_verified DESC, count(p.id) DESC;
$$;

CREATE OR REPLACE FUNCTION public.create_supplier_application(
  _business_name text, _slug text, _contact_phone text, _whatsapp text,
  _district text, _address text, _description text, _categories text[],
  _nid_url text, _trade_license_url text, _logo_url text, _banner_url text
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
      'New seller application: ' || btrim(_business_name),
      'Review documents and approve or reject.', '/admin/suppliers');
  END LOOP;

  RETURN v_id;
END $$;

REVOKE ALL ON FUNCTION public.create_supplier_application(text,text,text,text,text,text,text,text[],text,text,text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_supplier_application(text,text,text,text,text,text,text,text[],text,text,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.shop_slug_available(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.public_shop(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.public_shops() TO anon, authenticated;
