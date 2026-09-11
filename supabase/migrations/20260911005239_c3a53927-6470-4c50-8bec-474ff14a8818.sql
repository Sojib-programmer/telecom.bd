-- Fix infinite recursion between marketplace_orders and marketplace_order_items RLS policies.
-- The previous policies cross-joined the two tables, causing PostgreSQL 42P17 recursion.

-- SECURITY DEFINER helpers: these read the tables directly (bypassing RLS) so policies can use
-- them without triggering each other.

CREATE OR REPLACE FUNCTION public.is_marketplace_order_buyer(_order_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.marketplace_orders o
    WHERE o.id = _order_id AND o.buyer_id = auth.uid()
  );
$$;
REVOKE ALL ON FUNCTION public.is_marketplace_order_buyer(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_marketplace_order_buyer(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_marketplace_order_seller(_order_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.marketplace_order_items i
    WHERE i.order_id = _order_id AND public.is_my_supplier(i.seller_id)
  );
$$;
REVOKE ALL ON FUNCTION public.is_marketplace_order_seller(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_marketplace_order_seller(uuid) TO authenticated, service_role;

-- Drop the old cross-referencing policies.
DROP POLICY IF EXISTS mkt_items_read ON public.marketplace_order_items;
DROP POLICY IF EXISTS mkt_orders_seller_read ON public.marketplace_orders;

-- New policy: items visible to the order buyer, the item's seller, or admins.
CREATE POLICY mkt_items_read ON public.marketplace_order_items
  FOR SELECT TO authenticated
  USING (
    public.is_marketplace_order_buyer(order_id)
    OR public.is_my_supplier(seller_id)
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  );

-- New policy: orders visible to any seller on the order, or admins.
CREATE POLICY mkt_orders_seller_read ON public.marketplace_orders
  FOR SELECT TO authenticated
  USING (
    public.is_marketplace_order_seller(id)
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  );