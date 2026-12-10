import { useEffect, useMemo, useState } from "react";
import { useNavigate, Link, Navigate } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { TopNav } from "@/components/TopNav";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { BD_DISTRICTS } from "@/lib/types";
import { toast } from "sonner";
import { Check, Loader2, Store, Upload, X } from "lucide-react";

const GROUP_LABELS: Record<string, string> = {
  smartphones: "Smartphones",
  handsets: "Handsets & accessories",
  parts: "Repair parts",
};

const slugify = (v: string) =>
  v.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);

const step1 = z.object({
  business_name: z.string().trim().min(2, "Shop name must be at least 2 characters").max(120),
  slug: z.string().trim().min(3, "Shop address must be at least 3 characters").max(48)
    .regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers and dashes only"),
  contact_phone: z.string().trim().min(8, "Enter a valid phone number").max(30),
  whatsapp_number: z.string().trim().max(30).optional().or(z.literal("")),
  district: z.string().min(1, "Choose your district"),
  address: z.string().max(500).optional().or(z.literal("")),
  description: z.string().max(400).optional().or(z.literal("")),
});

export default function SupplierOnboarding() {
  const { user, refreshRoles } = useAuth();
  const nav = useNavigate();

  const [checking, setChecking] = useState(true);
  const [existing, setExisting] = useState(false);
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [cats, setCats] = useState<{ id: string; slug: string; name: string; category_group: string }[]>([]);
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugState, setSlugState] = useState<"idle" | "checking" | "free" | "taken">("idle");

  const [form, setForm] = useState({
    business_name: "", slug: "", contact_phone: "", whatsapp_number: "",
    district: "", address: "", description: "", categories_supplied: [] as string[],
  });
  const [nidFile, setNidFile] = useState<File | null>(null);
  const [nidBackFile, setNidBackFile] = useState<File | null>(null);
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: mine }, { data: categories }] = await Promise.all([
        supabase.from("suppliers").select("id").eq("user_id", user.id).maybeSingle(),
        supabase.from("categories").select("id,slug,name,category_group").order("display_order"),
      ]);
      setExisting(!!mine);
      setCats((categories as any[]) ?? []);
      setChecking(false);
    })();
  }, [user]);

  // Suggest a shop address from the shop name until the seller edits it.
  useEffect(() => {
    if (slugTouched) return;
    setForm((f) => ({ ...f, slug: slugify(f.business_name) }));
  }, [form.business_name, slugTouched]);

  useEffect(() => {
    const s = form.slug;
    if (s.length < 3) { setSlugState("idle"); return; }
    setSlugState("checking");
    const t = setTimeout(async () => {
      const { data, error } = await supabase.rpc("shop_slug_available" as any, { _slug: s });
      setSlugState(error ? "idle" : data ? "free" : "taken");
    }, 400);
    return () => clearTimeout(t);
  }, [form.slug]);

  const grouped = useMemo(() => {
    const g: Record<string, typeof cats> = {};
    for (const c of cats) (g[c.category_group ?? "parts"] ??= []).push(c);
    return g;
  }, [cats]);

  const toggle = (slug: string) =>
    setForm((f) => ({
      ...f,
      categories_supplied: f.categories_supplied.includes(slug)
        ? f.categories_supplied.filter((s) => s !== slug)
        : [...f.categories_supplied, slug],
    }));

  const uploadPrivate = async (file: File, kind: "nid" | "nid-back" | "license") => {
    const ext = (file.name.split(".").pop() || "pdf").toLowerCase();
    const path = `${user!.id}/${kind}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("supplier-docs").upload(path, file, { upsert: true });
    if (error) { toast.error(`${kind === "license" ? "Trade licence" : kind === "nid-back" ? "NID back" : "NID"} upload failed: ${error.message}`); return null; }
    return path;
  };

  const uploadPublicImage = async (file: File, kind: "logo" | "banner") => {
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${user!.id}/shop-${kind}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("product-images").upload(path, file, { upsert: true });
    if (error) { toast.error(`${kind} upload failed: ${error.message}`); return null; }
    const { data, error: urlErr } = await supabase.storage.from("product-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
    if (urlErr || !data?.signedUrl) { toast.error(`${kind} upload failed: ${urlErr?.message ?? "could not create image link"}`); return null; }
    return data.signedUrl;
  };

  const next = () => {
    if (step === 1) {
      const parsed = step1.safeParse(form);
      if (!parsed.success) return toast.error(parsed.error.errors[0].message);
      if (slugState === "taken") return toast.error("That shop address is already taken");
      setStep(2);
      return;
    }
    if (step === 2) {
      if (form.categories_supplied.length === 0) return toast.error("Pick at least one category");
      setStep(3);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!nidFile) return toast.error("Upload your NID so we can verify your shop");
    setBusy(true);
    try {
      const tooBig = [nidFile, nidBackFile, licenseFile, logoFile, bannerFile].find((f) => f && f.size > 10 * 1024 * 1024);
      if (tooBig) { toast.error(`${tooBig.name} is larger than 10 MB`); return; }
      const [nidPath, nidBackPath, licensePath, logoUrl, bannerUrl] = await Promise.all([
        uploadPrivate(nidFile, "nid"),
        nidBackFile ? uploadPrivate(nidBackFile, "nid-back") : Promise.resolve(null),
        licenseFile ? uploadPrivate(licenseFile, "license") : Promise.resolve(null),
        logoFile ? uploadPublicImage(logoFile, "logo") : Promise.resolve(null),
        bannerFile ? uploadPublicImage(bannerFile, "banner") : Promise.resolve(null),
      ]);
      if (!nidPath) { setBusy(false); return; }
      // Optional files the seller chose must not fail silently: stop before
      // creating the shop so they can retry or remove the file.
      const failedOptional = [
        nidBackFile && !nidBackPath ? "NID back" : null,
        licenseFile && !licensePath ? "trade licence" : null,
        logoFile && !logoUrl ? "logo" : null,
        bannerFile && !bannerUrl ? "cover image" : null,
      ].filter(Boolean);
      if (failedOptional.length) {
        toast.error(`Shop not created — these uploads failed: ${failedOptional.join(", ")}. Retry, or remove the file(s) and continue without them.`);
        setBusy(false);
        return;
      }

      const { error } = await supabase.rpc("create_supplier_application" as any, {
        _business_name: form.business_name,
        _slug: form.slug,
        _contact_phone: form.contact_phone,
        _whatsapp: form.whatsapp_number,
        _district: form.district,
        _address: form.address,
        _description: form.description,
        _categories: form.categories_supplied,
        _nid_url: nidPath,
        _trade_license_url: licensePath,
        _logo_url: logoUrl,
        _banner_url: bannerUrl,
      });
      if (error) { toast.error(error.message); setBusy(false); return; }
      let backErr: any = null;
      if (nidBackPath) {
        ({ error: backErr } = await supabase.from("suppliers").update({ nid_back_url: nidBackPath } as any).eq("user_id", user.id));
      }

      if (backErr) toast.warning(`Your shop is live, but the NID back could not be attached: ${backErr.message}. Add it in Shop settings.`);
      else toast.success("Your shop is live — start listing products");
      await refreshRoles();
      nav("/supplier");
    } finally {
      setBusy(false);
    }
  };

  if (checking) {
    return (
      <div className="flex min-h-screen flex-col">
        <TopNav />
        <div className="flex flex-1 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      </div>
    );
  }
  if (existing) return <Navigate to="/supplier" replace />;

  return (
    <div className="flex min-h-screen flex-col">
      <Seo
        title="Open a shop on Telecom.bd — sell phones & repair parts"
        description="Register your shop on Telecom.bd in three steps: shop details, what you sell, and ID verification. Get your own public shop page and start listing stock."
        path="/supplier/onboarding"
      />
      <TopNav />
      <main className="container max-w-2xl py-8">
        <h1 className="font-display text-2xl font-bold md:text-3xl">Open your shop</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Three short steps. You get your own shop page and can start listing stock right away — your shop and listings go live instantly. Upload your ID to earn the Verified badge.
        </p>

        <div className="mt-6 flex items-center gap-2">
          {[1, 2, 3].map((n) => (
            <div key={n} className="flex flex-1 items-center gap-2">
              <div
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                  step > n ? "bg-primary text-primary-foreground" : step === n ? "border-2 border-primary text-primary" : "border border-border text-muted-foreground"
                }`}
              >
                {step > n ? <Check className="h-3.5 w-3.5" /> : n}
              </div>
              <span className={`text-xs ${step === n ? "font-medium" : "text-muted-foreground"}`}>
                {n === 1 ? "Shop details" : n === 2 ? "What you sell" : "Verification"}
              </span>
            </div>
          ))}
        </div>

        <Card className="surface-card mt-5">
          <CardHeader>
            <CardTitle>
              {step === 1 ? "Shop details" : step === 2 ? "What you sell" : "Verification & shop look"}
            </CardTitle>
            <CardDescription>
              {step === 1
                ? "Buyers see this on your public shop page."
                : step === 2
                ? "Pick every catalog you stock — this controls where your listings appear."
                : "Your ID stays private. Only our team can open it — it earns your Verified badge."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                // Enter advances the step; only the final step submits.
                if (step < 3) { e.preventDefault(); next(); }
                else void submit(e);
              }}
              className="space-y-4"
            >
              {step === 1 && (
                <>
                  <Field label="Shop name *" value={form.business_name} onChange={(v) => setForm({ ...form, business_name: v })} max={120} />

                  <div className="space-y-1.5">
                    <Label htmlFor="slug">Shop web address *</Label>
                    <div className="flex items-center rounded-md border border-border bg-secondary/30 pl-3">
                      <span className="shrink-0 text-xs text-muted-foreground">telecom.bd/shop/seller/</span>
                      <Input
                        id="slug"
                        className="border-0 bg-transparent focus-visible:ring-0"
                        value={form.slug}
                        maxLength={48}
                        onChange={(e) => { setSlugTouched(true); setForm({ ...form, slug: slugify(e.target.value) }); }}
                      />
                      {slugState === "checking" && <Loader2 className="mr-3 h-4 w-4 animate-spin text-muted-foreground" />}
                      {slugState === "free" && <Check className="mr-3 h-4 w-4 text-primary" />}
                      {slugState === "taken" && <X className="mr-3 h-4 w-4 text-destructive" />}
                    </div>
                    {slugState === "taken" && <p className="text-xs text-destructive">That address is taken — try another.</p>}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Contact phone *" type="tel" value={form.contact_phone} onChange={(v) => setForm({ ...form, contact_phone: v })} max={30} />
                    <Field label="WhatsApp (optional)" type="tel" value={form.whatsapp_number} onChange={(v) => setForm({ ...form, whatsapp_number: v })} max={30} />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="district">District *</Label>
                    <Select value={form.district} onValueChange={(v) => setForm({ ...form, district: v })}>
                      <SelectTrigger id="district"><SelectValue placeholder="Select district" /></SelectTrigger>
                      <SelectContent>{BD_DISTRICTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="address">Shop address</Label>
                    <Textarea id="address" rows={2} maxLength={500} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="desc">About your shop</Label>
                    <Textarea
                      id="desc" rows={3} maxLength={400} value={form.description}
                      placeholder="e.g. Wholesale display and battery supplier in Rajshahi since 2016. Same-day dispatch."
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                    />
                    <p className="text-xs text-muted-foreground">{form.description.length}/400 — shown on your shop page.</p>
                  </div>
                </>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  {Object.keys(GROUP_LABELS).map((g) =>
                    grouped[g]?.length ? (
                      <div key={g} className="space-y-2">
                        <Label>{GROUP_LABELS[g]}</Label>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {grouped[g].map((c) => (
                            <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded-md border border-border bg-secondary/30 p-2 text-sm">
                              <Checkbox checked={form.categories_supplied.includes(c.slug)} onCheckedChange={() => toggle(c.slug)} />
                              <span>{c.name}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ) : null,
                  )}
                  {form.categories_supplied.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {form.categories_supplied.map((s) => (
                        <Badge key={s} variant="secondary" className="capitalize">{s.replace(/-/g, " ")}</Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {step === 3 && (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FileField id="nid" label="NID front *" file={nidFile} onFile={setNidFile} accept="image/jpeg,image/png,image/webp,application/pdf" />
                    <FileField id="nid-back" label="NID back (recommended)" file={nidBackFile} onFile={setNidBackFile} accept="image/jpeg,image/png,image/webp,application/pdf" />
                    <FileField id="license" label="Trade licence (optional)" file={licenseFile} onFile={setLicenseFile} accept="image/*,application/pdf" />
                  </div>
                  <p className="text-xs text-muted-foreground">Documents are private — only admin reviewers can see them.</p>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <FileField id="logo" label="Shop logo (optional)" file={logoFile} onFile={setLogoFile} accept="image/*" />
                    <FileField id="banner" label="Shop cover image (optional)" file={bannerFile} onFile={setBannerFile} accept="image/*" />
                  </div>

                  <div className="rounded-md border border-border bg-secondary/30 p-3 text-sm">
                    <div className="flex items-center gap-2 font-medium"><Store className="h-4 w-4 text-primary" /> {form.business_name || "Your shop"}</div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      telecom.bd/shop/seller/{form.slug || "your-shop"} · {form.district || "—"} · {form.categories_supplied.length} categories
                    </div>
                  </div>
                </>
              )}

              <div className="flex gap-2 pt-2">
                {step > 1 && (
                  <Button type="button" variant="outline" onClick={() => setStep(step - 1)} disabled={busy}>Back</Button>
                )}
                {step < 3 ? (
                  <Button type="button" className="flex-1 bg-gradient-primary shadow-glow" onClick={next}>Continue</Button>
                ) : (
                  <Button type="submit" disabled={busy} className="flex-1 bg-gradient-primary shadow-glow">
                    {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Create my shop
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Already selling? <Link to="/supplier" className="text-primary underline">Go to your dashboard</Link>
        </p>
      </main>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", max }: { label: string; value: string; onChange: (v: string) => void; type?: string; max?: number }) {
  const id = label.toLowerCase().replace(/[^a-z]+/g, "-");
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function FileField({ id, label, file, onFile, accept }: { id: string; label: string; file: File | null; onFile: (f: File | null) => void; accept: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="file" accept={accept} onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
      {file && (
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <Upload className="h-3 w-3" /> {file.name}
        </p>
      )}
    </div>
  );
}
