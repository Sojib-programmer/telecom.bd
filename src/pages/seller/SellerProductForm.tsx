import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { SUPPLIER_NAV } from "../supplier/SupplierHome";
import { CompatibilityPicker, DeviceModel } from "@/components/seller/CompatibilityPicker";
import { AiDraftPanel } from "@/components/AiDraftPanel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { z } from "zod";
import { statusMeta, QUALITY_TIERS } from "@/lib/productStatus";
import { Loader2, Upload, X, ArrowLeft, Save, Send } from "lucide-react";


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
  category_id: "", quality_tier: "high_copy",
  price_bdt: "", compare_at_price_bdt: "", stock_qty: "0", min_order_qty: "1", weight_g: "",
};

const GROUP_LABEL: Record<string, string> = {
  smartphones: "Smartphones",
  handsets: "Handsets",
  parts: "Repair parts",
};

export default function SellerProductForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user } = useAuth();
  const editing = Boolean(id);

  const [seller, setSeller] = useState<any>(null);
  const [cats, setCats] = useState<any[]>([]);
  const [models, setModels] = useState<DeviceModel[]>([]);
  const [form, setForm] = useState<any>(EMPTY);
  const [images, setImages] = useState<string[]>([]);
  const [compat, setCompat] = useState<string[]>([]);
  const [universal, setUniversal] = useState(false);
  const [status, setStatus] = useState<string>("draft");
  const [rejection, setRejection] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [aiFields, setAiFields] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);

  const set = (k: string, v: any) => {
    setForm((f: any) => ({ ...f, [k]: v }));
    setAiFields((s) => { if (!s.has(k)) return s; const n = new Set(s); n.delete(k); return n; });
  };

  const aiTag = (k: string) =>
    aiFields.has(k) ? <span className="ml-2 text-[10px] font-medium uppercase tracking-wide text-primary-glow">AI</span> : null;


  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: s }, { data: c }, { data: m }] = await Promise.all([
        supabase.from("suppliers").select("id,approval_status,is_verified").eq("user_id", user.id).maybeSingle(),
        supabase.from("categories").select("id,name,category_group").order("display_order"),
        supabase.from("device_models").select("id,brand,model_name,release_year").order("brand").order("model_name"),
      ]);
      setSeller(s); setCats(c ?? []); setModels((m as DeviceModel[]) ?? []);
      if (editing && s) {
        const [{ data: p }, { data: pc }] = await Promise.all([
          supabase.from("products").select("*").eq("id", id).eq("seller_id", s.id).maybeSingle(),
          supabase.from("product_compatibility").select("device_model_id").eq("product_id", id!),
        ]);
        if (p) {
          setForm({
            title: p.title ?? "", description: p.description ?? "", brand: p.brand ?? "", sku: p.sku ?? "",
            category_id: p.category_id ?? "",
            quality_tier: p.quality_tier ?? "high_copy",
            price_bdt: String(p.price_bdt ?? ""), compare_at_price_bdt: p.compare_at_price_bdt ? String(p.compare_at_price_bdt) : "",
            stock_qty: String(p.stock_qty ?? 0), min_order_qty: String(p.min_order_qty ?? 1),
            weight_g: p.weight_g ? String(p.weight_g) : "",
          });
          setImages((p.images as string[]) ?? []);
          setStatus(p.status ?? "draft");
          setRejection((p as any).rejection_reason ?? null);
          const ids = (pc ?? []).map((r: any) => r.device_model_id);
          const merged = ids.length ? ids : p.device_model_id ? [p.device_model_id] : [];
          setCompat(merged);
          setUniversal(merged.length === 0 && !p.device_model_id);
        } else {
          toast.error("Product not found");
          nav("/seller/products");
        }
      }
      setLoading(false);
    })();
  }, [user, id]);

  const grouped = useMemo(() => {
    const g: Record<string, any[]> = {};
    for (const c of cats) (g[c.category_group ?? "parts"] ??= []).push(c);
    return g;
  }, [cats]);

  const upload = async (file: File) => {
    if (!seller) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("Image must be under 5MB");
    setUploading(true);
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const path = `${seller.id}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("product-images").upload(path, file, { upsert: false });
    if (error) { setUploading(false); return toast.error(error.message); }
    const { data } = supabase.storage.from("product-images").getPublicUrl(path);
    if (data?.publicUrl) setImages((i) => [...i, data.publicUrl]);
    setUploading(false);
  };

  const applyDraft = async (draft: any, files: File[]) => {
    const touched = new Set<string>();
    setForm((f: any) => {
      const next = { ...f };
      if (draft.title) { next.title = draft.title; touched.add("title"); }
      if (draft.description) { next.description = draft.description; touched.add("description"); }
      if (draft.brand) { next.brand = draft.brand; touched.add("brand"); }
      if (draft.sku && !f.sku) { next.sku = draft.sku; touched.add("sku"); }
      if (draft.category_id) { next.category_id = draft.category_id; touched.add("category_id"); }
      if (draft.quality_tier) { next.quality_tier = draft.quality_tier; touched.add("quality_tier"); }
      if (draft.suggested_price_bdt && !f.price_bdt) {
        next.price_bdt = String(draft.suggested_price_bdt); touched.add("price_bdt");
      }
      return next;
    });
    setAiFields(touched);
    if (Array.isArray(draft.device_model_ids) && draft.device_model_ids.length) {
      setUniversal(false);
      setCompat(draft.device_model_ids);
    } else if (draft.universal) {
      setUniversal(true);
      setCompat([]);
    }
    for (const f of files) await upload(f);
  };


  // A listing an admin removed (rejected, or moved to draft/archived while
  // still carrying its rejection reason) cannot be republished by the
  // seller — only an admin can restore it.
  const removedByAdmin = editing && (status === "rejected" || Boolean(rejection));

  const save = async (asDraft: boolean) => {
    if (!seller) return;
    if (removedByAdmin && !asDraft) {
      return toast.error("This listing was removed by an admin and cannot be republished. Email support@telecom.bd to ask for a review.");
    }
    if (!asDraft && !removedByAdmin && images.length === 0) {
      return toast.error("Add at least one real product photo to publish. / প্রকাশ করতে অন্তত একটি আসল পণ্যের ছবি যোগ করুন।");
    }
    if (!universal && compat.length === 0) {
      return toast.error("Pick at least one compatible device model, or mark the product universal");
    }
    const parsed = schema.safeParse({
      title: form.title,
      description: form.description || undefined,
      brand: form.brand || undefined,
      sku: form.sku || undefined,
      category_id: form.category_id,
      device_model_id: universal ? null : compat[0] ?? null,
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
      // Saving edits to an admin-removed listing keeps its current status;
      // it must not slip into draft and then be toggled live.
      status: removedByAdmin ? status : asDraft ? "draft" : "active",
    };

    let productId = id;
    if (editing) {
      const { error } = await supabase.from("products").update(payload as any).eq("id", id).eq("seller_id", seller.id);
      if (error) { setSaving(false); return toast.error(error.message); }
    } else {
      const { data, error } = await supabase.from("products").insert(payload as any).select("id").single();
      if (error) { setSaving(false); return toast.error(error.message); }
      productId = data.id;
    }

    // sync compatibility rows — a failure here is a partial save, not success
    const { error: delErr } = await supabase.from("product_compatibility").delete().eq("product_id", productId!);
    let compatErr = delErr;
    if (!compatErr && !universal && compat.length) {
      const { error: ce } = await supabase
        .from("product_compatibility")
        .insert(compat.map((device_model_id) => ({ product_id: productId!, device_model_id })));
      compatErr = ce;
    }
    if (compatErr) {
      setSaving(false);
      return toast.error(`Listing saved, but device compatibility could not be updated: ${compatErr.message}. Fix it and save again.`);
    }

    const { data: fresh } = await supabase.from("products").select("status").eq("id", productId!).maybeSingle();
    setSaving(false);
    if (removedByAdmin) toast.success("Changes saved — listing stays removed until an admin restores it");
    else if (fresh?.status === "pending_review") toast.success("Saved — submitted for admin approval");
    else if (fresh?.status === "draft") toast.success("Draft saved");
    else toast.success(editing ? "Product updated and live" : "Product created and live");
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

  const meta = statusMeta(status);

  return (
    <DashboardShell navItems={SUPPLIER_NAV} title={editing ? "Edit product" : "Add product"}>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Button asChild variant="ghost" size="sm"><Link to="/seller/products"><ArrowLeft className="mr-1 h-4 w-4" /> Back</Link></Button>
        {editing && <Badge variant="outline" className={meta.className}>{meta.label}</Badge>}
        <span className="text-xs text-muted-foreground">{removedByAdmin ? "This listing was removed by an admin." : "Verified shops publish instantly; other listings are checked by the platform first."}</span>
      </div>

      {rejection && (
        <Card className="surface-card mb-4 border-destructive/40">
          <CardContent className="p-4 text-sm">
            <strong className="text-destructive">Removed by an admin:</strong> {rejection}
            <div className="mt-1 text-muted-foreground">
              You can save edits, but this listing cannot be republished by you. Email{" "}
              <a className="text-primary underline" href="mailto:support@telecom.bd">support@telecom.bd</a>{" "}
              to ask for a review.
            </div>
          </CardContent>
        </Card>
      )}
      <AiDraftPanel mode="listing" onApply={applyDraft} className="mb-5" />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="surface-card">
          <CardHeader><CardTitle className="text-base">Basics</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div><Label>Title *{aiTag("title")}</Label><Input value={form.title} maxLength={140} onChange={(e) => set("title", e.target.value)} placeholder="iPhone 12 OLED display assembly" /></div>
            <div><Label>Description{aiTag("description")}</Label><Textarea rows={4} maxLength={4000} value={form.description} onChange={(e) => set("description", e.target.value)} /></div>

            <div className="grid grid-cols-2 gap-3">
              <div><Label>Brand{aiTag("brand")}</Label><Input value={form.brand} maxLength={60} onChange={(e) => set("brand", e.target.value)} /></div>
              <div><Label>SKU{aiTag("sku")}</Label><Input value={form.sku} maxLength={60} onChange={(e) => set("sku", e.target.value)} placeholder="Used as the CSV import key" /></div>
            </div>
            <div>
              <Label>Catalog & category *{aiTag("category_id")}</Label>
              <Select value={form.category_id} onValueChange={(v) => set("category_id", v)}>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  {Object.entries(grouped).map(([g, list]) => (
                    <SelectGroup key={g}>
                      <SelectLabel>{GROUP_LABEL[g] ?? g}</SelectLabel>
                      {list.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Quality tier *{aiTag("quality_tier")}</Label>
              <Select value={form.quality_tier} onValueChange={(v) => set("quality_tier", v)}>

                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {QUALITY_TIERS.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card className="surface-card">
          <CardHeader>
            <CardTitle className="text-base">Device compatibility</CardTitle>
            <p className="text-xs text-muted-foreground">Filter by brand, search, or add a whole model range at once.</p>
          </CardHeader>
          <CardContent>
            <CompatibilityPicker
              models={models}
              value={compat}
              onChange={setCompat}
              universal={universal}
              onUniversalChange={(v) => { setUniversal(v); if (v) setCompat([]); }}
            />
          </CardContent>
        </Card>

        <Card className="surface-card">
          <CardHeader><CardTitle className="text-base">Pricing & stock</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-3">
            <div><Label>Your price (BDT) *{aiTag("price_bdt")}</Label><Input type="number" min={1} value={form.price_bdt} onChange={(e) => set("price_bdt", e.target.value)} /></div>
            <div><Label>Compare-at price</Label><Input type="number" min={0} value={form.compare_at_price_bdt} onChange={(e) => set("compare_at_price_bdt", e.target.value)} /></div>
            <div><Label>Stock qty *</Label><Input type="number" min={0} value={form.stock_qty} onChange={(e) => set("stock_qty", e.target.value)} /></div>
            <div><Label>Min order qty *</Label><Input type="number" min={1} value={form.min_order_qty} onChange={(e) => set("min_order_qty", e.target.value)} /></div>
            <div><Label>Weight (g)</Label><Input type="number" min={0} value={form.weight_g} onChange={(e) => set("weight_g", e.target.value)} /></div>
          </CardContent>
        </Card>

        <Card className="surface-card">
          <CardHeader><CardTitle className="text-base">Photos *</CardTitle><p className="text-xs text-muted-foreground">At least one real photo of the actual part is required to publish. Drafts can be saved without one. / প্রকাশের জন্য আসল পণ্যের অন্তত একটি ছবি আবশ্যক।</p></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {images.map((src) => (
                <div key={src} className="relative h-20 w-20 overflow-hidden rounded-md border border-border">
                  <img src={src} alt="Product" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    className="absolute right-0.5 top-0.5 rounded bg-background/80 p-0.5"
                    onClick={() => setImages((i) => i.filter((x) => x !== src))}
                    aria-label="Remove image"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm">
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Upload image
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.currentTarget.value = ""; }}
              />
            </label>
          </CardContent>
        </Card>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {!removedByAdmin && (
          <Button onClick={() => setConfirmOpen(true)} disabled={saving}>
            {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Send className="mr-1 h-4 w-4" />}
            Review & publish
          </Button>
        )}
        <Button variant="outline" onClick={() => save(true)} disabled={saving}>
          <Save className="mr-1 h-4 w-4" /> {removedByAdmin ? "Save changes (stays removed)" : "Save as draft"}
        </Button>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publish this listing?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-1 text-sm">
                <div><strong>{form.title || "(no title)"}</strong></div>
                <div>{cats.find((c) => c.id === form.category_id)?.name ?? "No category"} · {QUALITY_TIERS.find((t) => t.value === form.quality_tier)?.label}</div>
                <div>৳{form.price_bdt || 0} · stock {form.stock_qty || 0} · min order {form.min_order_qty || 1}</div>
                <div>{universal ? "Universal / not model-specific" : `${compat.length} compatible model${compat.length === 1 ? "" : "s"}`}</div>
                <div>{images.length} photo{images.length === 1 ? "" : "s"}</div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Edit</AlertDialogCancel>
            <AlertDialogAction onClick={() => save(false)}>
              Confirm & publish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

    </DashboardShell>
  );
}
