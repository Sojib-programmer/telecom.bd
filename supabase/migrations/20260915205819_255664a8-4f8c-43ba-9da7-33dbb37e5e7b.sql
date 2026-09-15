DROP POLICY IF EXISTS "Signed-in users can view listing photos" ON storage.objects;

CREATE POLICY "listing_photos_owner_select"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'listing-photos'
  AND (
    (auth.uid())::text = (storage.foldername(name))[1]
    OR has_role(auth.uid(), 'admin'::app_role)
  )
);