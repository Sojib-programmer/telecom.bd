import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { TopNav } from "@/components/TopNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { BD_DISTRICTS } from "@/lib/types";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const CATEGORIES = ["screens", "batteries", "charging", "back-panels", "cameras", "motherboard"];

const schema = z.object({
  business_name: z.string().trim().min(2).max(120),
  contact_phone: z.string().trim().min(8).max(30),
  whatsapp_number: z.string().trim().max(30).optional().or(z.literal("")),
  district: z.string().min(1),
  address: z.string().max(500).optional().or(z.literal("")),
  categories_supplied: z.array(z.string()).min(1, "Pick at least one category"),
});

export default function SupplierOnboarding() {
  const { user, refreshRoles } = useAuth();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    business_name: "", contact_phone: "", whatsapp_number: "",
    district: "", address: "", categories_supplied: [] as string[],
  });
  const [nidFile, setNidFile] = useState<File | null>(null);
  const [licenseFile, setLicenseFile] = useState<File | null>(null);

  const toggle = (slug: string) => {
    setForm((f) => ({
      ...f,
      categories_supplied: f.categories_supplied.includes(slug)
        ? f.categories_supplied.filter((s) => s !== slug)
        : [...f.categories_supplied, slug],
    }));
  };

  const uploadDoc = async (file: File, kind: "nid" | "license") => {
    if (!user) return null;
    const ext = file.name.split(".").pop() || "pdf";
    const path = `${user.id}/${kind}.${ext}`;
    const { error } = await supabase.storage.from("supplier-docs").upload(path, file, { upsert: true });
    if (error) { toast.error(`${kind} upload failed: ${error.message}`); return null; }
    return path;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const parsed = schema.safeParse(form);
    if (!parsed.success) { toast.error(parsed.error.errors[0].message); return; }
    setBusy(true);

    const nidPath = nidFile ? await uploadDoc(nidFile, "nid") : null;
    const licensePath = licenseFile ? await uploadDoc(licenseFile, "license") : null;

    const { error } = await supabase.from("suppliers").insert({
      user_id: user.id,
      business_name: parsed.data.business_name,
      contact_phone: parsed.data.contact_phone,
      whatsapp_number: parsed.data.whatsapp_number || null,
      district: parsed.data.district,
      address: parsed.data.address || null,
      categories_supplied: parsed.data.categories_supplied,
      nid_url: nidPath,
      trade_license_url: licensePath,
      approval_status: "pending",
    });

    if (error) { toast.error(error.message); setBusy(false); return; }

    toast.success("Application submitted — awaiting admin review");
    await refreshRoles();
    nav("/supplier");
    setBusy(false);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <main className="container max-w-2xl py-8">
        <h1 className="font-display text-2xl font-bold md:text-3xl">Become a supplier</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tell us about your business. Admin reviews within 24 hours.
        </p>

        <Card className="surface-card mt-6">
          <CardHeader><CardTitle>Business profile</CardTitle><CardDescription>This information is shown to verified buyers.</CardDescription></CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-4">
              <Field label="Business name *" value={form.business_name} onChange={(v) => setForm({ ...form, business_name: v })} max={120} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Contact phone *" type="tel" value={form.contact_phone} onChange={(v) => setForm({ ...form, contact_phone: v })} max={30} />
                <Field label="WhatsApp (optional)" type="tel" value={form.whatsapp_number} onChange={(v) => setForm({ ...form, whatsapp_number: v })} max={30} />
              </div>
              <div className="space-y-1.5">
                <Label>District *</Label>
                <Select value={form.district} onValueChange={(v) => setForm({ ...form, district: v })}>
                  <SelectTrigger><SelectValue placeholder="Select district" /></SelectTrigger>
                  <SelectContent>{BD_DISTRICTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Shop address</Label>
                <Textarea rows={2} maxLength={500} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Categories you supply *</Label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {CATEGORIES.map((slug) => (
                    <label key={slug} className="flex cursor-pointer items-center gap-2 rounded-md border border-border bg-secondary/30 p-2 text-sm">
                      <Checkbox checked={form.categories_supplied.includes(slug)} onCheckedChange={() => toggle(slug)} />
                      <span className="capitalize">{slug.replace("-", " ")}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="nid">NID (front + back, scan/photo)</Label>
                  <Input id="nid" type="file" accept="image/*,application/pdf"
                    onChange={(e) => setNidFile(e.target.files?.[0] ?? null)} />
                  {nidFile && <p className="text-xs text-muted-foreground">{nidFile.name}</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="license">Trade license (optional)</Label>
                  <Input id="license" type="file" accept="image/*,application/pdf"
                    onChange={(e) => setLicenseFile(e.target.files?.[0] ?? null)} />
                  {licenseFile && <p className="text-xs text-muted-foreground">{licenseFile.name}</p>}
                </div>
              </div>
              <p className="text-xs text-muted-foreground">Documents are private — only admin reviewers can see them.</p>

              <Button type="submit" disabled={busy} className="w-full bg-gradient-primary shadow-glow">
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Submit application
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", max }: { label: string; value: string; onChange: (v: string) => void; type?: string; max?: number }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input type={type} value={value} onChange={(e) => onChange(e.target.value)} maxLength={max} />
    </div>
  );
}
