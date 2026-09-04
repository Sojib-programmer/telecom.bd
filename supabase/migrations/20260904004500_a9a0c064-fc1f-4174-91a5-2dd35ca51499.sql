CREATE OR REPLACE FUNCTION public.public_seller_card(_seller_id uuid)
RETURNS TABLE (
  id uuid,
  business_name text,
  slug text,
  district text,
  reliability_score numeric,
  is_verified boolean
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id, s.business_name, s.slug, s.district, s.reliability_score, s.is_verified
  FROM public.suppliers s
  WHERE s.id = _seller_id
    AND s.approval_status = 'approved'
    AND EXISTS (SELECT 1 FROM public.products p WHERE p.seller_id = s.id AND p.status = 'active');
$$;

REVOKE ALL ON FUNCTION public.public_seller_card(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.public_seller_card(uuid) TO anon, authenticated, service_role;