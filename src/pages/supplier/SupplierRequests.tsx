import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { SUPPLIER_NAV } from "./SupplierHome";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { timeAgo } from "@/lib/format";
import { Inbox } from "lucide-react";

export default function SupplierRequests() {
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data: supplier } = await supabase.from("suppliers").select("id").eq("user_id", user.id).maybeSingle();
      if (!supplier) return;
      const { data } = await supabase.from("request_matches")
        .select("requests!inner(id,part_description,device_model_text,urgency,status,district,created_at,preferred_quality)")
        .eq("supplier_id", supplier.id);
      setItems((data ?? []).map((m: any) => m.requests).sort((a: any, b: any) => +new Date(b.created_at) - +new Date(a.created_at)));
    };
    load();
  }, [user]);

  return (
    <DashboardShell navItems={SUPPLIER_NAV} title="Open requests">
      {items.length === 0 ? (
        <Card className="surface-card"><CardContent className="flex flex-col items-center gap-2 py-12 text-center"><Inbox className="h-8 w-8 text-muted-foreground" /><p className="text-sm text-muted-foreground">No matched requests yet.</p></CardContent></Card>
      ) : (
        <div className="space-y-2">
          {items.map((r) => (
            <Link key={r.id} to={`/supplier/requests/${r.id}`}>
              <Card className="surface-card transition-all hover:border-primary/40">
                <CardContent className="flex items-start justify-between gap-3 p-4">
                  <div>
                    <div className="font-medium">{r.device_model_text} · <span className="text-muted-foreground">{r.part_description}</span></div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      Urgency: {r.urgency} · Quality: {r.preferred_quality ?? "any"} {r.district ? `· ${r.district}` : ""} · {timeAgo(r.created_at)}
                    </div>
                  </div>
                  <StatusBadge kind="request" value={r.status} />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
