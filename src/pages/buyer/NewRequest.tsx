import { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { AiDraftPanel } from "@/components/AiDraftPanel";
import { TopNav } from "@/components/TopNav";
import { displayModelName } from "@/lib/display";
import { URGENCY_OPTIONS, QUALITY_OPTIONS, BD_DISTRICTS } from "@/lib/types";
import { toast } from "sonner";
import { Loader2, Zap, AlertTriangle, ArrowLeft, Minus, Plus } from "lucide-react";


const schema = z.object({
  part_description: z.string().trim().min(3, "Describe the part").max(500),
  device_model_text: z.string().trim().min(2, "Device model required").max(120),
  device_model_id: z.string().uuid().optional().or(z.literal("")),
  category_id: z.string().uuid().optional().or(z.literal("")),
  part_id: z.string().uuid().optional().or(z.literal("")),
  preferred_quality: z.enum(["oem", "high_copy", "copy"]).optional().or(z.literal("")),
  quantity: z.number().int().min(1, "Quantity must be at least 1").max(10000, "Max 10,000 units"),
  urgency: z.enum(["normal", "urgent", "emergency"]),
  district: z.string().max(60).optional().or(z.literal("")),
  notes: z.string().max(1000).optional().or(z.literal("")),
});

type Category = { id: string; name: string; slug: string };
type DeviceModel = { id: string; brand: string; model_name: string; release_year: number | null };
type Part = { id: string; name: string; category_id: string; quality_tier: string };

export default function NewRequest() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const initialQ = params.get("q") ?? "";

  const [form, setForm] = useState({
    part_description: initialQ,
    device_model_text: "",
    device_model_id: "",
    category_id: "",
    part_id: "",
    preferred_quality: "" as "" | "oem" | "high_copy" | "copy",
    quantity: 1,
    urgency: "normal" as "normal" | "urgent" | "emergency",
    district: "",
    notes: "",
  });
  const [cats, setCats] = useState<Category[]>([]);
  const [models, setModels] = useState<DeviceModel[]>([]);
  const [parts, setParts] = useState<Part[]>([]);
  const [brand, setBrand] = useState("");
  const [manualModel, setManualModel] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [aiFilled, setAiFilled] = useState(false);
  const [lowConf, setLowConf] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);

  const flag = (field: string) => (lowConf.has(field) ? "ring-1 ring-warning/60 rounded-md" : "");
  const clearFlag = (field: string) =>
    setLowConf((s) => {
      if (!s.has(field)) return s;
      const n = new Set(s);
      n.delete(field);
      return n;
    });




  useEffect(() => {
    supabase.from("categories").select("id,name,slug").order("display_order").then(({ data }) => setCats(data ?? []));
    supabase.from("device_models").select("id,brand,model_name,release_year").then(({ data }) => setModels(data ?? []));
    supabase.from("parts").select("id,name,category_id,quality_tier").eq("is_active", true).then(({ data }) => setParts((data as Part[]) ?? []));
  }, []);

  const brands = useMemo(() => Array.from(new Set(models.map((m) => m.brand))).sort(), [models]);
  const brandModels = useMemo(
    () =>
      models
        .filter((m) => m.brand === brand)
        .sort((a, b) => (b.release_year ?? 0) - (a.release_year ?? 0) || a.model_name.localeCompare(b.model_name, undefined, { numeric: true })),
    [models, brand],
  );
  const catParts = useMemo(() => {
    const list = form.category_id ? parts.filter((p) => p.category_id === form.category_id) : parts;
    // de-dupe by name (parts repeat across quality tiers)
    const seen = new Set<string>();
    return list.filter((p) => (seen.has(p.name) ? false : (seen.add(p.name), true))).sort((a, b) => a.name.localeCompare(b.name));
  }, [parts, form.category_id]);

  const setQty = (n: number) => setForm((f) => ({ ...f, quantity: Math.max(1, Math.min(10000, n || 1)) }));

  const applyDraft = (draft: any, files: File[]) => {
    const model = draft.device_model_id ? models.find((m) => m.id === draft.device_model_id) : null;
    if (model) {
      setManualModel(false);
      setBrand(model.brand);
    } else if (draft.device_model_text) {
      setManualModel(true);
    }
    setForm((f) => ({
      ...f,
      part_description: draft.part_description || f.part_description,
      device_model_id: model?.id ?? "",
      device_model_text: model ? displayModelName(model.brand, model.model_name) : draft.device_model_text || f.device_model_text,
      category_id: draft.category_id ?? f.category_id,
      part_id: draft.part_id ?? f.part_id,
      preferred_quality: draft.preferred_quality ?? f.preferred_quality,
      quantity: draft.quantity ?? f.quantity,
    }));
    setAiFilled(true);
    const fc = (draft.field_confidence ?? {}) as Record<string, string>;
    setLowConf(new Set(Object.entries(fc).filter(([, v]) => v !== "high").map(([k]) => k)));
    if (files[0] && !photo) setPhoto(files[0]);

  };

  const review = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.errors[0].message);
      return;
    }
    setConfirmOpen(true);
  };

  const submit = async () => {
    if (!user) return;
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.errors[0].message);
      return;
    }
    setConfirmOpen(false);
    setSubmitting(true);



    const payload = {
      buyer_id: user.id,
      part_description: parsed.data.part_description,
      device_model_text: parsed.data.device_model_text,
      device_model_id: parsed.data.device_model_id || null,
      category_id: parsed.data.category_id || null,
      part_id: parsed.data.part_id || null,
      preferred_quality: (parsed.data.preferred_quality || null) as "oem" | "high_copy" | "copy" | null,
      quantity: parsed.data.quantity,
      urgency: parsed.data.urgency,
      district: parsed.data.district || null,
      notes: parsed.data.notes || null,
      status: "open" as const,
    };
    const { data, error } = await supabase.from("requests").insert(payload).select("id").single();
    if (error) {
      setSubmitting(false);
      toast.error(error.message);
      return;
    }

    if (photo) {
      const ext = photo.name.split(".").pop() || "jpg";
      const path = `${data.id}/photo.${ext}`;
      const up = await supabase.storage.from("request-photos").upload(path, photo, { upsert: true });
      if (!up.error) await supabase.from("requests").update({ photo_url: path }).eq("id", data.id);
    }

    const match = await supabase.functions.invoke("match-suppliers", { body: { request_id: data.id } });
    setSubmitting(false);

    const matched = (match.data as any)?.matched ?? 0;
    if (matched > 0) toast.success(`Request submitted — notified ${matched} suppliers`);
    else toast.success("Request submitted — no matching suppliers yet, we'll notify when one comes online");

    nav(`/buyer/requests/${data.id}`);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <main className="container max-w-2xl flex-1 py-6">
        <Button variant="ghost" size="sm" onClick={() => nav(-1)} className="mb-4">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back
        </Button>
        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold md:text-3xl">Request a part</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick your device, part, quality and quantity. Verified suppliers quote within minutes.
          </p>
        </div>

        <AiDraftPanel mode="request" onApply={applyDraft} className="mb-5" />

        {aiFilled && (
          <p className="mb-3 text-xs text-muted-foreground">
            AI filled the form below · নিচের তথ্য দেখে নিন, ভুল থাকলে ঠিক করুন — তারপর পাঠান।
          </p>
        )}

        <Card className="surface-card border-border/60">
          <CardContent className="pt-6">
            <form onSubmit={review} className="space-y-5">

              {/* Device model */}
              <div className={`space-y-2 rounded-md border border-border p-3 ${flag("device_model_id")}`}>
                <div className="flex items-center justify-between">
                  <Label>Device model *</Label>
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    Type manually
                    <Switch
                      checked={manualModel}
                      onCheckedChange={(v) => {
                        setManualModel(v);
                        setForm((f) => ({ ...f, device_model_id: "", device_model_text: "" }));
                        setBrand("");
                      }}
                      aria-label="Type device model manually"
                    />
                  </label>
                </div>

                {manualModel ? (
                  <Input
                    placeholder="e.g. iPhone 11, Galaxy A52, Redmi Note 12"
                    value={form.device_model_text}
                    onChange={(e) => setForm({ ...form, device_model_text: e.target.value })}
                    maxLength={120}
                  />
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Select
                      value={brand}
                      onValueChange={(v) => {
                        setBrand(v);
                        setForm((f) => ({ ...f, device_model_id: "", device_model_text: "" }));
                      }}
                    >
                      <SelectTrigger><SelectValue placeholder="Brand" /></SelectTrigger>
                      <SelectContent className="max-h-72">
                        {brands.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select
                      value={form.device_model_id}
                      onValueChange={(v) => {
                        const m = models.find((x) => x.id === v);
                        setForm((f) => ({ ...f, device_model_id: v, device_model_text: m ? displayModelName(m.brand, m.model_name) : "" }));
                      }}
                      disabled={!brand}
                    >
                      <SelectTrigger><SelectValue placeholder={brand ? "Model" : "Choose brand first"} /></SelectTrigger>
                      <SelectContent className="max-h-72">
                        {brandModels.map((m) => (
                          <SelectItem key={m.id} value={m.id}>
                            {displayModelName(m.brand, m.model_name)}{m.release_year ? ` (${m.release_year})` : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {/* Category + part */}
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Part category</Label>
                  <Select
                    value={form.category_id}
                    onValueChange={(v) => setForm({ ...form, category_id: v, part_id: "" })}
                  >
                    <SelectTrigger><SelectValue placeholder="Auto-detect" /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Part</Label>
                  <Select
                    value={form.part_id}
                    onValueChange={(v) => {
                      const p = parts.find((x) => x.id === v);
                      setForm((f) => ({
                        ...f,
                        part_id: v,
                        category_id: p?.category_id ?? f.category_id,
                        part_description: p?.name ?? f.part_description,
                      }));
                    }}
                  >
                    <SelectTrigger><SelectValue placeholder="Pick from catalog" /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {catParts.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="part">Part needed *</Label>
                <Input id="part" placeholder="e.g. OLED screen, charging port, battery"
                  className={flag("part_description")}
                  value={form.part_description}
                  onChange={(e) => { clearFlag("part_description"); setForm({ ...form, part_description: e.target.value }); }}
                  maxLength={500} required />
              </div>

              {/* Quality + quantity */}
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Desired quality tier</Label>
                  <Select value={form.preferred_quality} onValueChange={(v: any) => setForm({ ...form, preferred_quality: v })}>
                    <SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger>
                    <SelectContent>
                      {QUALITY_OPTIONS.map((q) => (
                        <SelectItem key={q.value} value={q.value}>{q.label} — {q.desc}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="qty">Quantity *</Label>
                  <div className="flex items-center gap-2">
                    <Button type="button" variant="outline" size="icon" className="h-10 w-10 shrink-0"
                      onClick={() => setQty(form.quantity - 1)} disabled={form.quantity <= 1} aria-label="Decrease quantity">
                      <Minus className="h-4 w-4" />
                    </Button>
                    <Input id="qty" type="number" min={1} max={10000} inputMode="numeric"
                      className={`text-center ${flag("quantity")}`}
                      value={form.quantity}
                      onChange={(e) => setQty(parseInt(e.target.value, 10))} />
                    <Button type="button" variant="outline" size="icon" className="h-10 w-10 shrink-0"
                      onClick={() => setQty(form.quantity + 1)} aria-label="Increase quantity">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">Bulk quantities usually get better per-unit quotes.</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Urgency *</Label>
                <RadioGroup
                  value={form.urgency}
                  onValueChange={(v: any) => setForm({ ...form, urgency: v })}
                  className="grid gap-2 sm:grid-cols-3"
                >
                  {URGENCY_OPTIONS.map((u) => (
                    <label key={u.value}
                      className={`surface-card flex cursor-pointer items-start gap-2 p-3 transition-colors ${
                        form.urgency === u.value ? "border-primary bg-primary/5" : ""
                      }`}>
                      <RadioGroupItem value={u.value} id={`u-${u.value}`} className="mt-0.5" />
                      <div>
                        <div className="flex items-center gap-1.5 text-sm font-medium">
                          {u.value === "emergency" && <AlertTriangle className="h-3.5 w-3.5 text-destructive" />}
                          {u.value === "urgent" && <Zap className="h-3.5 w-3.5 text-warning" />}
                          {u.label}
                        </div>
                        <div className="text-xs text-muted-foreground">{u.eta}</div>
                      </div>
                    </label>
                  ))}
                </RadioGroup>
                {form.urgency !== "normal" && (
                  <p className="text-xs text-muted-foreground">
                    Note: urgency surcharge applies (15–20%) for priority sourcing.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Delivery district</Label>
                <Select value={form.district} onValueChange={(v) => setForm({ ...form, district: v })}>
                  <SelectTrigger><SelectValue placeholder="Optional — helps with local supplier matching" /></SelectTrigger>
                  <SelectContent className="max-h-72">
                    {BD_DISTRICTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="notes">Notes (optional)</Label>
                <Textarea id="notes" rows={3} maxLength={1000}
                  placeholder="IC numbers, color, exact part code, etc."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="photo">Photo (optional)</Label>
                <Input id="photo" type="file" accept="image/*"
                  onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
                {photo && <p className="text-xs text-muted-foreground">{photo.name} ({Math.round(photo.size/1024)} KB)</p>}
              </div>

              <div className="flex items-center justify-between rounded-md border border-border bg-secondary/30 p-3 text-xs text-muted-foreground">
                <span>Free to request. No payment until you accept a quote.</span>
                <Badge variant="secondary" className="border-primary/30 bg-primary/10 text-primary-glow">No spam</Badge>
              </div>

              <Button type="submit" className="w-full bg-gradient-primary shadow-glow" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Review & send request
              </Button>
            </form>
          </CardContent>
        </Card>

        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Send this request? · রিকোয়েস্ট পাঠাবেন?</AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-1 text-sm">
                  <div><strong>{form.device_model_text || "(no device)"}</strong> — {form.part_description}</div>
                  <div>
                    Quality: {QUALITY_OPTIONS.find((q) => q.value === form.preferred_quality)?.label ?? "Any"} · Qty: {form.quantity} · Urgency: {form.urgency}
                  </div>
                  <div>{form.district ? `Deliver to ${form.district}` : "No district set"}{photo ? " · 1 photo attached" : ""}</div>
                  <div className="text-muted-foreground">Free to send. Suppliers get notified instantly.</div>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Edit</AlertDialogCancel>
              <AlertDialogAction onClick={submit}>Confirm & send</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>

    </div>
  );
}
