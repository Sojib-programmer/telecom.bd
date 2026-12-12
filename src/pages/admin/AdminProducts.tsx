import { ProductImage } from "@/components/ProductImage";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardShell } from "@/components/DashboardShell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatBDT, timeAgo } from "@/lib/format";
import { statusMeta, QUALITY_TIERS } from "@/lib/productStatus";
import { toast } from "sonner";
import { Loader2, Package, Check, X, Plus, Pencil, Trash2 } from "lucide-react";

const TABS = [
  { key: "pending_review", label: "Pending" },
  { key: "active", label: "Approved" },
  { key: "rejected", label: "Rejected" },
  { key: "archived", label: "Deactivated" },
  { key: "no_photo", label: "No photo" },
  { key: "all", label: "All" },
];

const emptyForm = {
  id: "",
  title: "",
  seller_id: "",
  category_id: "",
  brand: "",
  quality_tier: "oem",
  price_bdt: "",
  compare_at_price_bdt: "",
  stock_qty: "1",
  min_order_qty: "1",
  description: "",
  image: "",
  extraImages: [] as string[],
  status: "active",
};

export default function AdminProducts() {
  const [rows, setRows] = useState<any[]>([]);
  const [sellers, setSellers] = useState<any[]>([]);
  const [cats, setCats] = useState<any[]>([]);
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [rejectFor, setRejectFor] = useState<any>(null);
  const [reason, setReason] = useState("");
  const [form, setForm] = useState<typeof emptyForm | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [{ data }, sup, { data: c }] = await Promise.all([
      supabase
        .from("products")
        .select("*,suppliers(business_name,is_verified),categories(name)")
        .order("created_at", { ascending: false })
        .limit(300),
      supabase.rpc("admin_list_suppliers" as any),
      supabase.from("categories").select("id,name,category_group").order("display_order"),
    ]);
    setRows(data ?? []);
    setSellers(((sup.data as any[]) ?? []).filter((s) => s.approval_status === "approved"));
    setCats((c as any[]) ?? []);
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

  const remove = async (p: any) => {
    if (!confirm(`Delete "${p.title}"? This cannot be undone.`)) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) return toast.error(error.message.includes("foreign key") ? "This listing is on an order — deactivate it instead" : error.message);
    toast.success("Listing deleted");
    load();
  };

  const openNew = () => setForm({ ...emptyForm, seller_id: sellers[0]?.id ?? "", category_id: cats[0]?.id ?? "" });
  const openEdit = (p: any) => setForm({
    id: p.id,
    title: p.title ?? "",
    seller_id: p.seller_id ?? "",
    category_id: p.category_id ?? "",
    brand: p.brand ?? "",
    quality_tier: p.quality_tier ?? "oem",
    price_bdt: String(p.price_bdt ?? ""),
    compare_at_price_bdt: p.compare_at_price_bdt ? String(p.compare_at_price_bdt) : "",
    stock_qty: String(p.stock_qty ?? 0),
    min_order_qty: String(p.min_order_qty ?? 1),
    description: p.description ?? "",
    image: p.images?.[0] ?? "",
    extraImages: Array.isArray(p.images) ? p.images.slice(1) : [],
    status: p.status ?? "active",
  });

  const save = async () => {
    if (!form) return;
    if (form.title.trim().length < 3) return toast.error("Give the listing a title");
    if (!form.seller_id) return toast.error("Pick the seller shop");
    if (!(Number(form.price_bdt) > 0)) return toast.error("Price must be above zero");
    if (form.status === "active" && !form.image.trim() && form.extraImages.length === 0)
      return toast.error("Add at least one real product photo before making this listing live. / লাইভ করার আগে অন্তত একটি আসল পণ্যের ছবি যোগ করুন।");
    const payload: any = {
      title: form.title.trim(),
      seller_id: form.seller_id,
      category_id: form.category_id || null,
      brand: form.brand.trim() || null,
      quality_tier: form.quality_tier,
      price_bdt: Number(form.price_bdt),
      compare_at_price_bdt: form.compare_at_price_bdt ? Number(form.compare_at_price_bdt) : null,
      stock_qty: Number(form.stock_qty) || 0,
      min_order_qty: Math.max(1, Number(form.min_order_qty) || 1),
      description: form.description.trim() || null,
      // Keep every existing photo: the field edits the first one only.
      images: [...(form.image.trim() ? [form.image.trim()] : []), ...form.extraImages],
      status: form.status,
    };
    setSaving(true);
    const { error } = form.id
      ? await supabase.from("products").update(payload).eq("id", form.id)
      : await supabase.from("products").insert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(form.id ? "Listing updated" : "Listing added");
    setForm(null);
    load();
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: rows.length, no_photo: rows.filter((r) => !r.images?.length).length };
    for (const r of rows) c[r.status] = (c[r.status] ?? 0) + 1;
    return c;
  }, [rows]);

  const filtered = rows.filter(
    (r) => (tab === "all" || (tab === "no_photo" ? !r.images?.length : r.status === tab)) && r.title.toLowerCase().includes(q.toLowerCase()),
  );

  if (loading) return <DashboardShell title="Listings"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></DashboardShell>;

  return (
    <DashboardShell
      title="Listings"
      subtitle="Add, edit, approve or remove anything sold on the site"
      actions={<Button onClick={openNew}><Plus className="mr-1 h-4 w-4" /> New listing</Button>}
    >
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
                    <ProductImage src={p.images?.[0]} alt={p.title} className="h-full w-full object-cover" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{p.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {p.suppliers?.business_name ?? "—"} · {p.categories?.name ?? "—"} · {formatBDT(p.price_bdt)} · stock {p.stock_qty} · {timeAgo(p.created_at)}
                    </div>
                    {p.rejection_reason && <div className="mt-1 text-xs text-destructive">Reason: {p.rejection_reason}</div>}
                  </div>
                  <Badge variant="outline" className={meta.className}>{meta.label}</Badge>
                  {!p.images?.length && <Badge variant="destructive">No photo</Badge>}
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
                  <Button size="sm" variant="outline" onClick={() => openEdit(p)}><Pencil className="mr-1 h-3.5 w-3.5" /> Edit</Button>
                  <Button size="sm" variant="outline" onClick={() => remove(p)}><Trash2 className="mr-1 h-3.5 w-3.5" /> Delete</Button>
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

      <Dialog open={Boolean(form)} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{form?.id ? "Edit listing" : "New listing"}</DialogTitle></DialogHeader>
          {form && (
            <div className="space-y-3">
              <div>
                <Label htmlFor="p-title">Title</Label>
                <Input id="p-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={140} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Seller shop</Label>
                  <Select value={form.seller_id} onValueChange={(v) => setForm({ ...form, seller_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Pick a shop" /></SelectTrigger>
                    <SelectContent>
                      {sellers.map((s) => <SelectItem key={s.id} value={s.id}>{s.business_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Category</Label>
                  <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Pick a category" /></SelectTrigger>
                    <SelectContent>
                      {cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="p-price">Price (৳)</Label>
                  <Input id="p-price" type="number" value={form.price_bdt} onChange={(e) => setForm({ ...form, price_bdt: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="p-compare">Was price (৳, optional)</Label>
                  <Input id="p-compare" type="number" value={form.compare_at_price_bdt} onChange={(e) => setForm({ ...form, compare_at_price_bdt: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="p-stock">Stock</Label>
                  <Input id="p-stock" type="number" value={form.stock_qty} onChange={(e) => setForm({ ...form, stock_qty: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="p-min">Minimum order</Label>
                  <Input id="p-min" type="number" value={form.min_order_qty} onChange={(e) => setForm({ ...form, min_order_qty: e.target.value })} />
                </div>
                <div>
                  <Label htmlFor="p-brand">Brand</Label>
                  <Input id="p-brand" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} maxLength={40} />
                </div>
                <div>
                  <Label>Quality</Label>
                  <Select value={form.quality_tier} onValueChange={(v) => setForm({ ...form, quality_tier: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {QUALITY_TIERS.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="p-img">Photo address (first photo)</Label>
                <Input id="p-img" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="/products/example.jpg" />
                {form.extraImages.length > 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {form.extraImages.length} more photo{form.extraImages.length === 1 ? "" : "s"} on this listing will be kept as-is.
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="p-desc">Description</Label>
                <Textarea id="p-desc" rows={4} maxLength={2000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div>
                <Label>Visibility</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Live in the shop</SelectItem>
                    <SelectItem value="archived">Hidden</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>Cancel</Button>
            <Button onClick={save} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
