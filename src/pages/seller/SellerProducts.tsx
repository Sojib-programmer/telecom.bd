import { useEffect, useState } from "react";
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
import { toast } from "sonner";
import { Loader2, Plus, Package, Pencil } from "lucide-react";

export default function SellerProducts() {
  const { user } = useAuth();
  const [seller, setSeller] = useState<any>(null);
  const [rows, setRows] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: s } = await supabase.from("suppliers").select("id,business_name,approval_status").eq("user_id", user.id).maybeSingle();
      setSeller(s);
      if (s) {
        const { data } = await supabase
          .from("products")
          .select("id,title,slug,price_bdt,stock_qty,status,quality_tier,images,updated_at")
          .eq("seller_id", s.id)
          .order("updated_at", { ascending: false });
        setRows(data ?? []);
      }
      setLoading(false);
    })();
  }, [user]);

  const toggleActive = async (p: any) => {
    const next = p.status === "active" ? "archived" : "active";
    const { error } = await supabase.from("products").update({ status: next }).eq("id", p.id);
    if (error) return toast.error(error.message);
    setRows((r) => r.map((x) => (x.id === p.id ? { ...x, status: next } : x)));
    toast.success(next === "active" ? "Product is live" : "Product deactivated");
  };

  const filtered = rows.filter((r) => r.title.toLowerCase().includes(q.toLowerCase()));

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
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Input placeholder="Search your products…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        <Button asChild className="ml-auto"><Link to="/seller/products/new"><Plus className="mr-1 h-4 w-4" /> Add product</Link></Button>
      </div>

      {seller.approval_status !== "approved" && (
        <Card className="surface-card mb-4 border-warning/30"><CardContent className="p-4 text-sm">
          Your seller account is <strong>{seller.approval_status}</strong>. Listings stay hidden from the shop until an admin approves you.
        </CardContent></Card>
      )}

      {filtered.length === 0 ? (
        <Card className="surface-card"><CardContent className="py-12 text-center text-sm text-muted-foreground">
          No products yet. Add your first SKU to start selling.
        </CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((p) => (
            <Card key={p.id} className="surface-card">
              <CardContent className="flex items-center gap-4 p-4">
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
                    {formatBDT(p.price_bdt)} · stock {p.stock_qty} · {p.quality_tier ?? "—"}
                  </div>
                </div>
                <Badge variant={p.status === "active" ? "default" : "secondary"}>{p.status}</Badge>
                <Switch checked={p.status === "active"} onCheckedChange={() => toggleActive(p)} aria-label="Toggle availability" />
                <Button asChild size="sm" variant="outline"><Link to={`/seller/products/${p.id}/edit`}><Pencil className="h-3.5 w-3.5" /></Link></Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
