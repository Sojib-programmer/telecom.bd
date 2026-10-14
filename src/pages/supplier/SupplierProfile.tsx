import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { SUPPLIER_NAV } from "./SupplierHome";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/StatusBadge";
import { toast } from "sonner";
import { Loader2, ExternalLink, ShieldCheck } from "lucide-react";

const BD_PHONE = /^(\+?880|0)1[3-9]\d{8}$/;

export default function SupplierProfile() {
  const { user } = useAuth();
  const [s, setS] = useState<any | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [slugOk, setSlugOk] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase.rpc("my_supplier_profile" as any).maybeSingle().then(({ data }: any) => {
      setS(data);
      if (data) setForm({
        business_name: data.business_name ?? "", slug: data.slug ?? "", contact_phone: data.contact_phone ?? "",
        whatsapp_number: data.whatsapp_number ?? "", district: data.district ?? "", address: data.address ?? "",
        description: data.description ?? "", payout_method: data.payout_method ?? "",
        payout_account: data.payout_details?.account ?? "", logo_url: data.logo_url ?? "", banner_url: data.banner_url ?? "",
      });
    });
  }, [user]);

  useEffect(() => {
    if (!s || form.slug === s.slug) { setSlugOk(null); return; }
    const t = setTimeout(async () => {
      const { data } = await supabase.rpc("shop_slug_available" as any, { _slug: form.slug });
      setSlugOk(!!data);
    }, 400);
    return () => clearTimeout(t);
  }, [form.slug, s]);

  const set = (k: string) => (e: any) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const upload = async (key: "logo_url" | "banner_url", file?: File) => {
    if (!file || !user) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("Max 5 MB");
    setUploading(key);
    const path = `${user.id}/shop/${key}-${Date.now()}.${file.name.split(".").pop()}`;
    const { error } = await supabase.storage.from("product-images").upload(path, file, { upsert: true });
    if (error) { setUploading(null); return toast.error(error.message); }
    const { data } = await supabase.storage.from("product-images").createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
    setUploading(null);
    if (data?.signedUrl) setForm((f) => ({ ...f, [key]: data.signedUrl }));
  };

  const save = async () => {
    if (form.business_name.trim().length < 2) return toast.error("Shop name is required");
    if (!BD_PHONE.test(form.contact_phone.replace(/[\s-]/g, ""))) return toast.error("Enter a valid Bangladesh phone number");
    if (!/^[a-z0-9-]{3,}$/.test(form.slug)) return toast.error("Shop address: 3+ lowercase letters, numbers or dashes");
    if (slugOk === false) return toast.error("That shop address is taken");
    setSaving(true);
    const { error } = await supabase.from("suppliers").update({
      business_name: form.business_name.trim(), slug: form.slug, contact_phone: form.contact_phone.trim(),
      whatsapp_number: form.whatsapp_number.trim() || null, district: form.district.trim(),
      address: form.address.trim() || null, description: form.description.trim() || null,
      payout_method: form.payout_method.trim() || null,
      payout_details: form.payout_account.trim() ? { account: form.payout_account.trim() } : null,
      logo_url: form.logo_url || null, banner_url: form.banner_url || null,
    } as any).eq("id", s.id);
    setSaving(false);
    if (error) return toast.error(error.message.includes("unique") ? "That shop address is taken" : error.message);
    setS({ ...s, ...form });
    toast.success("Shop updated");
  };

  if (!s) return <DashboardShell navItems={SUPPLIER_NAV} title="Shop settings"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></DashboardShell>;

  return (
    <DashboardShell navItems={SUPPLIER_NAV} title="Shop settings">
      <Card className="surface-card">
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-3">{s.business_name} <StatusBadge kind="approval" value={s.approval_status} /></CardTitle>
          {s.slug && <Button asChild size="sm" variant="outline"><Link to={`/shop/seller/${s.slug}`}><ExternalLink className="mr-1 h-3.5 w-3.5" /> View shop</Link></Button>}
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <F label="Shop name" id="bn"><Input id="bn" value={form.business_name} onChange={set("business_name")} /></F>
          <F label="Shop address (telecom.bd/shop/seller/…)" id="sl">
            <Input id="sl" value={form.slug} onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") }))} />
            {slugOk === false && <p className="text-xs text-destructive">Taken</p>}
            {slugOk === true && <p className="text-xs text-primary">Available</p>}
          </F>
          <F label="Phone" id="ph"><Input id="ph" value={form.contact_phone} onChange={set("contact_phone")} /></F>
          <F label="WhatsApp" id="wa"><Input id="wa" value={form.whatsapp_number} onChange={set("whatsapp_number")} /></F>
          <F label="District" id="di"><Input id="di" value={form.district} onChange={set("district")} /></F>
          <F label="Address" id="ad"><Input id="ad" value={form.address} onChange={set("address")} /></F>
          <div className="md:col-span-2"><F label="Shop description" id="de"><Textarea id="de" rows={4} maxLength={1000} value={form.description} onChange={set("description")} /></F></div>
          <F label="Payout method (bKash / Nagad / Bank)" id="pm"><Input id="pm" value={form.payout_method} onChange={set("payout_method")} /></F>
          <F label="Payout account number" id="pa"><Input id="pa" value={form.payout_account} onChange={set("payout_account")} /></F>
          <F label="Logo" id="lg">
            {form.logo_url && <img src={form.logo_url} alt="Shop logo" className="h-16 w-16 rounded-md object-cover" />}
            <Input id="lg" type="file" accept="image/*" onChange={(e) => upload("logo_url", e.target.files?.[0])} />
          </F>
          <F label="Cover image" id="bnr">
            {form.banner_url && <img src={form.banner_url} alt="Shop cover" className="h-16 w-full rounded-md object-cover" />}
            <Input id="bnr" type="file" accept="image/*" onChange={(e) => upload("banner_url", e.target.files?.[0])} />
          </F>
          <div className="md:col-span-2">
            <Button onClick={save} disabled={saving || !!uploading}>{(saving || uploading) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save changes</Button>
          </div>
        </CardContent>
      </Card>
      <VerificationCard supplier={s} userId={user!.id} onChange={(patch) => setS({ ...s, ...patch })} />
    </DashboardShell>
  );
}

function F({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return <div className="space-y-1.5"><Label htmlFor={id}>{label}</Label>{children}</div>;
}

function VerificationCard({ supplier, userId, onChange }: { supplier: any; userId: string; onChange: (p: any) => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  const upload = async (col: "nid_url" | "nid_back_url" | "trade_license_url", file?: File) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return toast.error("Max 10 MB");
    setBusy(col);
    const ext = (file.name.split(".").pop() || "pdf").toLowerCase();
    const kind = col === "nid_url" ? "nid" : col === "nid_back_url" ? "nid-back" : "license";
    const path = `${userId}/${kind}-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("supplier-docs").upload(path, file, { upsert: true });
    if (upErr) { setBusy(null); return toast.error(upErr.message); }
    const { error } = await supabase.from("suppliers").update({ [col]: path } as any).eq("id", supplier.id);
    setBusy(null);
    if (error) return toast.error(error.message);
    onChange({ [col]: path, is_verified: false });
    toast.success("Document submitted for review");
  };
  const accept = "image/jpeg,image/png,image/webp,application/pdf";
  const state = supplier.is_verified ? "verified" : supplier.nid_url ? "review" : "none";
  return (
    <Card className="surface-card mt-4">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ShieldCheck className="h-4 w-4 text-primary" /> Verified seller badge
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {state === "verified" && "Your shop is verified. Buyers see the badge on your shop and listings."}
          {state === "review" && "Documents received. We'll review them and award the badge. Your listings stay live meanwhile."}
          {state === "none" && "Upload your NID (and trade licence if you have one) to earn the Verified badge. Optional — your listings are live either way."}
        </p>
        <p className="text-xs text-muted-foreground">Documents are private and only visible to Telecom.bd admins. Replacing a document removes the badge until it is re-checked.</p>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-3">
        <F label={`NID front${supplier.nid_url ? " — uploaded" : ""}`} id="nid">
          <Input id="nid" type="file" accept={accept} disabled={!!busy} onChange={(e) => upload("nid_url", e.target.files?.[0])} />
        </F>
        <F label={`NID back${supplier.nid_back_url ? " — uploaded" : ""}`} id="nidb">
          <Input id="nidb" type="file" accept={accept} disabled={!!busy} onChange={(e) => upload("nid_back_url", e.target.files?.[0])} />
        </F>
        <F label={`Trade licence (optional)${supplier.trade_license_url ? " — uploaded" : ""}`} id="tl">
          <Input id="tl" type="file" accept={accept} disabled={!!busy} onChange={(e) => upload("trade_license_url", e.target.files?.[0])} />
        </F>
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
      </CardContent>
    </Card>
  );
}
