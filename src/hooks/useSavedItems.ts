import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

/** Ids of the products the signed-in buyer has saved, plus a toggle. */
export function useSavedItems() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [ids, setIds] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setIds(new Set());
      return;
    }
    const { data } = await supabase.from("saved_items" as any).select("product_id");
    setIds(new Set(((data as any[]) ?? []).map((r) => r.product_id as string)));
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const toggle = useCallback(
    async (productId: string) => {
      if (!user) {
        nav("/auth?redirect=" + encodeURIComponent(window.location.pathname));
        return;
      }
      setBusy(productId);
      const saved = ids.has(productId);
      if (saved) {
        const { error } = await supabase.from("saved_items" as any).delete().eq("product_id", productId);
        if (error) toast.error(error.message);
        else {
          setIds((prev) => {
            const next = new Set(prev);
            next.delete(productId);
            return next;
          });
          toast.success("Removed from saved");
        }
      } else {
        const { error } = await supabase
          .from("saved_items" as any)
          .insert({ buyer_id: user.id, product_id: productId } as any);
        if (error) toast.error(error.message);
        else {
          setIds((prev) => new Set(prev).add(productId));
          toast.success("Saved for later");
        }
      }
      setBusy(null);
    },
    [ids, user, nav],
  );

  return { ids, isSaved: (id: string) => ids.has(id), toggle, busy, refresh };
}
