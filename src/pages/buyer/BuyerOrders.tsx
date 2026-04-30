import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { BUYER_NAV } from "./BuyerHome";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { formatBDT, timeAgo } from "@/lib/format";
import { ListChecks } from "lucide-react";

export default function BuyerOrders() {
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    supabase.from("orders")
      .select("id,order_number,status,buyer_price,created_at,suppliers!inner(business_name)")
      .eq("buyer_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => setItems(data ?? []));
  }, [user]);

  return (
    <DashboardShell navItems={BUYER_NAV} title="My orders">
      {items.length === 0 ? (
        <Card className="surface-card">
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <ListChecks className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No orders yet. Accept a quote to create your first order.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {items.map((o) => (
            <Link key={o.id} to={`/buyer/orders/${o.id}`}>
              <Card className="surface-card transition-all hover:border-primary/40">
                <CardContent className="flex items-center justify-between gap-3 p-4">
                  <div>
                    <div className="font-mono text-xs text-muted-foreground">{o.order_number}</div>
                    <div className="font-medium">{o.suppliers.business_name}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{timeAgo(o.created_at)}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-lg font-bold">{formatBDT(o.buyer_price)}</div>
                    <StatusBadge kind="order" value={o.status} />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
