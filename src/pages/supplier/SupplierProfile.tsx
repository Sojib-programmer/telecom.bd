import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { SUPPLIER_NAV } from "./SupplierHome";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export default function SupplierProfile() {
  const { user } = useAuth();
  const [supplier, setSupplier] = useState<any | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase.from("suppliers").select("*").eq("user_id", user.id).maybeSingle().then(({ data }) => setSupplier(data));
  }, [user]);

  const toggleAvail = async () => {
    if (!supplier) return;
    const next = !supplier.availability_active;
    const { error } = await supabase.from("suppliers").update({ availability_active: next }).eq("id", supplier.id);
    if (error) toast.error(error.message);
    else { setSupplier({ ...supplier, availability_active: next }); toast.success(next ? "You're now accepting requests" : "Paused"); }
  };

  if (!supplier) return <DashboardShell navItems={SUPPLIER_NAV} title="Business profile">Loading…</DashboardShell>;

  return (
    <DashboardShell navItems={SUPPLIER_NAV} title="Business profile">
      <Card className="surface-card">
        <CardHeader><CardTitle>{supplier.business_name}</CardTitle></CardHeader>
        <CardContent className="space-y-4 text-sm">
          <Row label="District" value={supplier.district} />
          <Row label="Phone" value={supplier.contact_phone} />
          <Row label="WhatsApp" value={supplier.whatsapp_number ?? "—"} />
          <Row label="Categories" value={(supplier.categories_supplied as string[]).join(", ")} />
          <Row label="Approval status" value={supplier.approval_status} />
          <Row label="Reliability score" value={Number(supplier.reliability_score).toFixed(2)} />
          <div className="flex items-center justify-between rounded-md border border-border p-3">
            <div>
              <div className="font-medium">Accepting requests</div>
              <div className="text-xs text-muted-foreground">Pause to stop receiving new matched requests.</div>
            </div>
            <Switch checked={supplier.availability_active} onCheckedChange={toggleAvail} />
          </div>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-border/60 pb-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
