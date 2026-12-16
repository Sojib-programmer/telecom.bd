import { useCallback, useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/StatusBadge";
import { formatBDT, timeAgo } from "@/lib/format";
import { toast } from "sonner";
import {
  LayoutDashboard, ListChecks, Settings, ShieldCheck, Star, Loader2, Package, Copy,
  ExternalLink, CheckCircle2, Circle, Plus, Truck, PackageCheck,
} from "lucide-react";

const NAV = [
  { to: "/supplier", label: "Overview", icon: LayoutDashboard },
  { to: "/seller/products", label: "Products", icon: Package },
  { to: "/seller/orders", label: "Orders", icon: ListChecks },
  { to: "/supplier/orders", label: "Request orders", icon: ListChecks },
  { to: "/supplier/profile", label: "Shop settings", icon: Settings },
];

const LOW_STOCK = 3;

export default function SupplierHome() {
  const { user } = useAuth();
  const [supplier, setSupplier] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Record<string, any>>({});
  const [stock, setStock] = useState<any[]>([]);
  const [review, setReview] = useState<any[]>([]);
  const [pending, setPending] = useState<any[]>([]);
  const [qtyDraft, setQtyDraft] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase.rpc("my_supplier_profile" as any).maybeSingle()
      .then(({ data }) => { setSupplier(data); setLoading(false); });
  }, [user]);

  const load = useCallback(async () => {
    if (!supplier) return;
    const [d, s, r, o] = await Promise.all([
      supabase.rpc("seller_dashboard" as any),
      supabase.from("products").select("id,title,stock_qty,status").eq("seller_id", supplier.id)
        .eq("status", "active").lte("stock_qty", LOW_STOCK).order("stock_qty").limit(20),
      supabase.from("products").select("id,title,status,rejection_reason,updated_at").eq("seller_id", supplier.id)
        .in("status", ["pending_review", "rejected"]).order("updated_at", { ascending: false }).limit(10),
      supabase.from("marketplace_order_items").select("id,title_snapshot,qty,line_total_bdt,fulfilment_status,created_at")
        .eq("seller_id", supplier.id).in("fulfilment_status", ["pending", "packed"])
        .order("created_at", { ascending: false }).limit(15),
    ]);
    setStats((d.data as any) ?? {});
    setStock(s.data ?? []);
    setReview(r.data ?? []);
    setPending(o.data ?? []);
  }, [supplier]);

  useEffect(() => { load(); }, [load]);

  const saveQty = async (id: string) => {
    const n = parseInt(qtyDraft[id] ?? "", 10);
    if (Number.isNaN(n) || n < 0) return toast.error("Enter a valid quantity");
    setBusy(id);
    const { error } = await supabase.from("products").update({ stock_qty: n }).eq("id", id);
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("Stock updated");
    setQtyDraft((q) => { const c = { ...q }; delete c[id]; return c; });
    load();
  };

  const pack = async (id: string) => {
    setBusy(id);
    const { error } = await supabase.rpc("mark_item_packed" as any, { _item_id: id });
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("Marked packed"); load();
  };

  const ship = async (id: string) => {
    const courier = window.prompt("Courier (e.g. Pathao, Steadfast, RedX)");
    if (!courier) return;
    const tracking = (window.prompt("Tracking code") ?? "").trim();
    if (tracking.length < 4) return toast.error("Tracking code required");
    setBusy(id);
    const { error } = await supabase.rpc("mark_item_shipped" as any, { _item_id: id, _courier: courier, _tracking: tracking });
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("Marked shipped"); load();
  };

  if (loading) return <DashboardShell navItems={NAV} title="Seller"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></DashboardShell>;
  if (!supplier) return <Navigate to="/supplier/onboarding" replace />;

  const shopUrl = supplier.slug ? `${window.location.origin}/shop/seller/${supplier.slug}` : null;
  const outOfStock = stock.filter((p) => p.stock_qty <= 0).length;
  const lowStock = stock.length - outOfStock;
  const toPack = pending.filter((p) => p.fulfilment_status === "pending").length;
  const toShip = pending.filter((p) => p.fulfilment_status === "packed").length;

  const checklist = [
    { ok: supplier.approval_status === "approved", label: "Shop live" },
    { ok: !!supplier.is_verified, label: "Identity verified" },
    { ok: !!supplier.nid_url, label: "NID uploaded" },
    { ok: !!supplier.logo_url, label: "Shop logo added" },
    { ok: !!supplier.description, label: "Shop description written" },
    { ok: !!supplier.payout_method, label: "Payout details added" },
  ];

  const cards = [
    { label: "To pack", value: stats.to_pack ?? toPack, icon: PackageCheck },
    { label: "To ship", value: stats.to_ship ?? toShip, icon: Truck },
    { label: "Out of stock", value: stats.out_of_stock ?? outOfStock, icon: Package },
    { label: "Low stock", value: stats.low_stock ?? lowStock, icon: Package },
    { label: "Sales this month", value: formatBDT(Number(stats.month_sales ?? 0)) },
    { label: "Commission owed", value: formatBDT(Number(stats.commission_owed ?? 0)) },
  ];

  return (
    <DashboardShell navItems={NAV} title={supplier.business_name}>
      <Card className="surface-card mb-5">
        <CardContent className="flex flex-wrap items-center gap-3 p-5">
          <StatusBadge kind="approval" value={supplier.approval_status} />
          {supplier.is_verified && <Badge className="border-primary/30 bg-primary/10 text-primary-glow"><ShieldCheck className="mr-1 h-3 w-3" /> Verified</Badge>}
          <Badge variant="secondary"><Star className="mr-1 h-3 w-3 fill-warning text-warning" /> {Number(supplier.reliability_score).toFixed(1)}</Badge>
          <div className="ml-auto flex flex-wrap gap-2">
            {shopUrl && (
              <>
                <Button asChild size="sm" variant="outline"><Link to={`/shop/seller/${supplier.slug}`}><ExternalLink className="mr-1 h-3.5 w-3.5" /> View shop</Link></Button>
                <Button size="sm" variant="outline" onClick={() => { navigator.clipboard.writeText(shopUrl); toast.success("Shop link copied"); }}><Copy className="mr-1 h-3.5 w-3.5" /> Copy link</Button>
              </>
            )}
            <Button asChild size="sm"><Link to="/seller/products/new"><Plus className="mr-1 h-3.5 w-3.5" /> Add listing</Link></Button>
          </div>
        </CardContent>
      </Card>

      {["pending", "suspended", "rejected"].includes(supplier.approval_status) && (
        <Card className="surface-card mb-5 border-warning/30">
          <CardContent className="p-5 text-sm">
            <strong>
              {supplier.approval_status === "pending" ? "Shop review required." : supplier.approval_status === "suspended" ? "Shop suspended." : "Shop application rejected."}
            </strong>{" "}
            {supplier.rejection_reason || "Contact support for review."}
          </CardContent>
        </Card>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {cards.map((c) => (
          <Card key={c.label} className="surface-card">
            <CardContent className="p-4">
              <div className="text-xs text-muted-foreground">{c.label}</div>
              <div className="mt-1 font-display text-xl font-semibold">{c.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="surface-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Pending orders</CardTitle>
            <Button asChild size="sm" variant="ghost"><Link to="/seller/orders">All orders</Link></Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {pending.length === 0 ? <p className="text-sm text-muted-foreground">Nothing waiting. </p> : pending.map((i) => (
              <div key={i.id} className="flex items-center gap-3 rounded-md border border-border p-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{i.title_snapshot}</div>
                  <div className="text-xs text-muted-foreground">×{i.qty} · {formatBDT(Number(i.line_total_bdt))} · {timeAgo(i.created_at)}</div>
                </div>
                {i.fulfilment_status === "pending"
                  ? <Button size="sm" disabled={busy === i.id} onClick={() => pack(i.id)}>Pack</Button>
                  : <Button size="sm" disabled={busy === i.id} onClick={() => ship(i.id)}>Ship</Button>}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="surface-card">
          <CardHeader><CardTitle className="text-base">Needs attention: stock</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {stock.length === 0 ? <p className="text-sm text-muted-foreground">All live listings are well stocked.</p> : stock.map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-md border border-border p-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{p.title}</div>
                  <div className={`text-xs ${p.stock_qty <= 0 ? "text-destructive" : "text-warning"}`}>{p.stock_qty <= 0 ? "Out of stock" : `${p.stock_qty} left`}</div>
                </div>
                <Input type="number" min={0} className="h-8 w-20" aria-label={`Stock for ${p.title}`}
                  value={qtyDraft[p.id] ?? String(p.stock_qty)}
                  onChange={(e) => setQtyDraft((q) => ({ ...q, [p.id]: e.target.value }))} />
                <Button size="sm" variant="outline" disabled={busy === p.id || qtyDraft[p.id] === undefined} onClick={() => saveQty(p.id)}>Save</Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="surface-card">
          <CardHeader><CardTitle className="text-base">Listings in review</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {review.length === 0 ? <p className="text-sm text-muted-foreground">No listings waiting or rejected.</p> : review.map((p) => (
              <Link key={p.id} to={`/seller/products/${p.id}/edit`} className="block rounded-md border border-border p-3 hover:border-primary/40">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium">{p.title}</span>
                  <Badge variant={p.status === "rejected" ? "destructive" : "secondary"}>{p.status === "rejected" ? "Rejected" : "In review"}</Badge>
                </div>
                {p.rejection_reason && <div className="mt-1 text-xs text-destructive">{p.rejection_reason}</div>}
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card className="surface-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Shop checklist</CardTitle>
            <Button asChild size="sm" variant="ghost"><Link to="/supplier/profile">Edit shop</Link></Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {checklist.map((c) => (
              <div key={c.label} className="flex items-center gap-2 text-sm">
                {c.ok ? <CheckCircle2 className="h-4 w-4 text-primary-glow" /> : <Circle className="h-4 w-4 text-muted-foreground" />}
                <span className={c.ok ? "" : "text-muted-foreground"}>{c.label}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}

export { NAV as SUPPLIER_NAV };
