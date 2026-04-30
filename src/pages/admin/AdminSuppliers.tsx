import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardShell } from "@/components/DashboardShell";
import { ADMIN_NAV } from "./AdminHome";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ShieldCheck, Star, Pause, Play } from "lucide-react";

export default function AdminSuppliers() {
  const [items, setItems] = useState<any[]>([]);
  const load = () =>
    supabase.from("suppliers").select("*").order("created_at", { ascending: false }).then(({ data }) => setItems(data ?? []));
  useEffect(() => { load(); }, []);

  const setStatus = async (s: any, status: "pending" | "approved" | "rejected" | "suspended") => {
    const { error } = await supabase.from("suppliers").update({ approval_status: status }).eq("id", s.id);
    if (error) toast.error(error.message); else { toast.success("Updated"); load(); }
  };
  const toggleVerified = async (s: any) => {
    const { error } = await supabase.from("suppliers").update({ is_verified: !s.is_verified }).eq("id", s.id);
    if (error) toast.error(error.message); else { toast.success("Updated"); load(); }
  };

  return (
    <DashboardShell navItems={ADMIN_NAV} title="Suppliers">
      <div className="space-y-2">
        {items.map((s) => (
          <Card key={s.id} className="surface-card">
            <CardContent className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{s.business_name}</span>
                  {s.is_verified && <Badge className="border-primary/30 bg-primary/10 text-primary"><ShieldCheck className="mr-1 h-3 w-3" /> Verified</Badge>}
                  <span className="text-xs text-muted-foreground"><Star className="mr-0.5 inline h-3 w-3 fill-warning text-warning" /> {Number(s.reliability_score).toFixed(1)}</span>
                </div>
                <div className="text-xs text-muted-foreground">{s.district} · {s.contact_phone} · {s.completed_orders}/{s.total_orders} orders</div>
              </div>
              <StatusBadge kind="approval" value={s.approval_status} />
              <Button size="sm" variant="outline" onClick={() => toggleVerified(s)}>{s.is_verified ? "Unverify" : "Verify"}</Button>
              {s.approval_status === "approved" ? (
                <Button size="sm" variant="outline" onClick={() => setStatus(s, "suspended")}><Pause className="mr-1 h-3.5 w-3.5" /> Suspend</Button>
              ) : (
                <Button size="sm" onClick={() => setStatus(s, "approved")} className="bg-gradient-primary"><Play className="mr-1 h-3.5 w-3.5" /> Activate</Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </DashboardShell>
  );
}
