import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardShell } from "@/components/DashboardShell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/StatusBadge";
import { formatBDT, timeAgo } from "@/lib/format";
import { toast } from "sonner";
import {
  LayoutDashboard, Users, ListChecks, Percent, BarChart3, ShieldCheck, CheckCircle2, XCircle, Loader2, Package,
} from "lucide-react";

const NAV = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/suppliers", label: "Suppliers", icon: Users },
  { to: "/admin/products", label: "Product moderation", icon: Package },
  { to: "/admin/orders", label: "Orders", icon: ListChecks },
  { to: "/admin/commission", label: "Commission", icon: Percent },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
];

export { NAV as ADMIN_NAV };

export default function AdminHome() {
  const [stats, setStats] = useState({ pendingSuppliers: 0, openRequests: 0, activeOrders: 0, totalGmv: 0 });
  const [pendingList, setPendingList] = useState<any[]>([]);

  const load = async () => {
    const [sup, req, ord] = await Promise.all([
      supabase.rpc("admin_list_suppliers" as any),
      supabase.from("requests").select("id", { count: "exact", head: true }).in("status", ["open", "quoted"]),
      supabase.from("orders").select("buyer_price,status"),
    ]);
    const pending = ((sup.data as any[]) ?? []).filter((s: any) => s.approval_status === "pending");
    setPendingList(pending);
    const active = ord.data?.filter((o: any) => !["delivered","cancelled"].includes(o.status)).length ?? 0;
    const gmv = ord.data?.reduce((s: number, o: any) => s + Number(o.buyer_price), 0) ?? 0;
    setStats({
      pendingSuppliers: pending.length,
      openRequests: req.count ?? 0,
      activeOrders: active,
      totalGmv: gmv,
    });
  };

  useEffect(() => { load(); }, []);

  const decide = async (supplierId: string, decision: "approved" | "rejected") => {
    const { data: sup } = await supabase.from("suppliers").select("user_id").eq("id", supplierId).maybeSingle();
    const { error } = await supabase.from("suppliers").update({
      approval_status: decision,
      is_verified: decision === "approved",
    }).eq("id", supplierId);
    if (error) { toast.error(error.message); return; }
    if (decision === "approved" && sup) {
      // Grant supplier role
      await supabase.from("user_roles").insert({ user_id: sup.user_id, role: "supplier" });
    }
    toast.success(`Supplier ${decision}`);
    load();
  };

  return (
    <DashboardShell navItems={NAV} title="Admin overview">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Users} label="Pending suppliers" value={stats.pendingSuppliers} />
        <Stat icon={ListChecks} label="Open requests" value={stats.openRequests} />
        <Stat icon={Loader2} label="Active orders" value={stats.activeOrders} />
        <Stat icon={Percent} label="Total GMV" value={formatBDT(stats.totalGmv)} />
      </div>

      <h2 className="mt-8 font-display text-lg font-semibold">Pending supplier approvals</h2>
      <div className="mt-3 space-y-2">
        {pendingList.length === 0 ? (
          <Card className="surface-card"><CardContent className="py-8 text-center text-sm text-muted-foreground">No pending approvals.</CardContent></Card>
        ) : pendingList.map((s) => (
          <Card key={s.id} className="surface-card">
            <CardContent className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="font-medium">{s.business_name}</div>
                <div className="text-xs text-muted-foreground">
                  {s.district} · {s.contact_phone} · {(s.categories_supplied as string[]).join(", ")} · Applied {timeAgo(s.created_at)}
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={() => decide(s.id, "rejected")}>
                <XCircle className="mr-1 h-4 w-4" /> Reject
              </Button>
              <Button size="sm" onClick={() => decide(s.id, "approved")} className="bg-gradient-primary">
                <CheckCircle2 className="mr-1 h-4 w-4" /> Approve & Verify
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </DashboardShell>
  );
}

function Stat({ icon: Icon, label, value }: any) {
  return (
    <Card className="surface-card">
      <CardContent className="flex items-center gap-3 p-5">
        <div className="grid h-10 w-10 place-items-center rounded-md bg-primary/10 text-primary"><Icon className="h-5 w-5" /></div>
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
          <div className="font-display text-xl font-bold">{value}</div>
        </div>
      </CardContent>
    </Card>
  );
}
