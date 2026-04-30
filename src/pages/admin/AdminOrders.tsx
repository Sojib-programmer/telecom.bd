import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardShell } from "@/components/DashboardShell";
import { ADMIN_NAV } from "./AdminHome";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { formatBDT, timeAgo } from "@/lib/format";

export default function AdminOrders() {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => {
    supabase.from("orders")
      .select("*, suppliers(business_name), requests(part_description,device_model_text)")
      .order("created_at", { ascending: false })
      .then(({ data }) => setItems(data ?? []));
  }, []);

  return (
    <DashboardShell navItems={ADMIN_NAV} title="Orders board">
      <div className="space-y-2">
        {items.map((o) => (
          <Link key={o.id} to={`/buyer/orders/${o.id}`}>
            <Card className="surface-card transition-all hover:border-primary/40">
              <CardContent className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-xs text-muted-foreground">{o.order_number}</div>
                  <div className="font-medium">{o.requests?.device_model_text} · <span className="text-muted-foreground">{o.requests?.part_description}</span></div>
                  <div className="text-xs text-muted-foreground">Supplier: {o.suppliers?.business_name} · {timeAgo(o.created_at)}</div>
                </div>
                <div className="text-right">
                  <div className="font-display text-lg font-bold">{formatBDT(o.buyer_price)}</div>
                  <div className="text-[10px] text-muted-foreground">Margin {formatBDT(o.margin_amount)}</div>
                </div>
                <StatusBadge kind="order" value={o.status} />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </DashboardShell>
  );
}
