ALTER TYPE public.product_status ADD VALUE IF NOT EXISTS 'pending_review';
ALTER TYPE public.product_status ADD VALUE IF NOT EXISTS 'rejected';

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS moderated_at timestamptz,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz;

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS category_group text NOT NULL DEFAULT 'parts';

CREATE TABLE IF NOT EXISTS public.product_compatibility (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  device_model_id uuid NOT NULL REFERENCES public.device_models(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, device_model_id)
);
GRANT SELECT ON public.product_compatibility TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_compatibility TO authenticated;
GRANT ALL ON public.product_compatibility TO service_role;
ALTER TABLE public.product_compatibility ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Compatibility readable for visible products"
ON public.product_compatibility FOR SELECT
USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id));

CREATE POLICY "Sellers manage their own compatibility"
ON public.product_compatibility FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.products p JOIN public.suppliers s ON s.id = p.seller_id
  WHERE p.id = product_id AND (s.user_id = auth.uid() OR public.has_role(auth.uid(),'admin'))))
WITH CHECK (EXISTS (SELECT 1 FROM public.products p JOIN public.suppliers s ON s.id = p.seller_id
  WHERE p.id = product_id AND (s.user_id = auth.uid() OR public.has_role(auth.uid(),'admin'))));

CREATE INDEX IF NOT EXISTS idx_product_compat_product ON public.product_compatibility(product_id);
CREATE INDEX IF NOT EXISTS idx_product_compat_model ON public.product_compatibility(device_model_id);

CREATE OR REPLACE FUNCTION public.mark_item_packed(_item_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_seller uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT seller_id INTO v_seller FROM public.marketplace_order_items WHERE id = _item_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item not found'; END IF;
  IF NOT (EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = v_seller AND s.user_id = auth.uid())
          OR public.has_role(auth.uid(),'admin')) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;
  UPDATE public.marketplace_order_items SET fulfilment_status = 'packed' WHERE id = _item_id;
END $$;
REVOKE ALL ON FUNCTION public.mark_item_packed(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_item_packed(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.enforce_product_moderation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_verified boolean;
BEGIN
  IF public.has_role(auth.uid(), 'admin') THEN
    IF NEW.status IS DISTINCT FROM COALESCE(OLD.status, NULL) THEN
      NEW.moderated_at := now();
      IF NEW.status::text = 'active' THEN NEW.approved_at := COALESCE(NEW.approved_at, now()); END IF;
    END IF;
    RETURN NEW;
  END IF;

  SELECT s.is_verified INTO v_verified FROM public.suppliers s WHERE s.id = NEW.seller_id;

  IF TG_OP = 'INSERT' THEN
    NEW.rejection_reason := NULL;
    NEW.moderated_at := NULL;
    IF NEW.status::text = 'draft' THEN
      NEW.approved_at := NULL;
    ELSIF COALESCE(v_verified, false) THEN
      NEW.status := 'active'::public.product_status;
      NEW.approved_at := now();
    ELSE
      NEW.status := 'pending_review'::public.product_status;
      NEW.approved_at := NULL;
    END IF;
    RETURN NEW;
  END IF;

  NEW.rejection_reason := OLD.rejection_reason;
  NEW.moderated_at := OLD.moderated_at;
  NEW.approved_at := OLD.approved_at;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status::text = 'active' THEN
      IF OLD.approved_at IS NULL AND NOT COALESCE(v_verified, false) THEN
        NEW.status := 'pending_review'::public.product_status;
      ELSIF OLD.approved_at IS NULL THEN
        NEW.approved_at := now();
      END IF;
    ELSIF NEW.status::text IN ('rejected', 'pending_review') AND OLD.status::text NOT IN ('rejected','pending_review') THEN
      RAISE EXCEPTION 'Sellers cannot set moderation statuses';
    END IF;
  END IF;

  IF NOT COALESCE(v_verified, false)
     AND OLD.status::text = 'active'
     AND NEW.status::text = 'active'
     AND (NEW.title IS DISTINCT FROM OLD.title
          OR NEW.category_id IS DISTINCT FROM OLD.category_id
          OR NEW.images::text IS DISTINCT FROM OLD.images::text) THEN
    NEW.status := 'pending_review'::public.product_status;
  END IF;

  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.enforce_product_moderation() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_enforce_product_moderation ON public.products;
CREATE TRIGGER trg_enforce_product_moderation
BEFORE INSERT OR UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.enforce_product_moderation();

DROP POLICY IF EXISTS "Admins manage all products" ON public.products;
CREATE POLICY "Admins manage all products" ON public.products FOR ALL TO authenticated
USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

ALTER TABLE public.requests ADD COLUMN IF NOT EXISTS quantity integer NOT NULL DEFAULT 1;

CREATE OR REPLACE FUNCTION public.validate_request_quantity()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.quantity IS NULL OR NEW.quantity < 1 OR NEW.quantity > 10000 THEN
    RAISE EXCEPTION 'quantity must be between 1 and 10000';
  END IF;
  RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.validate_request_quantity() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_validate_request_quantity ON public.requests;
CREATE TRIGGER trg_validate_request_quantity
BEFORE INSERT OR UPDATE ON public.requests
FOR EACH ROW EXECUTE FUNCTION public.validate_request_quantity();