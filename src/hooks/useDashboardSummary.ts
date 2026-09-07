import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export type SummaryScope = "buyer" | "seller" | "admin";

const RPC: Record<SummaryScope, string> = {
  buyer: "buyer_dashboard",
  seller: "seller_dashboard",
  admin: "admin_dashboard",
};

export function useDashboardSummary(scope: SummaryScope) {
  const { user } = useAuth();
  const [data, setData] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setData({});
      setLoading(false);
      return;
    }
    setError(null);
    const { data: res, error: err } = await supabase.rpc(RPC[scope] as any);
    if (err) {
      setError(err.message);
      console.error(`${RPC[scope]} failed`, err);
    } else {
      setData((res as any) ?? {});
    }
    setLoading(false);
  }, [user, scope]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const num = (key: string) => Number(data?.[key] ?? 0);

  return { data, num, loading, error, refresh };
}
