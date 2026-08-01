import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { SUPPLIER_NAV } from "../supplier/SupplierHome";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { z } from "zod";
import { Loader2, Upload, X, ArrowLeft } from "lucide-react";

const schema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(140),
  description: z.string().trim().max(4000).optional(),
  brand: z.string().trim().max(60).optional(),
  sku: z.string().trim().max(60).optional(),
  category_id: z.string().uuid("Pick a category"),
  device_model_id: z.string().uuid().nullable(),
  quality_tier: z.enum(["oem", "high_copy", "copy"]),
  price_bdt: z.number().positive("Price must be greater than 0").max(10_000_000),
  compare_at_price_bdt: z.number().nonnegative().max(10_000_000).nullable(),
  stock_qty: z.number().int().nonnegative(),
  min_order_qty: z.number().int().positive(),
  weight_g: z.number().int().nonnegative().nullable(),
});

const EMPTY = {
  title: "", description: "", brand: "", sku: "",
  category_id: "", device_model_id: "", quality_tier: "high_copy",
  price_bdt: "", compare_at_price_bdt: "", stock_qty: "0", min_order_qty: "1", weight_g: "",
};

export default function SellerProductForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const editing = Boolean(id);

  const [seller, setSeller] = useState<any>(null);
  const [cats, setCats] = useState<any[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [form, setForm] = useState<any>(EMPTY);
  const [images, setImages] = useState<string[]>([]);
  const [active, setActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: s }, { data: c }, { data: m }] = await Promise.all([
        supabase.from("suppliers").select("id,approval_status").eq("user_id", user.id).maybeSingle(),
        supabase.from("categories").select("id,name").order("display_order"),
        supabase.from("device_models").select("id,brand,model_name").order("brand").order("model_name"),
      ]);
      setSeller(s); setCats(c ?? []); setModels(m ?? []);
      if (editing && s) {
        const { data: p } = await supabase.from("products").select("*").eq("id", id).eq("seller_id", s.id).maybeSingle();
        if (p) {
          setForm({
            title: p.title ?? "", description: p.description ?? "", brand: p.brand ?? "", sku: p.sku ?? "",
            category_id: p.category_id ?? "", device_model_id: p.device_model_id ?? "",
            quality_tier: p.quality_tier ?? "high_copy",
            price_bdt: String(p.price_bdt ?? ""), compare_at_price_bdt: p.compare_at_price_bdt ? String(p.compare_at_price_bdt) : "",
            stock_qty: String(p.stock_qty ?? 0), min_order_qty: String(p.min_order_qty ?? 1),
            weight_g: p.weight_g ? String(p.weight_g) : "",
          });
          setImages((p.images as string[]) ?? []);
          setActive(p.status === "active");
        } else {
          toast.error("Product not found");
          nav("/seller/products");
        }
      }
      setLoading(false);
    })();
  }, [user, id]);

  const upload = async (file: File) => {
    if (!seller) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("Image must be under 5MB");
    setUploading(true);
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const path = `${seller.id}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("product-images").upload(path, file, { upsert: false });
    if (error) { setUploading(false); return toast.error(error.message); }
    const { data } = await supabase.storage.from("product-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
    if (data?.signedUrl) setImages((i) => [...i, data.signedUrl]);
    setUploading(false);
  };

  const save = async () => {
    if (!seller) return;
    const parsed = schema.safeParse({
      title: form.title,
      description: form.description || undefined,
      brand: form.brand || undefined,
      sku: form.sku || undefined,
      category_id: form.category_id,
      device_model_id: form.device_model_id || null,
      quality_tier: form.quality_tier,
      price_bdt: Number(form.price_bdt),
      compare_at_price_bdt: form.compare_at_price_bdt ? Number(form.compare_at_price_bdt) : null,
      stock_qty: Number(form.stock_qty),
      min_order_qty: Number(form.min_order_qty),
      weight_g: form.weight_g ? Number(form.weight_g) : null,
    });
    if (!parsed.success) return toast.error(parsed.error.errors[0].message);

    setSaving(true);
    const payload = {
      ...parsed.data,
      description: parsed.data.description ?? null,
      brand: parsed.data.brand ?? null,
      sku: parsed.data.sku ?? null,
      seller_id: seller.id,
      images,
      status: active ? "active" : ("draft" as const),
    };
    const res = editing
      ? await supabase.from("products").update(payload as any).eq("id", id).eq("seller_id", seller.id)
      : await supabase.from("products").insert(payload as any);
    setSaving(false);
    if (res.error) return toast.error(res.error.message);
    toast.success(editing ? "Product updated" : "Product created");
    nav("/seller/products");
  };

  if (loading) return <DashboardShell navItems={SUPPLIER_NAV} title="Product"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></DashboardShell>;
  if (!seller)
    return (
      <DashboardShell navItems={SUPPLIER_NAV} title="Product">
        <Card className="surface-card"><CardContent className="p-6 text-sm">
          Complete <Link className="text-primary underline" to="/supplier/onboarding">seller onboarding</Link> first.
        </CardContent></Card>
      </DashboardShell>
    );

  return (
    <DashboardShell navItems={SUPPLIER_NAV} title={editing ? "Edit product" : "Add product"}>
      <Button asChild variant="ghost" size="sm" className="mb-3"><Link to="/seller/products"><ArrowLeft className="mr-1 h-4 w-4" /> Back</Link></Button>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="surface-card">
          <CardHeader><CardTitle className="text-base">Basics</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div><Label>Title *</Label><Input value={form.title} maxLength={140} onChange={(e) => set("title", e.target.value)} placeholder="iPhone 12 OLED display assembly" /></div>
            <div><Label>Description</Label><Textarea rows={4} maxLength={4000} value={form.description} onChange={(e) => set("description", e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Brand</Label><Input value={form.brand} maxLength={60} onChange={(e) => set("brand", e.target.value)} /></div>
              <div><Label>SKU</Label><Input value={form.sku} maxLength={60} onChange={(e) => set("sku", e.target.value)} /></div>
            </div>
          </CardContent>
        </Card>

        <Card className="surface-card">
          <CardHeader><CardTitle className="text-base">Compatibility & quality</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Category *</Label>
              <Select value={form.category_id} onValueChange={(v) => set("category_id", v)}>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>{cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Compatible device model</Label>
              <Select value={form.device_model_id || "none"} onValueChange={(v) => set("device_model_id", v === "none" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="Universal / not model-specific" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Universal / not model-specific</SelectItem>
                  {models.map((m) => <SelectItem key={m.id} value={m.id}>{m.brand} {m.model_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Quality tier *</Label>
              <Select value={form.quality_tier} onValueChange={(v) => set("quality_tier", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="oem">OEM / Original</SelectItem>
                  <SelectItem value="high_copy">High copy</SelectItem>
                  <SelectItem value="copy">Copy</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card className="surface-card">
          <CardHeader><CardTitle className="text-base">Pricing & stock</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <div><Label>Your price (BDT) *</Label><Input type="number" min={1} value={form.price_bdt} onChange={(e) => set("price_bdt", e.target.value)} /></div>
            <div><Label>Compare-at price</Label><Input type="number" min={0} value={form.compare_at_price_bdt} onChange={(e) => set("compare_at_price_bdt", e.target.value)} /></div>
            <div><Label>Stock qty *</Label><Input type="number" min={0} value={form.stock_qty} onChange={(e) => set("stock_qty", e.target.value)} /></div>
            <div><Label>Min order qty *</Label><Input type="number" min={1} value={form.min_order_qty} onChange={(e) => set("min_order_qty", e.target.value)} /></div>
            <div><Label>Weight (g)</Label><Input type="number" min={0} value={form.weight_g} onChange={(e) => set("weight_g", e.target.value)} /></div>
            <div className="col-span-2 flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <div className="text-sm font-medium">Available for sale</div>
                <div className="text-xs text-muted-foreground">Off keeps it as a private draft.</div>
              </div>
              <Switch checked={active} onCheckedChange={setActive} />
            </div>
          </CardContent>
        </Card>

        <Card className="surface-card">
          <CardHeader><CardTitle className="text-base">Images</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {images.map((src) => (
                <div key={src} className="relative h-20 w-20 overflow-hidden rounded-md border border-border">
                  <img src={src} alt="Product" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => setImages((i) => i.filter((x) => x !== src))}
                    className="absolute right-0 top-0 rounded-bl bg-background/90 p-1" aria-label="Remove image">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
            <Label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Upload image
              <input type="file" accept="image/*" className="hidden" disabled={uploading}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
            </Label>
          </CardContent>
        </Card>
      </div>

      <div className="mt-5 flex gap-2">
        <Button onClick={save} disabled={saving}>{saving && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}{editing ? "Save changes" : "Create product"}</Button>
        <Button variant="outline" onClick={() => nav("/seller/products")}>Cancel</Button>
      </div>
    </DashboardShell>
  );
}
