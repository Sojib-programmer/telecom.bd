import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** A listing is sample unless its seller is proven verified.
 * public_shops/public_seller_card only return verified sellers, so a
 * missing seller means sample — never assume live. */
export function isSampleSeller(sellerId: string | null | undefined, verifiedIds: ReadonlySet<string>): boolean {
  return !sellerId || !verifiedIds.has(sellerId);
}

export function useVerifiedSellerIds(): ReadonlySet<string> {
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    let cancelled = false;
    supabase.rpc("public_shops" as any).then(({ data }) => {
      if (cancelled) return;
      setIds(new Set(((data as any[]) ?? []).filter((s) => s.is_verified).map((s) => s.id)));
    });
    return () => { cancelled = true; };
  }, []);
  return ids;
}
