import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { SUPPLIER_NAV } from "./SupplierHome";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import { formatBDT, timeAgo } from "@/lib/format";
import { toast } from "sonner";
import { ListChecks } from "lucide-react";
import { OrderStatus } from "@/lib/types";

export default function SupplierOrders() {
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);

  const load = async () => {
    if (!user) return;
    const { data: s } = await supabase.from("suppliers").select("id").eq("user_id", user.id).maybeSingle();
    if (!s) return;
    const { data } = await supabase.from("orders")
      .select("*, requests(part_description,device_model_text)")
      .eq("supplier_id", s.id)
      .order("created_at", { ascending: false });
    setItems(data ?? []);
  };

  useEffect(() => { load(); }, [user]);

  const advance = async (orderId: string, currentStatus: OrderStatus) => {
    const next: Record<OrderStatus, OrderStatus | null> = {
      accepted: null, // wait for buyer payment
      paid: "processing",
      processing: "dispatched",
      dispatched: "delivered",
      delivered: null,
      cancelled: null,
    };
    const to = next[currentStatus];
    if (!to) return;
    const update: any = { status: to };
    if (to === "delivered") update.delivered_at = new Date().toISOString();
    const { error } = await supabase.from("orders").update(update).eq("id", orderId);
    if (error) { toast.error(error.message); return; }
    await supabase.from("order_status_events").insert({
      order_id: orderId, from_status: currentStatus, to_status: to, changed_by: user!.id,
    });
    toast.success(`Marked ${to}`);
    load();
  };

  return (
    <DashboardShell navItems={SUPPLIER_NAV} title="Orders">
      {items.length === 0 ? (
        <Card className="surface-card"><CardContent className="flex flex-col items-center gap-2 py-12 text-center"><ListChecks className="h-8 w-8 text-muted-foreground" /><p className="text-sm text-muted-foreground">No orders yet.</p></CardContent></Card>
      ) : (
        <div className="space-y-2">
          {items.map((o) => (
            <Card key={o.id} className="surface-card">
              <CardContent className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-xs text-muted-foreground">{o.order_number}</div>
                  <div className="font-medium">{o.requests?.device_model_text} · <span className="text-muted-foreground">{o.requests?.part_description}</span></div>
                  <div className="mt-1 text-xs text-muted-foreground">{timeAgo(o.created_at)} · You earn {formatBDT(o.supplier_price)}</div>
                </div>
                <StatusBadge kind="order" value={o.status} />
                {(["paid","processing","dispatched"] as OrderStatus[]).includes(o.status) && (
                  <Button size="sm" onClick={() => advance(o.id, o.status)} className="bg-gradient-primary">
                    Mark {o.status === "paid" ? "processing" : o.status === "processing" ? "dispatched" : "delivered"}
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
