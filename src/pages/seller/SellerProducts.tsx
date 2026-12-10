import { ProductImage } from "@/components/ProductImage";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { SUPPLIER_NAV } from "../supplier/SupplierHome";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { formatBDT } from "@/lib/format";
import { statusMeta } from "@/lib/productStatus";
import { toast } from "sonner";
import { Loader2, Plus, Package, Pencil, Upload } from "lucide-react";

const TABS = [
  { key: "all", label: "All" },
  { key: "pending_review", label: "Pending" },
  { key: "active", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "archived", label: "Deactivated" },
  { key: "draft", label: "Drafts" },
];

export default function SellerProducts() {
  const { user } = useAuth();
  const [seller, setSeller] = useState<any>(null);
  const [rows, setRows] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: s } = await supabase
        .from("suppliers").select("id,business_name,approval_status,is_verified")
        .eq("user_id", user.id).maybeSingle();
      setSeller(s);
      if (s) {
        const { data } = await supabase
          .from("products")
          .select("id,title,slug,price_bdt,stock_qty,status,quality_tier,images,updated_at,sku,rejection_reason,approved_at")
          .eq("seller_id", s.id)
          .order("updated_at", { ascending: false });
        setRows(data ?? []);
      }
      setLoading(false);
    })();
  }, [user]);

  const toggleActive = async (p: any) => {
    // Admin-removed listings (rejected, or draft/archived still carrying a
    // rejection reason) cannot be switched live by the seller.
    if (p.status !== "active" && (p.status === "rejected" || p.rejection_reason)) {
      return toast.error("This listing was removed by an admin and cannot be republished. Email support@telecom.bd to ask for a review.");
    }
    const next = p.status === "active" ? "archived" : "active";
    const { error } = await supabase.from("products").update({ status: next }).eq("id", p.id);
    if (error) return toast.error(error.message);
    const { data: fresh } = await supabase.from("products").select("status").eq("id", p.id).maybeSingle();
    const applied = fresh?.status ?? next;
    setRows((r) => r.map((x) => (x.id === p.id ? { ...x, status: applied } : x)));
    toast.success(
      applied === "active" ? "Product is live"
        : applied === "pending_review" ? "Sent for admin approval"
        : "Product deactivated",
    );
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: rows.length };
    for (const r of rows) c[r.status] = (c[r.status] ?? 0) + 1;
    return c;
  }, [rows]);

  const filtered = rows.filter(
    (r) =>
      (tab === "all" || r.status === tab) &&
      (`${r.title} ${r.sku ?? ""}`.toLowerCase().includes(q.toLowerCase())),
  );

  if (loading) return <DashboardShell navItems={SUPPLIER_NAV} title="Products"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></DashboardShell>;

  if (!seller)
    return (
      <DashboardShell navItems={SUPPLIER_NAV} title="Products">
        <Card className="surface-card"><CardContent className="p-6 text-sm">
          You need a seller profile first. <Link className="text-primary underline" to="/supplier/onboarding">Complete onboarding</Link>.
        </CardContent></Card>
      </DashboardShell>
    );

  return (
    <DashboardShell navItems={SUPPLIER_NAV} title="Products">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Input placeholder="Search title or SKU…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <div className="ml-auto flex gap-2">
          <Button asChild variant="outline"><Link to="/seller/products/import"><Upload className="mr-1 h-4 w-4" /> Bulk CSV</Link></Button>
          <Button asChild><Link to="/seller/products/new"><Plus className="mr-1 h-4 w-4" /> Add product</Link></Button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <Button
            key={t.key}
            size="sm"
            variant={tab === t.key ? "default" : "outline"}
            className="h-7 px-2.5 text-xs"
            onClick={() => setTab(t.key)}
          >
            {t.label} {counts[t.key] ? <span className="ml-1 opacity-70">{counts[t.key]}</span> : null}
          </Button>
        ))}
      </div>

      {seller.approval_status !== "approved" && (
        <Card className="surface-card mb-4 border-warning/30"><CardContent className="p-4 text-sm">
          Your seller account is <strong>{seller.approval_status}</strong>. Listings stay hidden from the shop until an admin approves you.
        </CardContent></Card>
      )}

      {filtered.length === 0 ? (
        <Card className="surface-card"><CardContent className="py-12 text-center text-sm text-muted-foreground">
          {rows.length === 0 ? "No products yet. Add your first SKU or import a CSV." : "No products in this view."}
        </CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((p) => {
            const meta = statusMeta(p.status);
            return (
              <Card key={p.id} className="surface-card">
                <CardContent className="flex flex-wrap items-center gap-4 p-4">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md bg-secondary">
                    <ProductImage src={p.images?.[0]} alt={p.title} className="h-full w-full object-cover" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{p.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatBDT(p.price_bdt)} · stock {p.stock_qty} · {p.quality_tier ?? "—"}{p.sku ? ` · ${p.sku}` : ""}
                    </div>
                    {p.status === "rejected" && p.rejection_reason && (
                      <div className="mt-1 text-xs text-destructive">Reason: {p.rejection_reason}</div>
                    )}
                  </div>
                  <Badge variant="outline" className={meta.className} title={meta.hint}>{meta.label}</Badge>
                  <Switch
                    checked={p.status === "active"}
                    onCheckedChange={() => toggleActive(p)}
                    aria-label="Toggle availability"
                    disabled={p.status === "pending_review" || p.status === "rejected" || (p.status !== "active" && Boolean(p.rejection_reason))}
                  />
                  <Button asChild size="sm" variant="outline"><Link to={`/seller/products/${p.id}/edit`}><Pencil className="h-3.5 w-3.5" /></Link></Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
