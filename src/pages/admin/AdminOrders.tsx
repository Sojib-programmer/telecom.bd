import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardShell } from "@/components/DashboardShell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatBDT, timeAgo } from "@/lib/format";
import { toast } from "sonner";
import { Loader2, Check, X, Truck, PackageCheck } from "lucide-react";

const TABS = [
  { key: "unpaid", label: "Awaiting payment" },
  { key: "open", label: "To fulfil" },
  { key: "done", label: "Delivered" },
  { key: "all", label: "All" },
];

const payTone: Record<string, string> = {
  paid: "border-success/40 bg-success/10 text-success",
  pending: "border-warning/40 bg-warning/10 text-warning",
  cod_pending: "border-warning/40 bg-warning/10 text-warning",
  refunded: "border-border bg-muted text-muted-foreground",
  failed: "border-destructive/40 bg-destructive/10 text-destructive",
};

export default function AdminOrders() {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("unpaid");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [shipItem, setShipItem] = useState<any>(null);
  const [courier, setCourier] = useState("");
  const [tracking, setTracking] = useState("");

  const load = async () => {
    const { data, error } = await supabase
      .from("marketplace_orders")
      .select("*, items:marketplace_order_items(*, seller:suppliers(business_name))")
      .order("placed_at", { ascending: false })
      .limit(200);
    if (error) toast.error(error.message);
    setRows((data as any[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  /** Transaction references used by more than one order — a sign of a reused or fake payment proof. */
  const duplicateRefs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of rows) {
      const ref = (o.payment_reference ?? "").trim().toLowerCase();
      if (ref) counts.set(ref, (counts.get(ref) ?? 0) + 1);
    }
    return new Set([...counts.entries()].filter(([, n]) => n > 1).map(([r]) => r));
  }, [rows]);

  const isDuplicate = (o: any) =>
    duplicateRefs.has((o.payment_reference ?? "").trim().toLowerCase());

  const setPayment = async (id: string, status: string) => {
    const order = rows.find((o) => o.id === id);
    if (status === "paid" && order && isDuplicate(order)) {
      const ok = window.confirm(
        `Transaction ID "${order.payment_reference}" is already used on another order. Confirm this payment anyway?`
      );
      if (!ok) return;
    }
    setBusy(id);
    const { error } = await supabase.rpc("admin_set_payment_status" as any, { _order_id: id, _status: status });
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("Payment updated");
    load();
  };


  const advance = async (item: any) => {
    const next = item.fulfilment_status === "pending" ? "packed" : item.fulfilment_status === "packed" ? "shipped" : "delivered";
    if (next === "shipped") {
      // Courier is entered by the admin — never invent a default.
      setCourier("");
      setTracking("");
      setShipItem(item);
      return;
    }
    setBusy(item.id);
    const res = next === "packed"
      ? await supabase.rpc("mark_item_packed" as any, { _item_id: item.id })
      : await supabase.rpc("mark_item_delivered" as any, { _item_id: item.id });
    setBusy(null);
    if (res?.error) return toast.error(res.error.message);
    toast.success(`Marked ${next}`);
    load();
  };

  const confirmShip = async () => {
    if (!shipItem) return;
    if (!courier.trim()) return toast.error("Enter the courier used for this shipment");
    if (tracking.trim().length < 4) return toast.error("Enter the tracking code for this shipment");
    setBusy(shipItem.id);
    const { error } = await supabase.rpc("mark_item_shipped" as any, {
      _item_id: shipItem.id,
      _courier: courier.trim().slice(0, 80),
      _tracking: tracking.trim().slice(0, 80),
    });
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("Marked shipped");
    setShipItem(null);
    load();
  };

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter((o) => {
      const items: any[] = o.items ?? [];
      const inTab =
        tab === "all" ||
        (tab === "unpaid" && ["pending", "cod_pending"].includes(o.payment_status)) ||
        (tab === "open" && items.some((i) => ["pending", "packed", "shipped"].includes(i.fulfilment_status))) ||
        (tab === "done" && items.length > 0 && items.every((i) => ["delivered", "cancelled", "returned"].includes(i.fulfilment_status)));
      if (!inTab) return false;
      if (!term) return true;
      return (
        (o.order_number ?? "").toLowerCase().includes(term) ||
        (o.buyer_phone ?? "").includes(term) ||
        items.some((i) => (i.title_snapshot ?? "").toLowerCase().includes(term))
      );
    });
  }, [rows, tab, q]);

  if (loading) {
    return <DashboardShell title="Orders"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></DashboardShell>;
  }

  return (
    <DashboardShell title="Orders" subtitle="Every marketplace order, payment and shipment">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Input placeholder="Search order no, phone or item…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        {TABS.map((t) => (
          <Button key={t.key} size="sm" variant={tab === t.key ? "default" : "outline"} className="h-8 px-3 text-xs" onClick={() => setTab(t.key)}>
            {t.label}
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card className="surface-card"><CardContent className="py-12 text-center text-sm text-muted-foreground">No orders here yet.</CardContent></Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((o) => {
            const addr = o.shipping_address ?? {};
            return (
              <Card key={o.id} className="surface-card">
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-xs text-muted-foreground">{o.order_number}</div>
                      <div className="text-sm font-medium">{addr.full_name ?? "—"} · {o.buyer_phone}</div>
                      <div className="text-xs text-muted-foreground">
                        {addr.district ?? "—"} · {addr.address ?? ""} · {timeAgo(o.placed_at)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-display text-lg font-bold">{formatBDT(o.total_bdt)}</div>
                      <div className="text-[10px] uppercase text-muted-foreground">
                        {o.payment_method === "cod" ? "Cash on delivery" : `${o.payment_channel ?? "wallet"} · ${o.payment_reference ?? "no ref"}`}
                      </div>
                    </div>
                    <Badge variant="outline" className={payTone[o.payment_status] ?? ""}>{o.payment_status}</Badge>
                    {isDuplicate(o) && (
                      <Badge variant="outline" className="border-destructive/40 bg-destructive/10 text-destructive">
                        Duplicate transaction ID
                      </Badge>
                    )}
                    {o.payment_status !== "paid" && (
                      <Button size="sm" disabled={busy === o.id} onClick={() => setPayment(o.id, "paid")}>
                        <Check className="mr-1 h-3.5 w-3.5" /> Confirm payment
                      </Button>
                    )}
                    {o.payment_status !== "failed" && (
                      <Button size="sm" variant="outline" disabled={busy === o.id} onClick={() => setPayment(o.id, "failed")}>
                        <X className="mr-1 h-3.5 w-3.5" /> Reject
                      </Button>
                    )}
                  </div>

                  <div className="space-y-1.5 border-t border-border pt-3">
                    {(o.items ?? []).map((it: any) => (
                      <div key={it.id} className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="min-w-0 flex-1 truncate">{it.title_snapshot} × {it.qty}</span>
                        <span className="text-xs text-muted-foreground">{it.seller?.business_name ?? "—"}</span>
                        <span className="text-xs text-muted-foreground">commission {formatBDT(it.commission_amount_bdt)}</span>
                        <Badge variant="outline" className="text-[10px] uppercase">{it.fulfilment_status}</Badge>
                        {["pending", "packed", "shipped"].includes(it.fulfilment_status) && (
                          <Button size="sm" variant="outline" className="h-7 px-2 text-xs" disabled={busy === it.id} onClick={() => advance(it)}>
                            {it.fulfilment_status === "shipped" ? <PackageCheck className="mr-1 h-3 w-3" /> : <Truck className="mr-1 h-3 w-3" />}
                            Mark {it.fulfilment_status === "pending" ? "packed" : it.fulfilment_status === "packed" ? "shipped" : "delivered"}
                          </Button>
                        )}
                      </div>
                    ))}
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
            <div>
              <Label htmlFor="admin-courier">Courier *</Label>
              <Input id="admin-courier" value={courier} maxLength={80} onChange={(e) => setCourier(e.target.value)} placeholder="Courier name" />
            </div>
            <div>
              <Label htmlFor="admin-tracking">Tracking code (optional)</Label>
              <Input id="admin-tracking" value={tracking} maxLength={80} onChange={(e) => setTracking(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShipItem(null)}>Cancel</Button>
            <Button onClick={confirmShip} disabled={busy === shipItem?.id || !courier.trim()}>Confirm shipped</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
