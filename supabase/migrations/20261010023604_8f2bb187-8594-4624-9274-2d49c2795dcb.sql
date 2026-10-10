DROP POLICY IF EXISTS product_images_seller_write ON storage.objects;
DROP POLICY IF EXISTS product_images_seller_update ON storage.objects;
DROP POLICY IF EXISTS product_images_seller_delete ON storage.objects;

CREATE POLICY product_images_seller_write
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (
      SELECT 1
      FROM public.suppliers s
      WHERE s.user_id = auth.uid()
        AND s.id::text = (storage.foldername(name))[1]
    )
  )
);

CREATE POLICY product_images_seller_update
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (
      SELECT 1
      FROM public.suppliers s
      WHERE s.user_id = auth.uid()
        AND s.id::text = (storage.foldername(name))[1]
    )
  )
)
WITH CHECK (
  bucket_id = 'product-images'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (
      SELECT 1
      FROM public.suppliers s
      WHERE s.user_id = auth.uid()
        AND s.id::text = (storage.foldername(name))[1]
    )
  )
);

CREATE POLICY product_images_seller_delete
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (
      SELECT 1
      FROM public.suppliers s
      WHERE s.user_id = auth.uid()
        AND s.id::text = (storage.foldername(name))[1]
    )
  )
);