import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { SUPPLIER_NAV } from "../supplier/SupplierHome";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { parseCsv, toCsv, downloadCsv } from "@/lib/csv";
import { sortModels, DeviceModel } from "@/components/seller/CompatibilityPicker";
import { toast } from "sonner";
import { z } from "zod";
import { ArrowLeft, Download, Upload, Loader2, Play } from "lucide-react";

const HEADERS = [
  "sku", "title", "description", "brand", "category_slug", "quality_tier",
  "device_models", "price_bdt", "compare_at_price_bdt", "stock_qty",
  "min_order_qty", "weight_g", "status",
];

const TEMPLATE_ROWS = [
  HEADERS,
  [
    "TB-LCD-IP12", "iPhone 12 OLED display assembly", "Hard OLED, tested before dispatch", "Apple",
    "screens", "high_copy", "Apple iPhone 12|Apple iPhone 12 Pro", "8500", "9500", "12", "1", "180", "active",
  ],
  [
    "TB-BAT-SMA", "Samsung A-series battery pack", "", "Samsung", "batteries", "oem",
    "Samsung Galaxy A12..Galaxy A52", "1450", "", "40", "2", "60", "draft",
  ],
];

const rowSchema = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().max(4000).optional(),
  brand: z.string().trim().max(60).optional(),
  sku: z.string().trim().min(1, "sku is required").max(60),
  quality_tier: z.enum(["oem", "high_copy", "copy"]),
  price_bdt: z.number().positive().max(10_000_000),
  compare_at_price_bdt: z.number().nonnegative().max(10_000_000).nullable(),
  stock_qty: z.number().int().nonnegative(),
  min_order_qty: z.number().int().positive(),
  weight_g: z.number().int().nonnegative().nullable(),
  status: z.enum(["draft", "active"]),
});

const MAX_ROWS = 500;

interface Parsed {
  line: number;
  action: "create" | "update" | "error";
  error?: string;
  payload?: any;
  modelIds?: string[];
  sku: string;
  title: string;
  existingId?: string;
}

export default function SellerImport() {
  const { user } = useAuth();
  const [seller, setSeller] = useState<any>(null);
  const [cats, setCats] = useState<any[]>([]);
  const [models, setModels] = useState<DeviceModel[]>([]);
  const [existing, setExisting] = useState<Record<string, { id: string; status: string; rejection_reason: string | null }>>({});
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Parsed[]>([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [summary, setSummary] = useState<{ created: number; updated: number; failed: number } | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: s } = await supabase.from("suppliers").select("id,is_verified").eq("user_id", user.id).maybeSingle();
      setSeller(s);
      const [{ data: c }, { data: m }] = await Promise.all([
        supabase.from("categories").select("id,slug,name"),
        supabase.from("device_models").select("id,brand,model_name,release_year"),
      ]);
      setCats(c ?? []);
      setModels((m as DeviceModel[]) ?? []);
      if (s) {
        const { data: p } = await supabase.from("products").select("id,sku,status,rejection_reason").eq("seller_id", s.id).not("sku", "is", null);
        setExisting(Object.fromEntries((p ?? []).map((x: any) => [String(x.sku).toLowerCase(), x])));
      }
      setLoading(false);
    })();
  }, [user]);

  const sortedModels = useMemo(() => sortModels(models), [models]);

  const resolveModels = (spec: string): { ids: string[]; error?: string } => {
    const raw = spec.trim();
    if (!raw) return { ids: [] };
    const ids: string[] = [];
    for (const token of raw.split("|").map((t) => t.trim()).filter(Boolean)) {
      if (token.includes("..")) {
        const [a, b] = token.split("..").map((t) => t.trim());
        const startIdx = findModelIndex(a);
        const endIdx = findModelIndex(b, startIdx >= 0 ? sortedModels[startIdx].brand : undefined);
        if (startIdx < 0) return { ids: [], error: `Unknown model "${a}"` };
        if (endIdx < 0) return { ids: [], error: `Unknown model "${b}"` };
        const brand = sortedModels[startIdx].brand;
        const brandList = sortedModels.filter((m) => m.brand === brand);
        const i1 = brandList.findIndex((m) => m.id === sortedModels[startIdx].id);
        const i2 = brandList.findIndex((m) => m.id === sortedModels[endIdx].id);
        if (i2 < 0) return { ids: [], error: `Range must stay inside one brand ("${token}")` };
        const [lo, hi] = i1 <= i2 ? [i1, i2] : [i2, i1];
        ids.push(...brandList.slice(lo, hi + 1).map((m) => m.id));
      } else {
        const idx = findModelIndex(token);
        if (idx < 0) return { ids: [], error: `Unknown model "${token}"` };
        ids.push(sortedModels[idx].id);
      }
    }
    return { ids: Array.from(new Set(ids)) };
  };

  const findModelIndex = (name: string, brandHint?: string) => {
    const n = name.trim().toLowerCase();
    return sortedModels.findIndex((m) => {
      const full = `${m.brand} ${m.model_name}`.toLowerCase();
      const bare = m.model_name.toLowerCase();
      const brandOk = !brandHint || m.brand === brandHint;
      return brandOk && (full === n || bare === n);
    });
  };

  const handleFile = async (file: File) => {
    setSummary(null);
    const text = await file.text();
    const grid = parseCsv(text);
    if (grid.length < 2) return toast.error("CSV has no data rows");
    const header = grid[0].map((h) => h.trim().toLowerCase());
    const missing = ["sku", "title", "category_slug", "price_bdt"].filter((h) => !header.includes(h));
    if (missing.length) return toast.error(`Missing required column(s): ${missing.join(", ")}`);
    const body = grid.slice(1, MAX_ROWS + 1);
    if (grid.length - 1 > MAX_ROWS) toast.warning(`Only the first ${MAX_ROWS} rows will be processed`);

    const catBySlug = Object.fromEntries(cats.map((c) => [c.slug.toLowerCase(), c.id]));
    const get = (r: string[], key: string) => (header.includes(key) ? (r[header.indexOf(key)] ?? "").trim() : "");
    const num = (v: string) => (v === "" ? null : Number(v));

    const out: Parsed[] = body.map((r, idx) => {
      const line = idx + 2;
      const sku = get(r, "sku");
      const title = get(r, "title");
      const catSlug = get(r, "category_slug").toLowerCase();
      const categoryId = catBySlug[catSlug];
      if (!categoryId) return { line, action: "error", error: `Unknown category_slug "${catSlug}"`, sku, title };

      const { ids, error: modelErr } = resolveModels(get(r, "device_models"));
      if (modelErr) return { line, action: "error", error: modelErr, sku, title };

      const parsed = rowSchema.safeParse({
        title,
        description: get(r, "description") || undefined,
        brand: get(r, "brand") || undefined,
        sku,
        quality_tier: (get(r, "quality_tier") || "high_copy").toLowerCase(),
        price_bdt: Number(get(r, "price_bdt")),
        compare_at_price_bdt: num(get(r, "compare_at_price_bdt")),
        stock_qty: Number(get(r, "stock_qty") || "0"),
        min_order_qty: Number(get(r, "min_order_qty") || "1"),
        weight_g: num(get(r, "weight_g")),
        status: (get(r, "status") || "active").toLowerCase() === "draft" ? "draft" : "active",
      });
      if (!parsed.success) {
        const e = parsed.error.errors[0];
        return { line, action: "error", error: `${e.path.join(".")}: ${e.message}`, sku, title };
      }

      const existingRow = existing[sku.toLowerCase()];
      if (existingRow && (existingRow.status === "rejected" || existingRow.rejection_reason)) {
        return { line, action: "error", error: "Listing was removed by an admin — import cannot republish it. Email support@telecom.bd.", sku, title };
      }
      const existingId = existingRow?.id;
      return {
        line,
        action: existingId ? "update" : "create",
        sku,
        title,
        existingId,
        modelIds: ids,
        payload: {
          ...parsed.data,
          description: parsed.data.description ?? null,
          brand: parsed.data.brand ?? null,
          category_id: categoryId,
          device_model_id: ids[0] ?? null,
          seller_id: seller.id,
        },
      };
    });

    setRows(out);
    toast.success(`${out.filter((r) => r.action !== "error").length} valid row(s) ready`);
  };

  const run = async () => {
    if (!seller) return;
    setRunning(true);
    setProgress(0);
    let created = 0, updated = 0, failed = 0;
    const errors: (string | number)[][] = [["line", "sku", "error"]];
    const work = rows.filter((r) => r.action !== "error");

    for (let i = 0; i < work.length; i++) {
      const r = work[i];
      try {
        let productId = r.existingId;
        if (productId) {
          const { error } = await supabase.from("products").update(r.payload).eq("id", productId).eq("seller_id", seller.id);
          if (error) throw error;
        } else {
          const { data, error } = await supabase.from("products").insert(r.payload).select("id").single();
          if (error) throw error;
          productId = data.id;
        }
        const { error: delErr } = await supabase.from("product_compatibility").delete().eq("product_id", productId!);
        if (delErr) throw new Error(`Listing saved, but compatibility could not be updated: ${delErr.message}`);
        if (r.modelIds?.length) {
          const { error: compatErr } = await supabase
            .from("product_compatibility")
            .insert(r.modelIds.map((device_model_id) => ({ product_id: productId!, device_model_id })));
          if (compatErr) throw new Error(`Listing saved, but compatibility could not be updated: ${compatErr.message}`);
        }
        if (r.existingId) updated++; else created++;
      } catch (e: any) {
        failed++;
        errors.push([r.line, r.sku, e?.message ?? "Unknown error"]);
      }
      setProgress(Math.round(((i + 1) / work.length) * 100));
    }

    setRunning(false);
    setSummary({ created, updated, failed });
    if (failed > 0) downloadCsv("import-errors.csv", toCsv(errors));
    if (failed > 0) toast.error(`Import finished with failures — ${created} created, ${updated} updated, ${failed} failed. See the downloaded error CSV.`);
    else toast.success(`Import finished — ${created} created, ${updated} updated, 0 failed`);
  };

  if (loading) return <DashboardShell navItems={SUPPLIER_NAV} title="Bulk import"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></DashboardShell>;
  if (!seller)
    return (
      <DashboardShell navItems={SUPPLIER_NAV} title="Bulk import">
        <Card className="surface-card"><CardContent className="p-6 text-sm">
          Complete <Link className="text-primary underline" to="/supplier/onboarding">seller onboarding</Link> first.
        </CardContent></Card>
      </DashboardShell>
    );

  const okCount = rows.filter((r) => r.action !== "error").length;

  return (
    <DashboardShell navItems={SUPPLIER_NAV} title="Bulk CSV import">
      <Button asChild variant="ghost" size="sm" className="mb-3"><Link to="/seller/products"><ArrowLeft className="mr-1 h-4 w-4" /> Back to products</Link></Button>

      <Card className="surface-card mb-4">
        <CardHeader><CardTitle className="text-base">1. Get the template</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            Rows are matched by <strong>SKU</strong>: an existing SKU updates that listing, a new one creates it.
            <br />
            <code className="text-xs">device_models</code> takes a pipe-separated list
            (<code className="text-xs">Apple iPhone 12|Apple iPhone 12 Pro</code>) or a range within one brand
            (<code className="text-xs">Apple iPhone 11..iPhone 14 Pro Max</code>). Leave empty for universal fit.
            Max {MAX_ROWS} rows per file.
          </p>
          <Button variant="outline" size="sm" onClick={() => downloadCsv("telecombd-products-template.csv", toCsv(TEMPLATE_ROWS))}>
            <Download className="mr-1 h-4 w-4" /> Download template CSV
          </Button>
        </CardContent>
      </Card>

      <Card className="surface-card mb-4">
        <CardHeader><CardTitle className="text-base">2. Upload & preview</CardTitle></CardHeader>
        <CardContent>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm">
            <Upload className="h-4 w-4" /> Choose CSV file
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.currentTarget.value = ""; }}
            />
          </label>
        </CardContent>
      </Card>

      {rows.length > 0 && (
        <Card className="surface-card">
          <CardHeader>
            <CardTitle className="text-base">
              3. Review — {okCount} ready, {rows.length - okCount} with errors
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="max-h-96 overflow-auto rounded-md border border-border">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-secondary">
                  <tr>
                    <th className="p-2">Line</th><th className="p-2">SKU</th><th className="p-2">Title</th>
                    <th className="p-2">Models</th><th className="p-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.line} className="border-t border-border">
                      <td className="p-2 text-muted-foreground">{r.line}</td>
                      <td className="p-2 font-mono">{r.sku || "—"}</td>
                      <td className="p-2">{r.title || "—"}</td>
                      <td className="p-2">{r.action === "error" ? "—" : r.modelIds?.length ? r.modelIds.length : "Universal"}</td>
                      <td className="p-2">
                        {r.action === "error" ? (
                          <Badge variant="outline" className="border-destructive/40 bg-destructive/10 text-destructive">{r.error}</Badge>
                        ) : (
                          <Badge variant={r.action === "create" ? "default" : "secondary"}>{r.action}</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {running && <Progress value={progress} />}
            {summary && (
              <p className="text-sm">
                Created <strong>{summary.created}</strong> · Updated <strong>{summary.updated}</strong> · Failed{" "}
                <strong className={summary.failed ? "text-destructive" : ""}>{summary.failed}</strong>
                {summary.failed > 0 && " — an error CSV was downloaded."}
              </p>
            )}
            <div className="flex gap-2">
              <Button onClick={run} disabled={running || okCount === 0}>
                {running ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Play className="mr-1 h-4 w-4" />}
                Import {okCount} row(s)
              </Button>
              <Button variant="ghost" onClick={() => { setRows([]); setSummary(null); }} disabled={running}>Clear</Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Imported listings with status <strong>active</strong> publish instantly for verified shops and are checked by the platform first for other shops.
            </p>
          </CardContent>
        </Card>
      )}
    </DashboardShell>
  );
}
