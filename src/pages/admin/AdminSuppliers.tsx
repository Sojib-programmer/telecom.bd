import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardShell } from "@/components/DashboardShell";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { ShieldCheck, Star, Pause, Play, Plus, Pencil, Trash2, Loader2 } from "lucide-react";

const empty = {
  id: "",
  email: "",
  business_name: "",
  contact_phone: "",
  whatsapp_number: "",
  district: "",
  address: "",
};

export default function AdminSuppliers() {
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState<typeof empty | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () =>
    supabase.rpc("admin_list_suppliers" as any).then(({ data }) => setItems((data as any[]) ?? []));
  useEffect(() => { load(); }, []);

  const setStatus = async (s: any, status: "pending" | "approved" | "rejected" | "suspended") => {
    if (status === "approved") {
      // Activating the shop must also grant the supplier role, or the owner
      // cannot reach the seller dashboard. Grant first (idempotent) so a
      // failure leaves the shop unapproved and Activate can be retried.
      if (!s.user_id) return toast.error("This shop has no owner account, so the supplier role cannot be granted.");
      const { error: roleErr } = await supabase.rpc("admin_set_role" as any, { _user_id: s.user_id, _role: "supplier", _grant: true });
      if (roleErr) return toast.error(`Granting the supplier role failed: ${roleErr.message}`);
    }
    const { error } = await supabase.from("suppliers").update({ approval_status: status }).eq("id", s.id);
    if (error) toast.error(error.message); else { toast.success("Updated"); load(); }
  };
  const toggleVerified = async (s: any) => {
    const { error } = await supabase.from("suppliers").update({ is_verified: !s.is_verified }).eq("id", s.id);
    if (error) toast.error(error.message); else { toast.success("Updated"); load(); }
  };

  const openDoc = async (path: string) => {
    if (/^https?:/.test(path)) return window.open(path, "_blank", "noopener");
    const { data, error } = await supabase.storage.from("supplier-docs").createSignedUrl(path, 300);
    if (error || !data) return toast.error(error?.message ?? "Cannot open document");
    window.open(data.signedUrl, "_blank", "noopener");
  };

  const remove = async (s: any) => {
    if (!confirm(`Delete "${s.business_name}" and all of its listings? This cannot be undone.`)) return;
    const { error } = await supabase.rpc("admin_delete_supplier" as any, { _supplier_id: s.id });
    if (error) return toast.error(error.message);
    toast.success("Shop deleted");
    load();
  };

  const save = async () => {
    if (!form) return;
    if (form.business_name.trim().length < 2) return toast.error("Shop name is required");
    if (!/^01[0-9]{9}$/.test(form.contact_phone.trim())) return toast.error("Enter a valid BD phone (01XXXXXXXXX)");
    if (form.district.trim().length < 2) return toast.error("District is required");
    setSaving(true);

    const base = {
      business_name: form.business_name.trim(),
      contact_phone: form.contact_phone.trim(),
      whatsapp_number: form.whatsapp_number.trim() || null,
      district: form.district.trim(),
      address: form.address.trim() || null,
    };

    if (form.id) {
      const { error } = await supabase.from("suppliers").update(base).eq("id", form.id);
      setSaving(false);
      if (error) return toast.error(error.message);
    } else {
      const { data: found, error: findErr } = await supabase.rpc("admin_find_user" as any, { _email: form.email.trim() });
      const owner = (found as any[])?.[0];
      if (findErr || !owner) {
        setSaving(false);
        return toast.error("No account with that email — ask the seller to sign up first");
      }
      const { error } = await supabase.from("suppliers").insert({
        ...base,
        user_id: owner.user_id,
        categories_supplied: [],
        approval_status: "approved",
        slug: base.business_name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      });
      if (error) { setSaving(false); return toast.error(error.message); }
      const { error: roleErr } = await supabase.rpc("admin_set_role" as any, { _user_id: owner.user_id, _role: "supplier", _grant: true });
      setSaving(false);
      if (roleErr) {
        setForm(null);
        load();
        return toast.error(`Shop created, but granting the supplier role failed: ${roleErr.message}. Suspend then Activate the shop to retry.`);
      }
    }
    toast.success(form.id ? "Shop updated" : "Shop created");
    setForm(null);
    load();
  };

  return (
    <DashboardShell
      title="Sellers"
      subtitle="Approve, edit or remove the shops selling on Telecom.bd"
      actions={<Button onClick={() => setForm({ ...empty })}><Plus className="mr-1 h-4 w-4" /> New shop</Button>}
    >
      <div className="space-y-2">
        {items.length === 0 && (
          <Card className="surface-card"><CardContent className="py-12 text-center text-sm text-muted-foreground">No seller shops yet.</CardContent></Card>
        )}
        {items.map((s) => (
          <Card key={s.id} className="surface-card">
            <CardContent className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{s.business_name}</span>
                  {s.is_verified && <Badge className="border-primary/30 bg-primary/10 text-primary-glow"><ShieldCheck className="mr-1 h-3 w-3" /> Verified</Badge>}
                  <span className="text-xs text-muted-foreground"><Star className="mr-0.5 inline h-3 w-3 fill-warning text-warning" /> {Number(s.reliability_score).toFixed(1)}</span>
                </div>
                <div className="text-xs text-muted-foreground">{s.district} · {s.contact_phone} · {s.completed_orders}/{s.total_orders} orders</div>
                <div className="mt-1 flex gap-3 text-xs">
                  {s.nid_url ? <button className="text-primary underline" onClick={() => openDoc(s.nid_url)}>View NID</button> : <span className="text-muted-foreground">No NID</span>}
                  {s.trade_license_url && <button className="text-primary underline" onClick={() => openDoc(s.trade_license_url)}>View trade licence</button>}
                  {s.nid_url && !s.is_verified && <span className="text-warning">Awaiting verification</span>}
                </div>
              </div>
              <StatusBadge kind="approval" value={s.approval_status} />
              <Button size="sm" variant="outline" onClick={() => toggleVerified(s)}>{s.is_verified ? "Unverify" : "Verify"}</Button>
              {s.approval_status === "approved" ? (
                <Button size="sm" variant="outline" onClick={() => setStatus(s, "suspended")}><Pause className="mr-1 h-3.5 w-3.5" /> Suspend</Button>
              ) : (
                <Button size="sm" onClick={() => setStatus(s, "approved")} className="bg-gradient-primary"><Play className="mr-1 h-3.5 w-3.5" /> Activate</Button>
              )}
              <Button size="sm" variant="outline" onClick={() => setForm({
                ...empty, id: s.id, business_name: s.business_name ?? "", contact_phone: s.contact_phone ?? "",
                whatsapp_number: s.whatsapp_number ?? "", district: s.district ?? "", address: s.address ?? "",
              })}>
                <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
              </Button>
              <Button size="sm" variant="outline" onClick={() => remove(s)}><Trash2 className="mr-1 h-3.5 w-3.5" /> Delete</Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={Boolean(form)} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{form?.id ? "Edit shop" : "New seller shop"}</DialogTitle></DialogHeader>
          {form && (
            <div className="space-y-3">
              {!form.id && (
                <div>
                  <Label htmlFor="sup-email">Owner account email</Label>
                  <Input id="sup-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="seller@example.com" />
                  <p className="mt-1 text-xs text-muted-foreground">The seller must already have an account on the site.</p>
                </div>
              )}
              <div>
                <Label htmlFor="sup-name">Shop name</Label>
                <Input id="sup-name" value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} maxLength={80} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="sup-phone">Phone</Label>
                  <Input id="sup-phone" value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} placeholder="01XXXXXXXXX" maxLength={11} />
                </div>
                <div>
                  <Label htmlFor="sup-wa">WhatsApp (optional)</Label>
                  <Input id="sup-wa" value={form.whatsapp_number} onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })} maxLength={20} />
                </div>
                <div>
                  <Label htmlFor="sup-district">District</Label>
                  <Input id="sup-district" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} maxLength={60} />
                </div>
                <div>
                  <Label htmlFor="sup-address">Address (optional)</Label>
                  <Input id="sup-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} maxLength={200} />
                </div>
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
