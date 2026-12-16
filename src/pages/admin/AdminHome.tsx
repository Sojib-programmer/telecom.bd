import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardShell } from "@/components/DashboardShell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatBDT, timeAgo } from "@/lib/format";
import { toast } from "sonner";
import {
  LayoutDashboard, Users, ListChecks, Percent, BarChart3, CheckCircle2, XCircle, Package, ShoppingBag, Tags, AlertTriangle,
} from "lucide-react";

const NAV = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/moderation", label: "Moderation", icon: CheckCircle2 },
  { to: "/admin/suppliers", label: "Sellers", icon: Users },
  { to: "/admin/products", label: "Listings", icon: Package },
  { to: "/admin/categories", label: "Categories", icon: Tags },
  { to: "/admin/orders", label: "Orders", icon: ListChecks },
  { to: "/admin/commission", label: "Commission", icon: Percent },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
];

export { NAV as ADMIN_NAV };

export default function AdminHome() {
  const [stats, setStats] = useState<Record<string, number>>({});
  const [pendingList, setPendingList] = useState<any[]>([]);

  const load = async () => {
    const [dash, sup] = await Promise.all([
      supabase.rpc("admin_dashboard" as any),
      supabase.rpc("admin_list_suppliers" as any),
    ]);
    setStats((dash.data as Record<string, number>) ?? {});
    setPendingList(((sup.data as any[]) ?? []).filter((s: any) => s.approval_status === "pending"));
  };

  useEffect(() => { load(); }, []);

  const decide = async (supplierId: string, decision: "approved" | "rejected") => {
    const { data: sup } = await supabase.from("suppliers").select("user_id").eq("id", supplierId).maybeSingle();
    const { error } = await supabase.from("suppliers").update({
      approval_status: decision,
      is_verified: decision === "approved",
    }).eq("id", supplierId);
    if (error) { toast.error(error.message); return; }
    if (decision === "approved") {
      if (!sup) { toast.error("Seller approved, but the owner account was not found, so the supplier role was not granted."); load(); return; }
      const { error: roleErr } = await supabase.rpc("admin_set_role" as any, { _user_id: sup.user_id, _role: "supplier", _grant: true });
      if (roleErr) { toast.error(`Seller approved, but granting the supplier role failed: ${roleErr.message}`); load(); return; }
    }
    toast.success(`Seller ${decision}`);
    load();
  };

  return (
    <DashboardShell
      title="Admin overview"
      subtitle="Everything happening on the marketplace today"
      actions={
        <div className="flex gap-2">
          <Button asChild size="sm" variant="outline"><Link to="/admin/products">Manage listings</Link></Button>
          <Button asChild size="sm"><Link to="/admin/orders">Orders</Link></Button>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Users} label="Sellers waiting" value={stats.pending_suppliers ?? 0} />
        <Stat icon={Package} label="Listings to review" value={stats.pending_products ?? 0} />
        <Stat icon={AlertTriangle} label="Orders stuck 48h+" value={stats.stuck_orders ?? 0} />
        <Stat icon={ShoppingBag} label="Sales this month" value={formatBDT(stats.month_gmv ?? 0)} />
        <Stat icon={Percent} label="Commission this month" value={formatBDT(stats.month_commission ?? 0)} />
        <Stat icon={Users} label="Active sellers" value={stats.sellers_active ?? 0} />
        <Stat icon={ListChecks} label="Open part requests" value={stats.open_requests ?? 0} />
      </div>

      <h2 className="mt-8 font-display text-lg font-semibold">Sellers waiting for approval</h2>
      <div className="mt-3 space-y-2">
        {pendingList.length === 0 ? (
          <Card className="surface-card"><CardContent className="py-8 text-center text-sm text-muted-foreground">No pending approvals.</CardContent></Card>
        ) : pendingList.map((s) => (
          <Card key={s.id} className="surface-card">
            <CardContent className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="font-medium">{s.business_name}</div>
                <div className="text-xs text-muted-foreground">
                  {s.district} · {s.contact_phone} · {((s.categories_supplied as string[]) ?? []).join(", ")} · Applied {timeAgo(s.created_at)}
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
        <div className="grid h-10 w-10 place-items-center rounded-md bg-primary/10 text-primary-glow"><Icon className="h-5 w-5" /></div>
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
          <div className="font-display text-xl font-bold">{value}</div>
        </div>
      </CardContent>
    </Card>
  );
}
