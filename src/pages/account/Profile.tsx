import { useEffect, useState } from "react";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface ProfileForm {
  display_name: string;
  phone: string;
  whatsapp_number: string;
  shop_name: string;
  district: string;
}

const EMPTY: ProfileForm = {
  display_name: "",
  phone: "",
  whatsapp_number: "",
  shop_name: "",
  district: "",
};

export default function Profile() {
  const { user } = useAuth();
  const [form, setForm] = useState<ProfileForm>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("profiles")
        .select("display_name,phone,whatsapp_number,shop_name,district")
        .eq("id", user.id)
        .maybeSingle();
      if (error) toast.error(error.message);
      if (data) {
        setForm({
          display_name: data.display_name ?? "",
          phone: data.phone ?? "",
          whatsapp_number: data.whatsapp_number ?? "",
          shop_name: data.shop_name ?? "",
          district: data.district ?? "",
        });
      }
      setLoading(false);
    })();
  }, [user]);

  const set = (k: keyof ProfileForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (form.phone && !/^01[3-9]\d{8}$/.test(form.phone.replace(/[\s-]/g, ""))) {
      toast.error("Enter a valid Bangladeshi mobile number (01XXXXXXXXX)");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: form.display_name.trim() || null,
        phone: form.phone.trim() || null,
        whatsapp_number: form.whatsapp_number.trim() || null,
        shop_name: form.shop_name.trim() || null,
        district: form.district.trim() || null,
      })
      .eq("id", user.id);
    setSaving(false);
    if (error) toast.error(error.message);
    else toast.success("Profile updated");
  };

  return (
    <PublicLayout>
      <Seo title="My profile — Telecom.bd" description="Manage your Telecom.bd account details." path="/account/profile" noIndex />
      <section className="container max-w-2xl py-8">
        <h1 className="mb-6 font-display text-3xl font-bold">My profile</h1>
        <Card className="surface-card">
          <CardHeader>
            <CardTitle className="text-base">Account details</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-5 w-5 animate-spin text-primary-glow" />
              </div>
            ) : (
              <form onSubmit={save} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" value={user?.email ?? ""} readOnly disabled />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="display_name">Full name</Label>
                  <Input id="display_name" value={form.display_name} onChange={set("display_name")} placeholder="Your name" />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="phone">Mobile number</Label>
                    <Input id="phone" inputMode="tel" value={form.phone} onChange={set("phone")} placeholder="01XXXXXXXXX" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="whatsapp_number">WhatsApp number</Label>
                    <Input id="whatsapp_number" inputMode="tel" value={form.whatsapp_number} onChange={set("whatsapp_number")} placeholder="01XXXXXXXXX" />
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="shop_name">Shop name</Label>
                    <Input id="shop_name" value={form.shop_name} onChange={set("shop_name")} placeholder="Your repair shop" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="district">District</Label>
                    <Input id="district" value={form.district} onChange={set("district")} placeholder="Dhaka" />
                  </div>
                </div>
                <Button type="submit" disabled={saving} className="bg-gradient-primary shadow-glow hover:opacity-90">
                  {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save changes
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </section>
    </PublicLayout>
  );
}
