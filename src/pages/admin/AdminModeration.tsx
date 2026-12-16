import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardShell } from "@/components/DashboardShell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatBDT, timeAgo } from "@/lib/format";
import { toast } from "sonner";
import { CheckCircle2, XCircle, Flag, RotateCcw, FileText, Loader2, ShieldCheck } from "lucide-react";

const FLAG_REASONS = [
  "Counterfeit or IP violation",
  "Prohibited item",
  "Misleading specs or photos",
  "Suspicious pricing",
  "Duplicate listing",
  "Other policy breach",
];

type Tab = "shops" | "listings" | "orders";

export default function AdminModeration() {
  const [tab, setTab] = useState<Tab>("shops");
  const [shops, setShops] = useState<any[]>([]);
  const [listings, setListings] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [flagFor, setFlagFor] = useState<any>(null);
  const [flagReason, setFlagReason] = useState(FLAG_REASONS[0]);
  const [flagNote, setFlagNote] = useState("");
  const [shopFilter, setShopFilter] = useState<"pending" | "recent" | "suspended">("recent");
  const [listFilter, setListFilter] = useState<"active" | "flagged" | "pending_review">("active");

  const load = async () => {
    const [sup, prod, ord] = await Promise.all([
      supabase.rpc("admin_list_suppliers" as any),
      supabase
        .from("products")
        .select("id,title,slug,price_bdt,stock_qty,status,rejection_reason,images,created_at,suppliers(business_name,slug)")
        .in("status", ["active", "rejected", "pending_review"])
        .order("created_at", { ascending: false })
        .limit(300),
      supabase
        .from("marketplace_orders")
        .select("id,order_number,total_bdt,payment_method,payment_status,payment_channel,payment_reference,buyer_phone,placed_at,items:marketplace_order_items(id,title_snapshot,qty,fulfilment_status,seller:suppliers(business_name))")
        .order("placed_at", { ascending: false })
        .limit(200),
    ]);
    if (prod.error) toast.error(prod.error.message);
    if (ord.error) toast.error(ord.error.message);
    setShops((sup.data as any[]) ?? []);
    setListings((prod.data as any[]) ?? []);
    setOrders((ord.data as any[]) ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const pendingOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          ["pending", "cod_pending"].includes(o.payment_status) ||
          (o.items ?? []).some((i: any) => ["pending", "packed", "shipped"].includes(i.fulfilment_status)),
      ),
    [orders],
  );

  const weekAgo = Date.now() - 7 * 864e5;
  const visibleShops = shops.filter((s) =>
    shopFilter === "pending" ? s.approval_status === "pending"
    : shopFilter === "suspended" ? ["suspended", "rejected"].includes(s.approval_status)
    : new Date(s.created_at).getTime() > weekAgo,
  );
  const isFlagged = (p: any) => p.status === "rejected";
  const visibleListings = listings.filter((p) =>
    listFilter === "flagged" ? isFlagged(p) : p.status === listFilter,
  );

  const setShopStatus = async (s: any, status: "approved" | "rejected" | "suspended") => {
    setBusy(s.id);
    const { error } = await supabase.from("suppliers").update({ approval_status: status }).eq("id", s.id);
    let roleErr: any = null;
    if (!error && status === "approved") {
      ({ error: roleErr } = await supabase.rpc("admin_set_role" as any, { _user_id: s.user_id, _role: "supplier", _grant: true }));
    }
    setBusy(null);
    if (error) return toast.error(error.message);
    if (roleErr) { toast.error(`Shop approved, but granting the supplier role failed: ${roleErr.message}`); load(); return; }
    toast.success(`Shop ${status}`);
    load();
  };

  const toggleVerified = async (s: any) => {
    setBusy(s.id);
    const { error } = await supabase.from("suppliers").update({ is_verified: !s.is_verified }).eq("id", s.id);
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success(s.is_verified ? "Badge removed" : "Verified badge granted");
    load();
  };

  const openDoc = async (path: string) => {
    if (/^https?:/.test(path)) return window.open(path, "_blank", "noopener");
    const { data, error } = await supabase.storage.from("supplier-docs").createSignedUrl(path, 300);
    if (error || !data) return toast.error(error?.message ?? "Cannot open document");
    window.open(data.signedUrl, "_blank", "noopener");
  };

  const submitFlag = async () => {
    if (!flagFor) return;
    setBusy(flagFor.id);
    const reason = `Flagged: ${flagReason}${flagNote.trim() ? ` — ${flagNote.trim()}` : ""}`;
    const { error } = await supabase.from("products").update({ status: "rejected", rejection_reason: reason }).eq("id", flagFor.id);
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("Listing flagged and taken offline");
    setFlagFor(null); setFlagNote("");
    load();
  };

  const restore = async (p: any) => {
    setBusy(p.id);
    const { error } = await supabase.from("products").update({ status: "active", rejection_reason: null }).eq("id", p.id);
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("Listing restored");
    load();
  };

  const setPayment = async (o: any, status: "paid" | "failed") => {
    setBusy(o.id);
    const { error } = await supabase.rpc("admin_set_payment_status" as any, { _order_id: o.id, _status: status });
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success(status === "paid" ? "Payment confirmed" : "Payment marked failed");
    load();
  };

  const TABS: { key: Tab; label: string; count: number }[] = [
    { key: "shops", label: "Shop applications", count: shops.filter((s) => s.approval_status === "pending").length },
    { key: "listings", label: "Listings", count: listings.filter(isFlagged).length },
    { key: "orders", label: "Pending orders", count: pendingOrders.length },
  ];

  const Chip = ({ active, onClick, children }: any) => (
    <Button size="sm" variant={active ? "default" : "outline"} onClick={onClick}>{children}</Button>
  );

  return (
    <DashboardShell title="Moderation" subtitle="Approve shops, flag listings and clear pending orders">
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Button key={t.key} variant={tab === t.key ? "default" : "outline"} onClick={() => setTab(t.key)}>
            {t.label}
            <Badge variant="secondary" className="ml-2">{t.count}</Badge>
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : tab === "shops" ? (
        <section className="mt-6 space-y-3">
          <div className="flex flex-wrap gap-2">
            <Chip active={shopFilter === "recent"} onClick={() => setShopFilter("recent")}>New this week</Chip>
            <Chip active={shopFilter === "pending"} onClick={() => setShopFilter("pending")}>Pending</Chip>
            <Chip active={shopFilter === "suspended"} onClick={() => setShopFilter("suspended")}>Suspended / rejected</Chip>
          </div>
          {visibleShops.length === 0 ? <Empty text="No shops here." /> : visibleShops.map((s) => (
            <Card key={s.id} className="surface-card">
              <CardContent className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 font-medium">
                    {s.business_name}
                    {s.is_verified && <ShieldCheck className="h-4 w-4 text-primary-glow" />}
                    <Badge variant="outline" className="capitalize">{s.approval_status}</Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {s.district} · {s.contact_phone} · Applied {timeAgo(s.created_at)}
                    {s.slug && <> · <Link className="underline" to={`/shop/seller/${s.slug}`}>View shop</Link></>}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {s.nid_url ? <Button size="sm" variant="ghost" onClick={() => openDoc(s.nid_url)}><FileText className="mr-1 h-4 w-4" />NID</Button>
                      : <span className="text-xs text-muted-foreground">No NID uploaded</span>}
                    {s.nid_back_url && <Button size="sm" variant="ghost" onClick={() => openDoc(s.nid_back_url)}><FileText className="mr-1 h-4 w-4" />NID back</Button>}
                    {s.trade_license_url && <Button size="sm" variant="ghost" onClick={() => openDoc(s.trade_license_url)}><FileText className="mr-1 h-4 w-4" />Trade licence</Button>}
                  </div>
                </div>
                <Button size="sm" variant="outline" disabled={busy === s.id} onClick={() => toggleVerified(s)}>
                  <ShieldCheck className="mr-1 h-4 w-4" />{s.is_verified ? "Remove badge" : "Verify"}
                </Button>
                {s.approval_status === "approved" ? (
                  <Button size="sm" variant="outline" disabled={busy === s.id} onClick={() => setShopStatus(s, "suspended")}>
                    <XCircle className="mr-1 h-4 w-4" />Suspend
                  </Button>
                ) : (
                  <>
                    {s.approval_status === "pending" && (
                      <Button size="sm" variant="outline" disabled={busy === s.id} onClick={() => setShopStatus(s, "rejected")}>
                        <XCircle className="mr-1 h-4 w-4" />Reject
                      </Button>
                    )}
                    <Button size="sm" disabled={busy === s.id} onClick={() => setShopStatus(s, "approved")}>
                      <CheckCircle2 className="mr-1 h-4 w-4" />Approve
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
        </section>
      ) : tab === "listings" ? (
        <section className="mt-6 space-y-3">
          <div className="flex flex-wrap gap-2">
            <Chip active={listFilter === "active"} onClick={() => setListFilter("active")}>Live</Chip>
            <Chip active={listFilter === "flagged"} onClick={() => setListFilter("flagged")}>Flagged</Chip>
            <Chip active={listFilter === "pending_review"} onClick={() => setListFilter("pending_review")}>Pending review</Chip>
          </div>
          {visibleListings.length === 0 ? <Empty text="No listings here." /> : visibleListings.map((p) => (
            <Card key={p.id} className="surface-card">
              <CardContent className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{p.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {p.suppliers?.business_name} · {formatBDT(p.price_bdt)} · Stock {p.stock_qty} · {timeAgo(p.created_at)}
                    {p.status === "active" && p.slug && <> · <Link className="underline" to={`/shop/product/${p.slug}`}>Open</Link></>}
                  </div>
                  {p.rejection_reason && <div className="mt-1 text-xs text-destructive">{p.rejection_reason}</div>}
                </div>
                {p.status === "active" ? (
                  <Button size="sm" variant="outline" onClick={() => setFlagFor(p)}><Flag className="mr-1 h-4 w-4" />Flag</Button>
                ) : (
                  <>
                    {p.status === "pending_review" && (
                      <Button size="sm" variant="outline" onClick={() => setFlagFor(p)}><Flag className="mr-1 h-4 w-4" />Flag</Button>
                    )}
                    <Button size="sm" disabled={busy === p.id} onClick={() => restore(p)}>
                      {p.status === "rejected" ? <RotateCcw className="mr-1 h-4 w-4" /> : <CheckCircle2 className="mr-1 h-4 w-4" />}
                      {p.status === "rejected" ? "Restore" : "Approve"}
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
        </section>
      ) : (
        <section className="mt-6 space-y-3">
          {pendingOrders.length === 0 ? <Empty text="No pending orders." /> : pendingOrders.map((o) => {
            const ageH = (Date.now() - new Date(o.placed_at).getTime()) / 36e5;
            return (
              <Card key={o.id} className="surface-card">
                <CardContent className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{o.order_number}</span>
                    <Badge variant="outline">{o.payment_method === "cod" ? "COD" : o.payment_channel ?? "online"}</Badge>
                    <Badge variant="outline" className="capitalize">{o.payment_status.replace("_", " ")}</Badge>
                    {ageH > 48 && <Badge variant="destructive">Stuck {Math.floor(ageH)}h</Badge>}
                    <span className="ml-auto font-semibold">{formatBDT(o.total_bdt)}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {o.buyer_phone} · {timeAgo(o.placed_at)}{o.payment_reference && <> · TrxID <span className="font-mono">{o.payment_reference}</span></>}
                  </div>
                  <ul className="text-sm">
                    {(o.items ?? []).map((i: any) => (
                      <li key={i.id} className="flex justify-between gap-2">
                        <span className="truncate">{i.qty}× {i.title_snapshot} <span className="text-muted-foreground">· {i.seller?.business_name}</span></span>
                        <span className="capitalize text-muted-foreground">{i.fulfilment_status}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-2">
                    {o.payment_status === "pending" && (
                      <>
                        <Button size="sm" disabled={busy === o.id} onClick={() => setPayment(o, "paid")}><CheckCircle2 className="mr-1 h-4 w-4" />Confirm payment</Button>
                        <Button size="sm" variant="outline" disabled={busy === o.id} onClick={() => setPayment(o, "failed")}><XCircle className="mr-1 h-4 w-4" />Mark failed</Button>
                      </>
                    )}
                    <Button size="sm" variant="ghost" asChild><Link to="/admin/orders">Manage fulfilment</Link></Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </section>
      )}

      <Dialog open={!!flagFor} onOpenChange={(v) => !v && setFlagFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Flag listing</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">{flagFor?.title} will be taken offline. The seller is notified and cannot republish it.</p>
          <Select value={flagReason} onValueChange={setFlagReason}>
            <SelectTrigger aria-label="Reason"><SelectValue /></SelectTrigger>
            <SelectContent>{FLAG_REASONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
          </Select>
          <Textarea placeholder="Note to seller (optional)" value={flagNote} onChange={(e) => setFlagNote(e.target.value)} maxLength={300} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setFlagFor(null)}>Cancel</Button>
            <Button variant="destructive" disabled={busy === flagFor?.id} onClick={submitFlag}><Flag className="mr-1 h-4 w-4" />Flag</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}

function Empty({ text }: { text: string }) {
  return <Card className="surface-card"><CardContent className="py-8 text-center text-sm text-muted-foreground">{text}</CardContent></Card>;
}
