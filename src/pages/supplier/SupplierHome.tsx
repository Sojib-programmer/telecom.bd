import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, hasRole } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/StatusBadge";
import { formatBDT, timeAgo } from "@/lib/format";
import { LayoutDashboard, Inbox, ListChecks, Settings, ShieldCheck, Star, Loader2, ArrowRight, Package } from "lucide-react";
import { Navigate } from "react-router-dom";

const NAV = [
  { to: "/supplier", label: "Overview", icon: LayoutDashboard },
  { to: "/seller/products", label: "Products", icon: Package },
  { to: "/seller/orders", label: "Marketplace orders", icon: ListChecks },
  { to: "/supplier/requests", label: "Open requests", icon: Inbox },
  { to: "/supplier/orders", label: "Quote orders", icon: Inbox },
  { to: "/supplier/profile", label: "Business profile", icon: Settings },
];

export default function SupplierHome() {
  const { user, roles } = useAuth();
  const [supplier, setSupplier] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase.from("suppliers").select("*").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => { setSupplier(data); setLoading(false); });
  }, [user]);

  useEffect(() => {
    if (!supplier) return;
    supabase.from("request_matches")
      .select("id, requests!inner(id,part_description,device_model_text,urgency,status,created_at)")
      .eq("supplier_id", supplier.id)
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data }) => setMatches(data ?? []));
  }, [supplier]);

  if (loading) return <DashboardShell navItems={NAV} title="Supplier"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></DashboardShell>;
  if (!supplier) return <Navigate to="/supplier/onboarding" replace />;

  return (
    <DashboardShell navItems={NAV} title={supplier.business_name}>
      <Card className="surface-card mb-5">
        <CardContent className="flex flex-wrap items-center gap-3 p-5">
          <StatusBadge kind="approval" value={supplier.approval_status} />
          {supplier.is_verified && <Badge className="border-primary/30 bg-primary/10 text-primary"><ShieldCheck className="mr-1 h-3 w-3" /> Verified</Badge>}
          <Badge variant="secondary"><Star className="mr-1 h-3 w-3 fill-warning text-warning" /> Reliability {Number(supplier.reliability_score).toFixed(1)}</Badge>
          <span className="text-sm text-muted-foreground">{supplier.total_orders} total orders · {supplier.completed_orders} completed</span>
        </CardContent>
      </Card>

      {supplier.approval_status === "pending" && (
        <Card className="surface-card mb-5 border-warning/30">
          <CardContent className="p-5 text-sm">
            <strong>Pending approval.</strong> An admin will review your business documents shortly. You'll be notified when you can start receiving requests.
          </CardContent>
        </Card>
      )}

      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">Recent matched requests</h2>
        <Button asChild size="sm" variant="outline"><Link to="/supplier/requests">View all <ArrowRight className="ml-1 h-3.5 w-3.5" /></Link></Button>
      </div>
      <div className="mt-3 space-y-2">
        {matches.length === 0 ? (
          <Card className="surface-card"><CardContent className="py-10 text-center text-sm text-muted-foreground">No matched requests yet.</CardContent></Card>
        ) : matches.map((m) => (
          <Link key={m.id} to={`/supplier/requests/${m.requests.id}`}>
            <Card className="surface-card transition-all hover:border-primary/40">
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="font-medium">{m.requests.device_model_text} · <span className="text-muted-foreground">{m.requests.part_description}</span></div>
                  <div className="text-xs text-muted-foreground">Urgency: {m.requests.urgency} · {timeAgo(m.requests.created_at)}</div>
                </div>
                <StatusBadge kind="request" value={m.requests.status} />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </DashboardShell>
  );
}

export { NAV as SUPPLIER_NAV };
