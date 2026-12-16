import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { Seo } from "@/components/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyState, ListSkeleton } from "@/components/dashboard/EmptyState";
import { toast } from "sonner";
import { MapPin, Plus, Trash2, Star } from "lucide-react";

export interface Address {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  district: string;
  area: string | null;
  street: string;
  is_default: boolean;
}

const BLANK = { label: "Home", recipient: "", phone: "", district: "", area: "", street: "" };

export default function Addresses() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ ...BLANK });
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("addresses" as any)
      .select("*")
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });
    setRows(((data as any) ?? []) as Address[]);
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, [user]);

  const save = async () => {
    if (!user) return;
    if (!form.recipient.trim() || !form.street.trim() || !form.district.trim()) {
      toast.error("Name, street address and district are required");
      return;
    }
    if (!/^01[3-9]\d{8}$/.test(form.phone.trim())) {
      toast.error("Enter a valid Bangladeshi mobile number, e.g. 01712345678");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("addresses" as any).insert({
      buyer_id: user.id,
      label: form.label.trim() || "Home",
      recipient: form.recipient.trim(),
      phone: form.phone.trim(),
      district: form.district.trim(),
      area: form.area.trim() || null,
      street: form.street.trim(),
      is_default: rows.length === 0,
    } as any);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Address saved");
    setForm({ ...BLANK });
    setAdding(false);
    void load();
  };

  const makeDefault = async (id: string) => {
    const { error } = await supabase.from("addresses" as any).update({ is_default: true } as any).eq("id", id);
    if (error) toast.error(error.message);
    else void load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("addresses" as any).delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Address removed");
      setRows((prev) => prev.filter((r) => r.id !== id));
    }
  };

  return (
    <DashboardShell
      title="Delivery addresses"
      subtitle="Saved for your records — checkout still asks for the delivery address each time"
      actions={
        !adding ? (
          <Button size="sm" onClick={() => setAdding(true)} className="bg-gradient-primary shadow-glow">
            <Plus className="mr-1 h-4 w-4" /> Add address
          </Button>
        ) : undefined
      }
    >
      <Seo title="Delivery addresses — Telecom.bd" description="Your saved delivery addresses" path="/account/addresses" noIndex />

      {adding && (
        <Card className="surface-card mb-4">
          <CardContent className="grid gap-3 p-4 sm:grid-cols-2">
            <Field id="label" label="Label" value={form.label} onChange={(v) => setForm({ ...form, label: v })} placeholder="Home, Shop…" />
            <Field id="recipient" label="Full name" value={form.recipient} onChange={(v) => setForm({ ...form, recipient: v })} placeholder="Receiver's name" />
            <Field id="phone" label="Mobile number" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} placeholder="01712345678" />
            <Field id="district" label="District" value={form.district} onChange={(v) => setForm({ ...form, district: v })} placeholder="Dhaka" />
            <Field id="area" label="Area (optional)" value={form.area} onChange={(v) => setForm({ ...form, area: v })} placeholder="Mirpur 10" />
            <Field id="street" label="Street address" value={form.street} onChange={(v) => setForm({ ...form, street: v })} placeholder="House 12, Road 5" />
            <div className="flex gap-2 sm:col-span-2">
              <Button onClick={save} disabled={saving} className="bg-gradient-primary shadow-glow">
                {saving ? "Saving…" : "Save address"}
              </Button>
              <Button variant="ghost" onClick={() => { setAdding(false); setForm({ ...BLANK }); }}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <ListSkeleton rows={2} />
      ) : rows.length === 0 && !adding ? (
        <EmptyState
          icon={MapPin}
          title="No saved addresses"
          description="Keep your delivery addresses here for reference. Checkout asks for the delivery address on each order."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {rows.map((a) => (
            <Card key={a.id} className="surface-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{a.label}</span>
                  {a.is_default && <Badge className="border-primary/30 bg-primary/10 text-primary-glow">Default</Badge>}
                </div>
                <div className="mt-1 text-sm">{a.recipient} · {a.phone}</div>
                <div className="text-sm text-muted-foreground">
                  {a.street}{a.area ? `, ${a.area}` : ""}, {a.district}
                </div>
                <div className="mt-3 flex gap-2">
                  {!a.is_default && (
                    <Button size="sm" variant="outline" onClick={() => makeDefault(a.id)}>
                      <Star className="mr-1 h-3.5 w-3.5" /> Make default
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => remove(a.id)}>
                    <Trash2 className="mr-1 h-3.5 w-3.5" /> Remove
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}

function Field({
  id, label, value, onChange, placeholder,
}: { id: string; label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
