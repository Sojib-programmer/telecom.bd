import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import { formatBDT, timeAgo } from "@/lib/format";
import {
  LayoutDashboard, FilePlus2, ListChecks, ClipboardList, Star, Plus, Zap, Inbox, ArrowRight,
} from "lucide-react";

const NAV = [
  { to: "/buyer", label: "Overview", icon: LayoutDashboard },
  { to: "/request/new", label: "New request", icon: FilePlus2 },
  { to: "/buyer/requests", label: "My requests", icon: ClipboardList },
  { to: "/buyer/orders", label: "My orders", icon: ListChecks },
];

export default function BuyerHome() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ openReq: 0, activeOrd: 0, delivered: 0 });
  const [recent, setRecent] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [reqs, ords] = await Promise.all([
        supabase.from("requests").select("id,part_description,device_model_text,status,urgency,created_at").eq("buyer_id", user.id).order("created_at", { ascending: false }).limit(5),
        supabase.from("orders").select("id,order_number,status,buyer_price,created_at").eq("buyer_id", user.id),
      ]);
      const open = reqs.data?.filter((r) => r.status === "open" || r.status === "quoted").length ?? 0;
      const active = ords.data?.filter((o) => !["delivered", "cancelled"].includes(o.status)).length ?? 0;
      const delivered = ords.data?.filter((o) => o.status === "delivered").length ?? 0;
      setStats({ openReq: open, activeOrd: active, delivered });
      setRecent(reqs.data ?? []);
    };
    load();
  }, [user]);

  return (
    <DashboardShell navItems={NAV} title="Buyer dashboard">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Inbox} label="Open requests" value={stats.openReq} />
        <StatCard icon={Zap} label="Active orders" value={stats.activeOrd} />
        <StatCard icon={Star} label="Delivered" value={stats.delivered} />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">Recent requests</h2>
        <Button asChild size="sm" className="bg-gradient-primary shadow-glow">
          <Link to="/request/new"><Plus className="mr-1 h-4 w-4" /> New request</Link>
        </Button>
      </div>

      <div className="mt-3 space-y-2">
        {recent.length === 0 ? (
          <Card className="surface-card">
            <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
              <div className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
                <Inbox className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-medium">No requests yet</h3>
                <p className="mt-1 text-sm text-muted-foreground">Submit your first part request to get matched with verified suppliers.</p>
              </div>
              <Button asChild className="mt-2 bg-gradient-primary shadow-glow">
                <Link to="/request/new">Request a part</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          recent.map((r) => (
            <Link key={r.id} to={`/buyer/requests/${r.id}`} className="block">
              <Card className="surface-card group transition-all hover:border-primary/40 hover:shadow-glow">
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium">{r.device_model_text}</span>
                      <span className="text-muted-foreground">·</span>
                      <span className="truncate text-sm text-muted-foreground">{r.part_description}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                      <StatusBadge kind="request" value={r.status} />
                      <span>Urgency: {r.urgency}</span>
                      <span>· {timeAgo(r.created_at)}</span>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                </CardContent>
              </Card>
            </Link>
          ))
        )}
      </div>
    </DashboardShell>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: any; label: string; value: number | string }) {
  return (
    <Card className="surface-card">
      <CardContent className="flex items-center gap-3 p-5">
        <div className="grid h-10 w-10 place-items-center rounded-md bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
          <div className="font-display text-2xl font-bold">{value}</div>
        </div>
      </CardContent>
    </Card>
  );
}

export { NAV as BUYER_NAV };
