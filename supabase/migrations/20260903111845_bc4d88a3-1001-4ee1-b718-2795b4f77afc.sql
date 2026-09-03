CREATE OR REPLACE FUNCTION public.is_my_supplier(_supplier_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = _supplier_id AND s.user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.buyer_dealt_with_supplier(_supplier_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.quotes q JOIN public.requests r ON r.id = q.request_id
    WHERE q.supplier_id = _supplier_id AND r.buyer_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.orders o WHERE o.supplier_id = _supplier_id AND o.buyer_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.marketplace_order_items i
    JOIN public.marketplace_orders mo ON mo.id = i.order_id
    WHERE i.seller_id = _supplier_id AND mo.buyer_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.supplier_matched_request(_request_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.request_matches rm JOIN public.suppliers s ON s.id = rm.supplier_id
    WHERE rm.request_id = _request_id AND s.user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_my_supplier(uuid) FROM public;
REVOKE ALL ON FUNCTION public.buyer_dealt_with_supplier(uuid) FROM public;
REVOKE ALL ON FUNCTION public.supplier_matched_request(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.is_my_supplier(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.buyer_dealt_with_supplier(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.supplier_matched_request(uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS suppliers_select_scoped ON public.suppliers;
CREATE POLICY suppliers_select_scoped ON public.suppliers FOR SELECT TO authenticated
USING (
  auth.uid() = user_id
  OR public.has_role(auth.uid(), 'admin')
  OR (approval_status = 'approved' AND public.buyer_dealt_with_supplier(id))
);

DROP POLICY IF EXISTS products_auth_read ON public.products;
CREATE POLICY products_auth_read ON public.products FOR SELECT TO authenticated
USING (
  status = 'active'::product_status
  OR public.is_my_supplier(seller_id)
  OR public.has_role(auth.uid(), 'admin')
);

DROP POLICY IF EXISTS products_seller_update ON public.products;
CREATE POLICY products_seller_update ON public.products FOR UPDATE TO authenticated
USING (public.is_my_supplier(seller_id) OR public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.is_my_supplier(seller_id) OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS products_seller_delete ON public.products;
CREATE POLICY products_seller_delete ON public.products FOR DELETE TO authenticated
USING (public.is_my_supplier(seller_id) OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS orders_select_parties ON public.orders;
CREATE POLICY orders_select_parties ON public.orders FOR SELECT TO authenticated
USING (
  auth.uid() = buyer_id
  OR public.has_role(auth.uid(), 'admin')
  OR public.is_my_supplier(supplier_id)
);

DROP POLICY IF EXISTS quotes_select_visible ON public.quotes;
CREATE POLICY quotes_select_visible ON public.quotes FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR EXISTS (SELECT 1 FROM public.requests r WHERE r.id = quotes.request_id AND r.buyer_id = auth.uid())
  OR public.is_my_supplier(quotes.supplier_id)
);

DROP POLICY IF EXISTS requests_select_visible ON public.requests;
CREATE POLICY requests_select_visible ON public.requests FOR SELECT TO authenticated
USING (
  auth.uid() = buyer_id
  OR public.has_role(auth.uid(), 'admin')
  OR public.supplier_matched_request(id)
);

GRANT SELECT (slug, logo_url, banner_url) ON public.suppliers TO authenticated;