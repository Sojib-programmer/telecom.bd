ALTER TABLE public.suppliers ADD COLUMN IF NOT EXISTS nid_back_url text;

CREATE OR REPLACE FUNCTION public.prevent_supplier_privilege_escalation()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE a record; docs_changed boolean;
BEGIN
  IF public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;
  docs_changed := NEW.nid_url IS DISTINCT FROM OLD.nid_url
               OR NEW.nid_back_url IS DISTINCT FROM OLD.nid_back_url
               OR NEW.trade_license_url IS DISTINCT FROM OLD.trade_license_url;
  IF docs_changed THEN
    IF (NEW.nid_url IS NOT NULL AND split_part(NEW.nid_url, '/', 1) <> auth.uid()::text)
       OR (NEW.nid_back_url IS NOT NULL AND split_part(NEW.nid_back_url, '/', 1) <> auth.uid()::text)
       OR (NEW.trade_license_url IS NOT NULL AND split_part(NEW.trade_license_url, '/', 1) <> auth.uid()::text) THEN
      RAISE EXCEPTION 'Invalid document path';
    END IF;
    NEW.is_verified := false;
  END IF;
  IF NEW.approval_status IS DISTINCT FROM OLD.approval_status
     OR (NEW.is_verified IS DISTINCT FROM OLD.is_verified AND NEW.is_verified)
     OR NEW.reliability_score IS DISTINCT FROM OLD.reliability_score
     OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
     OR NEW.total_orders IS DISTINCT FROM OLD.total_orders
     OR NEW.completed_orders IS DISTINCT FROM OLD.completed_orders
     OR NEW.on_time_orders IS DISTINCT FROM OLD.on_time_orders
     OR NEW.avg_response_time_minutes IS DISTINCT FROM OLD.avg_response_time_minutes
     OR NEW.commission_percent_override IS DISTINCT FROM OLD.commission_percent_override
     OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Cannot modify platform-controlled supplier fields';
  END IF;
  IF docs_changed AND NEW.nid_url IS NOT NULL THEN
    FOR a IN SELECT user_id FROM public.user_roles WHERE role = 'admin' LOOP
      PERFORM public.notify_user(a.user_id, 'supplier_verification',
        'Verification documents: ' || NEW.business_name,
        'Seller uploaded ID documents. Review and award the Verified badge.', '/admin/suppliers');
    END LOOP;
  END IF;
  RETURN NEW;
END; $function$;

-- Block checkout for products of non-approved sellers
CREATE OR REPLACE FUNCTION public.checkout_block_unapproved_seller()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = NEW.seller_id AND s.approval_status = 'approved') THEN
    RAISE EXCEPTION 'This seller is not currently accepting orders: %', NEW.title_snapshot;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.checkout_block_unapproved_seller() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_block_unapproved_seller ON public.marketplace_order_items;
CREATE TRIGGER trg_block_unapproved_seller BEFORE INSERT ON public.marketplace_order_items
  FOR EACH ROW EXECUTE FUNCTION public.checkout_block_unapproved_seller();

-- File-type allowlist on uploads
CREATE POLICY supplier_docs_type_guard ON storage.objects AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (bucket_id <> 'supplier-docs' OR lower(storage.extension(name)) IN ('jpg','jpeg','png','webp','pdf'));
CREATE POLICY product_images_type_guard ON storage.objects AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (bucket_id <> 'product-images' OR lower(storage.extension(name)) IN ('jpg','jpeg','png','webp','avif','gif'));

REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_my_supplier(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.supplier_matched_request(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.buyer_dealt_with_supplier(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_my_supplier(uuid), public.supplier_matched_request(uuid), public.buyer_dealt_with_supplier(uuid) TO authenticated;