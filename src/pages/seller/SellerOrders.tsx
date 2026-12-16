import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { SUPPLIER_NAV } from "../supplier/SupplierHome";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { formatBDT, timeAgo } from "@/lib/format";
import { toast } from "sonner";
import { Loader2, Package, Truck, CheckCircle2, Boxes, Wallet, Percent, MessageCircle } from "lucide-react";
import { waLink } from "@/config/site";


const TABS = [
  { key: "pending", label: "New" },
  { key: "packed", label: "Packed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
  { key: "all", label: "All" },
];

const PAY_LABEL: Record<string, string> = {
  pending: "Payment pending",
  paid: "Paid",
  cod_pending: "COD — collect on delivery",
  refunded: "Refunded",
  failed: "Payment failed",
};

export default function SellerOrders() {
  const { user } = useAuth();
  const [seller, setSeller] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [tab, setTab] = useState("pending");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [shipItem, setShipItem] = useState<any>(null);
  const [courier, setCourier] = useState("");
  const [tracking, setTracking] = useState("");

  const load = async (sellerId: string) => {
    const { data } = await supabase
      .from("marketplace_order_items")
      .select(
        "id,title_snapshot,qty,unit_price_bdt,line_total_bdt,commission_amount_bdt,seller_payout_bdt,fulfilment_status,courier,tracking_code,created_at,shipped_at,delivered_at,marketplace_orders!inner(id,order_number,payment_method,payment_status,buyer_phone,shipping_address,placed_at)",
      )
      .eq("seller_id", sellerId)
      .order("created_at", { ascending: false });
    setItems(data ?? []);
  };

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: s } = await supabase.from("suppliers").select("id,business_name").eq("user_id", user.id).maybeSingle();
      setSeller(s);
      if (s) await load(s.id);
      setLoading(false);
    })();
  }, [user]);

  const act = async (fn: "mark_item_packed" | "mark_item_delivered", itemId: string) => {
    setBusy(itemId);
    const { error } = await supabase.rpc(fn, { _item_id: itemId });
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success(fn === "mark_item_packed" ? "Marked packed" : "Marked delivered");
    if (seller) load(seller.id);
  };

  const confirmShip = async () => {
    if (!shipItem) return;
    if (courier.trim().length < 2) return toast.error("Courier name required");
    if (tracking.trim().length < 4) return toast.error("Tracking code required");
    setBusy(shipItem.id);
    const { error } = await supabase.rpc("mark_item_shipped", {
      _item_id: shipItem.id,
      _courier: courier.trim().slice(0, 80),
      _tracking: tracking.trim().slice(0, 80),
    });
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("Marked shipped");
    setShipItem(null); setCourier(""); setTracking("");
    if (seller) load(seller.id);
  };

  const stats = useMemo(() => {
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
    let toPack = 0, toShip = 0, payout = 0, codCommission = 0;
    for (const i of items) {
      if (i.fulfilment_status === "pending") toPack++;
      if (i.fulfilment_status === "packed") toShip++;
      if (new Date(i.created_at).getTime() >= monthStart && i.fulfilment_status !== "cancelled") {
        payout += Number(i.seller_payout_bdt);
        if (i.marketplace_orders?.payment_method === "cod") codCommission += Number(i.commission_amount_bdt);
      }
    }
    return { toPack, toShip, payout, codCommission };
  }, [items]);

  const filtered = items.filter(
    (i) =>
      (tab === "all" || i.fulfilment_status === tab) &&
      `${i.title_snapshot} ${i.marketplace_orders?.order_number ?? ""}`.toLowerCase().includes(q.toLowerCase()),
  );

  if (loading) return <DashboardShell navItems={SUPPLIER_NAV} title="Marketplace orders"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></DashboardShell>;
  if (!seller)
    return (
      <DashboardShell navItems={SUPPLIER_NAV} title="Marketplace orders">
        <Card className="surface-card"><CardContent className="p-6 text-sm">Complete seller onboarding first.</CardContent></Card>
      </DashboardShell>
    );

  return (
    <DashboardShell navItems={SUPPLIER_NAV} title="Marketplace orders">
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Package, label: "To pack", value: String(stats.toPack) },
          { icon: Boxes, label: "To ship", value: String(stats.toShip) },
          { icon: Wallet, label: "Payout this month", value: formatBDT(stats.payout) },
          { icon: Percent, label: "COD commission owed", value: formatBDT(stats.codCommission) },
        ].map((s) => (
          <Card key={s.label} className="surface-card">
            <CardContent className="flex items-center gap-3 p-4">
              <s.icon className="h-5 w-5 text-primary-glow" />
              <div>
                <div className="text-xs text-muted-foreground">{s.label}</div>
                <div className="font-display text-lg font-bold">{s.value}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Input placeholder="Search order number or product…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <Button key={t.key} size="sm" variant={tab === t.key ? "default" : "outline"} className="h-7 px-2.5 text-xs" onClick={() => setTab(t.key)}>
            {t.label}
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card className="surface-card"><CardContent className="py-12 text-center text-sm text-muted-foreground">No orders in this view yet.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((i) => {
            const o = i.marketplace_orders;
            const addr = (o?.shipping_address ?? {}) as any;
            return (
              <Card key={i.id} className="surface-card">
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">{o?.order_number}</span>
                    <Badge variant={o?.payment_method === "cod" ? "secondary" : "default"}>
                      {o?.payment_method === "cod" ? "COD" : "Online"}
                    </Badge>
                    <Badge variant="outline">{PAY_LABEL[o?.payment_status] ?? o?.payment_status}</Badge>
                    <Badge variant="outline" className="capitalize">{i.fulfilment_status}</Badge>
                    <span className="ml-auto text-xs text-muted-foreground">{timeAgo(i.created_at)}</span>
                  </div>

                  <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <span className="font-medium">{i.title_snapshot}</span>
                    <span className="text-sm text-muted-foreground">× {i.qty} @ {formatBDT(i.unit_price_bdt)}</span>
                    <span className="text-sm">Line {formatBDT(i.line_total_bdt)}</span>
                    <span className="text-sm text-muted-foreground">Commission −{formatBDT(i.commission_amount_bdt)}</span>
                    <span className="font-display font-semibold text-primary-glow">Net {formatBDT(i.seller_payout_bdt)}</span>
                  </div>

                  <div className="text-xs text-muted-foreground">
                    Ship to: {addr.name ?? "—"}, {addr.line1 ?? ""} {addr.area ?? ""} {addr.district ?? ""} · {o?.buyer_phone}
                    {i.tracking_code && <> · {i.courier} #{i.tracking_code}</>}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {i.fulfilment_status === "pending" && (
                      <Button size="sm" variant="outline" disabled={busy === i.id} onClick={() => act("mark_item_packed", i.id)}>
                        <Package className="mr-1 h-3.5 w-3.5" /> Mark packed
                      </Button>
                    )}
                    {["pending", "packed"].includes(i.fulfilment_status) && (
                      <Button size="sm" disabled={busy === i.id} onClick={() => { setShipItem(i); setCourier(i.courier ?? ""); setTracking(i.tracking_code ?? ""); }}>
                        <Truck className="mr-1 h-3.5 w-3.5" /> Mark shipped
                      </Button>
                    )}
                    {i.fulfilment_status === "shipped" && (
                      <Button size="sm" disabled={busy === i.id} onClick={() => act("mark_item_delivered", i.id)}>
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Mark delivered
                      </Button>
                    )}
                    {o?.buyer_phone && (
                      <Button size="sm" variant="outline" asChild>
                        <a
                          href={waLink(
                            o.buyer_phone,
                            `Assalamu alaikum${addr.name ? " " + addr.name : ""}, this is about your Telecom.bd order ${o.order_number} — ${i.title_snapshot} × ${i.qty}.`,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle className="mr-1 h-3.5 w-3.5" /> WhatsApp buyer
                        </a>
                      </Button>
                    )}
                  </div>

                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(shipItem)} onOpenChange={(o) => !o && setShipItem(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Shipping details</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Courier *</Label><Input value={courier} maxLength={80} onChange={(e) => setCourier(e.target.value)} placeholder="Steadfast, Pathao, RedX…" /></div>
            <div><Label>Tracking code</Label><Input value={tracking} maxLength={80} onChange={(e) => setTracking(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShipItem(null)}>Cancel</Button>
            <Button onClick={confirmShip} disabled={busy === shipItem?.id}>Confirm shipped</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
