import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { TopNav } from "@/components/TopNav";
import { URGENCY_OPTIONS, QUALITY_OPTIONS, BD_DISTRICTS } from "@/lib/types";
import { toast } from "sonner";
import { Loader2, Zap, AlertTriangle, ArrowLeft } from "lucide-react";

const schema = z.object({
  part_description: z.string().trim().min(3, "Describe the part").max(500),
  device_model_text: z.string().trim().min(2, "Device required").max(120),
  category_id: z.string().uuid().optional().or(z.literal("")),
  preferred_quality: z.enum(["oem", "high_copy", "copy"]).optional(),
  urgency: z.enum(["normal", "urgent", "emergency"]),
  district: z.string().max(60).optional().or(z.literal("")),
  notes: z.string().max(1000).optional().or(z.literal("")),
});

type Category = { id: string; name: string; slug: string };

export default function NewRequest() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const initialQ = params.get("q") ?? "";

  const [form, setForm] = useState({
    part_description: initialQ,
    device_model_text: "",
    category_id: "",
    preferred_quality: "" as "" | "oem" | "high_copy" | "copy",
    urgency: "normal" as "normal" | "urgent" | "emergency",
    district: "",
    notes: "",
  });
  const [cats, setCats] = useState<Category[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);

  useEffect(() => {
    supabase.from("categories").select("id,name,slug").order("display_order").then(({ data }) => {
      setCats(data ?? []);
    });
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.errors[0].message);
      return;
    }
    setSubmitting(true);
    const payload = {
      buyer_id: user.id,
      part_description: parsed.data.part_description,
      device_model_text: parsed.data.device_model_text,
      category_id: parsed.data.category_id || null,
      preferred_quality: parsed.data.preferred_quality || null,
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

    // Optional photo upload (path: {request_id}/{filename})
    if (photo) {
      const ext = photo.name.split(".").pop() || "jpg";
      const path = `${data.id}/photo.${ext}`;
      const up = await supabase.storage.from("request-photos").upload(path, photo, { upsert: true });
      if (!up.error) {
        await supabase.from("requests").update({ photo_url: path }).eq("id", data.id);
      }
    }

    // Trigger supplier matching (non-blocking for navigation)
    const match = await supabase.functions.invoke("match-suppliers", {
      body: { request_id: data.id },
    });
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
            Submit once. Verified suppliers will quote you within minutes.
          </p>
        </div>

        <Card className="surface-card border-border/60">
          <CardContent className="pt-6">
            <form onSubmit={submit} className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="device">Device model *</Label>
                <Input id="device" placeholder="e.g. iPhone 11, Galaxy A52, Redmi Note 12"
                  value={form.device_model_text}
                  onChange={(e) => setForm({ ...form, device_model_text: e.target.value })}
                  maxLength={120} required />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="part">Part needed *</Label>
                <Input id="part" placeholder="e.g. OLED screen, charging port, battery"
                  value={form.part_description}
                  onChange={(e) => setForm({ ...form, part_description: e.target.value })}
                  maxLength={500} required />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Auto-detect" /></SelectTrigger>
                    <SelectContent>
                      {cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Quality preference</Label>
                  <Select value={form.preferred_quality} onValueChange={(v: any) => setForm({ ...form, preferred_quality: v })}>
                    <SelectTrigger><SelectValue placeholder="Any" /></SelectTrigger>
                    <SelectContent>
                      {QUALITY_OPTIONS.map((q) => (
                        <SelectItem key={q.value} value={q.value}>{q.label} — {q.desc}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
                  <SelectContent>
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
                <Badge variant="secondary" className="border-primary/30 bg-primary/10 text-primary">No spam</Badge>
              </div>

              <Button type="submit" className="w-full bg-gradient-primary shadow-glow" disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Submit request
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
