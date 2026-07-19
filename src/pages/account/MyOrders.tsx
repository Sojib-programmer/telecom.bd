import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatBDT, timeAgo } from "@/lib/format";
import { ListChecks } from "lucide-react";

export default function MyOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("marketplace_orders")
      .select("id,total_bdt,payment_method,payment_status,placed_at,items:marketplace_order_items(id,title_snapshot,qty,fulfilment_status)")
      .eq("buyer_id", user.id)
      .order("placed_at", { ascending: false })
      .then(({ data }) => {
        setOrders(data ?? []);
        setLoading(false);
      });
  }, [user]);

  return (
    <PublicLayout>
      <Seo title="My orders — Telecom.bd" description="Your marketplace orders" canonical="/account/orders" />
      <section className="container py-8">
        <h1 className="mb-6 font-display text-3xl font-bold">My orders</h1>

        {loading ? (
          <div className="h-24 animate-pulse rounded-lg bg-secondary/40" />
        ) : orders.length === 0 ? (
          <Card className="surface-card">
            <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
              <ListChecks className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No orders yet.</p>
              <Link to="/shop" className="text-sm text-primary underline">Browse the shop</Link>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {orders.map((o) => (
              <Link key={o.id} to={`/account/orders/${o.id}`}>
                <Card className="surface-card transition-all hover:border-primary/40">
                  <CardContent className="flex items-center justify-between gap-3 p-4">
                    <div>
                      <div className="font-mono text-xs text-muted-foreground">#{o.id.slice(0, 8)}</div>
                      <div className="text-sm">{o.items?.length ?? 0} item(s) · {timeAgo(o.placed_at)}</div>
                      <div className="mt-1 flex gap-1">
                        <Badge variant="secondary" className="uppercase text-[9px]">{o.payment_method}</Badge>
                        <Badge variant="outline" className="uppercase text-[9px]">{o.payment_status}</Badge>
                      </div>
                    </div>
                    <div className="font-display text-lg font-bold text-primary">{formatBDT(o.total_bdt)}</div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
