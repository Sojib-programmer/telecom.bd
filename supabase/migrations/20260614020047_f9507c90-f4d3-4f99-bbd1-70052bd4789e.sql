
-- Short code on requests for Telegram /quote command
ALTER TABLE public.requests ADD COLUMN IF NOT EXISTS short_code TEXT UNIQUE;

CREATE OR REPLACE FUNCTION public.gen_request_short_code()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.short_code IS NULL OR NEW.short_code = '' THEN
    NEW.short_code := upper(substring(replace(gen_random_uuid()::text,'-',''), 1, 8));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_gen_request_short_code ON public.requests;
CREATE TRIGGER trg_gen_request_short_code
  BEFORE INSERT ON public.requests
  FOR EACH ROW EXECUTE FUNCTION public.gen_request_short_code();

-- Storage RLS: request-photos
-- Path convention: {request_id}/{filename}
DROP POLICY IF EXISTS "request_photos_buyer_insert" ON storage.objects;
CREATE POLICY "request_photos_buyer_insert" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'request-photos'
  AND EXISTS (
    SELECT 1 FROM public.requests r
    WHERE r.id::text = (storage.foldername(name))[1]
      AND r.buyer_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "request_photos_buyer_select" ON storage.objects;
CREATE POLICY "request_photos_buyer_select" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'request-photos'
  AND EXISTS (
    SELECT 1 FROM public.requests r
    WHERE r.id::text = (storage.foldername(name))[1]
      AND r.buyer_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "request_photos_supplier_select" ON storage.objects;
CREATE POLICY "request_photos_supplier_select" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'request-photos'
  AND EXISTS (
    SELECT 1
    FROM public.request_matches rm
    JOIN public.suppliers s ON s.id = rm.supplier_id
    WHERE rm.request_id::text = (storage.foldername(name))[1]
      AND s.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "request_photos_admin_select" ON storage.objects;
CREATE POLICY "request_photos_admin_select" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'request-photos'
  AND public.has_role(auth.uid(), 'admin')
);

-- Storage RLS: supplier-docs
-- Path convention: {user_id}/{filename}
DROP POLICY IF EXISTS "supplier_docs_owner_all" ON storage.objects;
CREATE POLICY "supplier_docs_owner_all" ON storage.objects
FOR ALL TO authenticated
USING (
  bucket_id = 'supplier-docs'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'supplier-docs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "supplier_docs_admin_select" ON storage.objects;
CREATE POLICY "supplier_docs_admin_select" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'supplier-docs'
  AND public.has_role(auth.uid(), 'admin')
);
