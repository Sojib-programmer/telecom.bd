import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatBDT, timeAgo } from "@/lib/format";
import { FEATURES } from "@/config/site";
import {
  LayoutDashboard, FilePlus2, ListChecks, ClipboardList, Star, Zap, Inbox, ArrowRight, ShoppingBag,
} from "lucide-react";

const NAV = [
  { to: "/buyer", label: "Overview", icon: LayoutDashboard },
  { to: "/shop", label: "Shop parts", icon: ShoppingBag },
  { to: "/account/orders", label: "My orders", icon: ListChecks },
  ...(FEATURES.requestForQuote
    ? [
        { to: "/request/new", label: "New request", icon: FilePlus2 },
        { to: "/buyer/requests", label: "My requests", icon: ClipboardList },
      ]
    : []),
];

export default function BuyerHome() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ active: 0, delivered: 0, spent: 0 });
  const [recent, setRecent] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await supabase
        .from("marketplace_orders")
        .select("id,order_number,total_bdt,payment_status,created_at")
        .eq("buyer_id", user.id)
        .order("created_at", { ascending: false });
      const rows = data ?? [];
      setStats({
        active: rows.filter((o) => o.payment_status !== "paid" && o.payment_status !== "refunded").length,
        delivered: rows.filter((o) => o.payment_status === "paid").length,
        spent: rows.reduce((s, o) => s + Number(o.total_bdt ?? 0), 0),
      });
      setRecent(rows.slice(0, 5));
    };
    load();
  }, [user]);

  return (
    <DashboardShell navItems={NAV} title="Buyer dashboard">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Zap} label="Active orders" value={stats.active} />
        <StatCard icon={Star} label="Completed" value={stats.delivered} />
        <StatCard icon={Inbox} label="Total spent" value={formatBDT(stats.spent)} />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">Recent orders</h2>
        <Button asChild size="sm" className="bg-gradient-primary shadow-glow">
          <Link to="/shop"><ShoppingBag className="mr-1 h-4 w-4" /> Shop parts</Link>
        </Button>
      </div>

      <div className="mt-3 space-y-2">
        {recent.length === 0 ? (
          <Card className="surface-card">
            <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
              <div className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary-glow">
                <Inbox className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-medium">No orders yet</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Browse screens, batteries and charging ports from verified sellers. Pay cash on delivery.
                </p>
              </div>
              <Button asChild className="mt-2 bg-gradient-primary shadow-glow">
                <Link to="/shop">Browse the shop</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          recent.map((o) => (
            <Link key={o.id} to={`/account/orders/${o.id}`} className="block">
              <Card className="surface-card group transition-all hover:border-primary/40 hover:shadow-glow">
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-mono text-sm font-medium">{o.order_number}</span>
                      <span className="text-muted-foreground">·</span>
                      <span className="text-sm">{formatBDT(Number(o.total_bdt))}</span>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {o.payment_status === "cod_pending" ? "Cash on delivery" : o.payment_status} · {timeAgo(o.created_at)}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary-glow-glow" />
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
        <div className="grid h-10 w-10 place-items-center rounded-md bg-primary/10 text-primary-glow">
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
