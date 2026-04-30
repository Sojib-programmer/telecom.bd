import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardShell } from "@/components/DashboardShell";
import { ADMIN_NAV } from "./AdminHome";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBDT } from "@/lib/format";

export default function AdminAnalytics() {
  const [data, setData] = useState<any>({ topParts: [], topDistricts: [], gmvByStatus: [] });

  useEffect(() => {
    const load = async () => {
      const [reqs, ords] = await Promise.all([
        supabase.from("requests").select("part_description,district"),
        supabase.from("orders").select("buyer_price,status"),
      ]);
      const partCounts: Record<string, number> = {};
      reqs.data?.forEach((r: any) => {
        const k = (r.part_description || "").toLowerCase().split(" ").slice(0, 3).join(" ");
        partCounts[k] = (partCounts[k] || 0) + 1;
      });
      const districtCounts: Record<string, number> = {};
      reqs.data?.forEach((r: any) => { if (r.district) districtCounts[r.district] = (districtCounts[r.district] || 0) + 1; });
      const statusGmv: Record<string, number> = {};
      ords.data?.forEach((o: any) => { statusGmv[o.status] = (statusGmv[o.status] || 0) + Number(o.buyer_price); });

      setData({
        topParts: Object.entries(partCounts).sort((a, b) => b[1] - a[1]).slice(0, 8),
        topDistricts: Object.entries(districtCounts).sort((a, b) => b[1] - a[1]).slice(0, 8),
        gmvByStatus: Object.entries(statusGmv),
      });
    };
    load();
  }, []);

  return (
    <DashboardShell navItems={ADMIN_NAV} title="Analytics">
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="surface-card">
          <CardHeader><CardTitle className="text-base">Top requested parts</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {data.topParts.length === 0 ? <p className="text-muted-foreground">No data yet.</p> :
              data.topParts.map(([k, v]: any) => (
                <div key={k} className="flex justify-between"><span className="capitalize">{k}</span><span className="font-mono">{v}</span></div>
              ))}
          </CardContent>
        </Card>
        <Card className="surface-card">
          <CardHeader><CardTitle className="text-base">Demand by district</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {data.topDistricts.length === 0 ? <p className="text-muted-foreground">No data yet.</p> :
              data.topDistricts.map(([k, v]: any) => (
                <div key={k} className="flex justify-between"><span>{k}</span><span className="font-mono">{v}</span></div>
              ))}
          </CardContent>
        </Card>
        <Card className="surface-card md:col-span-2">
          <CardHeader><CardTitle className="text-base">GMV by status</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {data.gmvByStatus.length === 0 ? <p className="text-muted-foreground">No data yet.</p> :
              data.gmvByStatus.map(([k, v]: any) => (
                <div key={k} className="flex justify-between"><span className="capitalize">{k}</span><span className="font-mono">{formatBDT(v)}</span></div>
              ))}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
