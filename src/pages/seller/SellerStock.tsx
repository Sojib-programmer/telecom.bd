import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ProductImage } from "@/components/ProductImage";
import { formatBDT } from "@/lib/format";
import { toast } from "sonner";
import { Loader2, Search, Save } from "lucide-react";

type Filter = "attention" | "out" | "low" | "all";
const LOW_KEY = "seller_low_stock_threshold";

export default function SellerStock() {
  const { user } = useAuth();
  const [sellerId, setSellerId] = useState<string | null | undefined>(undefined);
  const [rows, setRows] = useState<any[]>([]);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("attention");
  const [q, setQ] = useState("");
  const [low, setLow] = useState<number>(() => Number(localStorage.getItem(LOW_KEY)) || 3);

  const load = useCallback(async () => {
    if (!user) return;
    const { data: s } = await supabase.from("suppliers").select("id").eq("user_id", user.id).maybeSingle();
    setSellerId(s?.id ?? null);
    if (!s) return;
    const { data } = await supabase
      .from("products")
      .select("id,title,slug,images,price_bdt,stock_qty,status")
      .eq("seller_id", s.id)
      .in("status", ["active", "draft", "pending_review"])
      .order("stock_qty", { ascending: true })
      .limit(500);
    setRows(data ?? []);
  }, [user]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { localStorage.setItem(LOW_KEY, String(low)); }, [low]);

  const counts = useMemo(() => ({
    out: rows.filter((r) => r.stock_qty <= 0).length,
    low: rows.filter((r) => r.stock_qty > 0 && r.stock_qty <= low).length,
    all: rows.length,
  }), [rows, low]);

  const visible = rows.filter((r) => {
    if (q && !r.title.toLowerCase().includes(q.toLowerCase())) return false;
    if (filter === "out") return r.stock_qty <= 0;
    if (filter === "low") return r.stock_qty > 0 && r.stock_qty <= low;
    if (filter === "attention") return r.stock_qty <= low;
    return true;
  });

  const save = async (id: string) => {
    const n = Number(draft[id]);
    if (!Number.isInteger(n) || n < 0 || n > 1_000_000) return toast.error("Enter a whole number from 0");
    setSaving(id);
    const { error } = await supabase.from("products").update({ stock_qty: n }).eq("id", id).eq("seller_id", sellerId!);
    setSaving(null);
    if (error) return toast.error(error.message);
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, stock_qty: n } : r)));
    setDraft((d) => { const { [id]: _, ...rest } = d; return rest; });
    toast.success("Stock updated");
  };

  if (sellerId === undefined) return <DashboardShell title="Stock alerts"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></DashboardShell>;
  if (sellerId === null) return (
    <DashboardShell title="Stock alerts">
      <Card className="surface-card"><CardContent className="py-10 text-center text-sm">
        You don't have a shop yet. <Link to="/supplier/onboarding" className="text-primary underline">Open one</Link>
      </CardContent></Card>
    </DashboardShell>
  );

  const tabs: { k: Filter; label: string; n?: number }[] = [
    { k: "attention", label: "Needs attention", n: counts.out + counts.low },
    { k: "out", label: "Out of stock", n: counts.out },
    { k: "low", label: "Low stock", n: counts.low },
    { k: "all", label: "All listings", n: counts.all },
  ];

  return (
    <DashboardShell title="Stock alerts" subtitle="Fix quantities in place. Changing stock never takes a listing offline for review.">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <Button key={t.k} size="sm" variant={filter === t.k ? "default" : "outline"} onClick={() => setFilter(t.k)}>
            {t.label}{typeof t.n === "number" && <Badge variant="secondary" className="ml-2 h-5 px-1.5">{t.n}</Badge>}
          </Button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
          Low-stock alert at
          <Input type="number" min={1} max={999} className="h-8 w-20" value={low}
            onChange={(e) => setLow(Math.max(1, Math.min(999, Number(e.target.value) || 1)))} aria-label="Low stock threshold" />
        </label>
      </div>
      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-9" placeholder="Search listings…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search listings" />
      </div>

      {visible.length === 0 ? (
        <Card className="surface-card"><CardContent className="py-12 text-center text-sm text-muted-foreground">
          {filter === "all" ? "No listings yet." : "Nothing needs attention. Stock looks healthy."}
        </CardContent></Card>
      ) : (
        <div className="space-y-2">
          {visible.map((r) => {
            const dirty = draft[r.id] !== undefined && draft[r.id] !== String(r.stock_qty);
            return (
              <Card key={r.id} className="surface-card">
                <CardContent className="flex flex-wrap items-center gap-3 p-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-secondary/40">
                    <ProductImage src={r.images?.[0]} alt={r.title} className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link to={`/seller/products/${r.id}/edit`} className="line-clamp-1 text-sm font-medium hover:text-primary-glow-glow">{r.title}</Link>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{formatBDT(r.price_bdt)}</span>
                      <span className={r.stock_qty <= 0 ? "text-destructive" : r.stock_qty <= low ? "text-warning" : ""}>
                        {r.stock_qty <= 0 ? "Out of stock — hidden from shop" : `${r.stock_qty} in stock`}
                      </span>
                      {r.status !== "active" && <Badge variant="outline" className="h-4 px-1 text-[10px]">{r.status === "draft" ? "Draft" : "In review"}</Badge>}
                    </div>
                  </div>
                  <Input type="number" min={0} className="h-9 w-24" aria-label={`Stock for ${r.title}`}
                    value={draft[r.id] ?? String(r.stock_qty)}
                    onChange={(e) => setDraft((d) => ({ ...d, [r.id]: e.target.value }))}
                    onKeyDown={(e) => { if (e.key === "Enter" && dirty) save(r.id); }} />
                  <Button size="sm" disabled={!dirty || saving === r.id} onClick={() => save(r.id)}>
                    {saving === r.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
