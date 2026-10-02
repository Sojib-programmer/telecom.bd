CREATE OR REPLACE FUNCTION public.prevent_supplier_privilege_escalation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a record; docs_changed boolean;
BEGIN
  IF public.has_role(auth.uid(), 'admin') THEN RETURN NEW; END IF;

  docs_changed := NEW.nid_url IS DISTINCT FROM OLD.nid_url
               OR NEW.trade_license_url IS DISTINCT FROM OLD.trade_license_url;
  IF docs_changed THEN
    -- documents must live in the seller's own private folder
    IF (NEW.nid_url IS NOT NULL AND split_part(NEW.nid_url, '/', 1) <> auth.uid()::text)
       OR (NEW.trade_license_url IS NOT NULL AND split_part(NEW.trade_license_url, '/', 1) <> auth.uid()::text) THEN
      RAISE EXCEPTION 'Invalid document path';
    END IF;
    -- replacing documents revokes the badge until an admin re-checks (downgrade only)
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
END; $$;
REVOKE EXECUTE ON FUNCTION public.prevent_supplier_privilege_escalation() FROM PUBLIC, anon, authenticated;