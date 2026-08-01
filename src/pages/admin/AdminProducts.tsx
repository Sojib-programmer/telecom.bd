import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardShell } from "@/components/DashboardShell";
import { ADMIN_NAV } from "./AdminHome";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatBDT, timeAgo } from "@/lib/format";
import { statusMeta } from "@/lib/productStatus";
import { toast } from "sonner";
import { Loader2, Package, Check, X } from "lucide-react";

const TABS = [
  { key: "pending_review", label: "Pending" },
  { key: "active", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "archived", label: "Deactivated" },
  { key: "all", label: "All" },
];

export default function AdminProducts() {
  const [rows, setRows] = useState<any[]>([]);
  const [tab, setTab] = useState("pending_review");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [rejectFor, setRejectFor] = useState<any>(null);
  const [reason, setReason] = useState("");

  const load = async () => {
    const { data } = await supabase
      .from("products")
      .select("id,title,price_bdt,stock_qty,status,images,quality_tier,created_at,rejection_reason,suppliers(business_name,is_verified),categories(name)")
      .order("created_at", { ascending: false })
      .limit(300);
    setRows(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const approve = async (p: any) => {
    setBusy(p.id);
    const { error } = await supabase.from("products").update({ status: "active", rejection_reason: null }).eq("id", p.id);
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("Listing approved");
    load();
  };

  const reject = async () => {
    if (!rejectFor) return;
    if (reason.trim().length < 5) return toast.error("Give the seller a usable reason");
    setBusy(rejectFor.id);
    const { error } = await supabase
      .from("products")
      .update({ status: "rejected", rejection_reason: reason.trim().slice(0, 500) })
      .eq("id", rejectFor.id);
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success("Listing rejected");
    setRejectFor(null); setReason("");
    load();
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: rows.length };
    for (const r of rows) c[r.status] = (c[r.status] ?? 0) + 1;
    return c;
  }, [rows]);

  const filtered = rows.filter(
    (r) => (tab === "all" || r.status === tab) && r.title.toLowerCase().includes(q.toLowerCase()),
  );

  if (loading) return <DashboardShell navItems={ADMIN_NAV} title="Product moderation"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></DashboardShell>;

  return (
    <DashboardShell navItems={ADMIN_NAV} title="Product moderation">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Input placeholder="Search listings…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <Button key={t.key} size="sm" variant={tab === t.key ? "default" : "outline"} className="h-7 px-2.5 text-xs" onClick={() => setTab(t.key)}>
            {t.label} {counts[t.key] ? <span className="ml-1 opacity-70">{counts[t.key]}</span> : null}
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card className="surface-card"><CardContent className="py-12 text-center text-sm text-muted-foreground">Nothing here.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((p) => {
            const meta = statusMeta(p.status);
            return (
              <Card key={p.id} className="surface-card">
                <CardContent className="flex flex-wrap items-center gap-4 p-4">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md bg-secondary">
                    {p.images?.[0] ? (
                      <img src={p.images[0]} alt={p.title} className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center"><Package className="h-5 w-5 text-muted-foreground" /></div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{p.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {p.suppliers?.business_name ?? "—"} · {p.categories?.name ?? "—"} · {formatBDT(p.price_bdt)} · stock {p.stock_qty} · {timeAgo(p.created_at)}
                    </div>
                    {p.rejection_reason && <div className="mt-1 text-xs text-destructive">Reason: {p.rejection_reason}</div>}
                  </div>
                  <Badge variant="outline" className={meta.className}>{meta.label}</Badge>
                  {p.status !== "active" && (
                    <Button size="sm" disabled={busy === p.id} onClick={() => approve(p)}>
                      <Check className="mr-1 h-3.5 w-3.5" /> Approve
                    </Button>
                  )}
                  {p.status !== "rejected" && (
                    <Button size="sm" variant="outline" disabled={busy === p.id} onClick={() => { setRejectFor(p); setReason(""); }}>
                      <X className="mr-1 h-3.5 w-3.5" /> Reject
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(rejectFor)} onOpenChange={(o) => !o && setRejectFor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reject listing</DialogTitle></DialogHeader>
          <div>
            <Label>Reason (shown to the seller)</Label>
            <Textarea rows={4} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Photos do not match the product, price looks like a typo, etc." />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectFor(null)}>Cancel</Button>
            <Button variant="destructive" onClick={reject}>Reject listing</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
