import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardShell } from "@/components/DashboardShell";
import { ADMIN_NAV } from "./AdminHome";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function AdminCommission() {
  const [rules, setRules] = useState<any[]>([]);
  const load = () => supabase.from("commission_rules").select("*, categories(name)").order("urgency").then(({ data }) => setRules(data ?? []));
  useEffect(() => { load(); }, []);

  const update = async (id: string, value: number) => {
    const { error } = await supabase.from("commission_rules").update({ margin_percent: value }).eq("id", id);
    if (error) toast.error(error.message); else toast.success("Saved");
  };

  return (
    <DashboardShell navItems={ADMIN_NAV} title="Commission rules">
      <Card className="surface-card">
        <CardContent className="space-y-3 p-5">
          {rules.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-3 border-b border-border/50 pb-3 last:border-0 last:pb-0">
              <div className="min-w-0 flex-1">
                <div className="font-medium capitalize">{r.urgency ?? "default"} {r.categories ? `· ${r.categories.name}` : ""}</div>
                <div className="text-xs text-muted-foreground">Buyer price = supplier price × (1 + margin%)</div>
              </div>
              <div className="flex items-center gap-2">
                <Input type="number" min={0} max={50} step="0.5" defaultValue={r.margin_percent}
                  onBlur={(e) => update(r.id, parseFloat(e.target.value))}
                  className="w-24" />
                <span className="text-sm text-muted-foreground">%</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
