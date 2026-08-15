
DROP POLICY IF EXISTS products_public_read_active ON public.products;

CREATE POLICY products_public_read_active ON public.products
FOR SELECT TO anon
USING (status = 'active'::public.product_status);

CREATE POLICY products_auth_read ON public.products
FOR SELECT TO authenticated
USING (
  status = 'active'::public.product_status
  OR EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = products.seller_id AND s.user_id = auth.uid())
  OR public.has_role(auth.uid(), 'admin'::public.app_role)
);
