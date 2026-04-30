import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { BUYER_NAV } from "./BuyerHome";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { timeAgo } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Plus, Inbox } from "lucide-react";

export default function BuyerRequests() {
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase.from("requests")
      .select("id,part_description,device_model_text,status,urgency,created_at,district")
      .eq("buyer_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => { setItems(data ?? []); setLoading(false); });
  }, [user]);

  return (
    <DashboardShell navItems={BUYER_NAV} title="My requests">
      <div className="mb-4 flex justify-end">
        <Button asChild size="sm" className="bg-gradient-primary shadow-glow">
          <Link to="/request/new"><Plus className="mr-1 h-4 w-4" /> New request</Link>
        </Button>
      </div>
      {loading ? null : items.length === 0 ? (
        <Card className="surface-card">
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <Inbox className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No requests yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {items.map((r) => (
            <Link key={r.id} to={`/buyer/requests/${r.id}`}>
              <Card className="surface-card transition-all hover:border-primary/40">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium">{r.device_model_text} · <span className="text-muted-foreground">{r.part_description}</span></div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        Urgency: {r.urgency} {r.district ? ` · ${r.district}` : ""} · {timeAgo(r.created_at)}
                      </div>
                    </div>
                    <StatusBadge kind="request" value={r.status} />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
