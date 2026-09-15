import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardShell } from "@/components/DashboardShell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatBDT } from "@/lib/format";
import { Loader2, Wallet, ReceiptText } from "lucide-react";
import { toast } from "sonner";

const invoiceTone: Record<string, string> = {
  paid: "border-success/40 bg-success/10 text-success",
  open: "border-warning/40 bg-warning/10 text-warning",
  overdue: "border-destructive/40 bg-destructive/10 text-destructive",
  void: "border-border bg-muted text-muted-foreground",
};

function monthLabel(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

export default function SellerPayouts() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ledger, setLedger] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);

  const load = async () => {
    setLoading(true);
    setError(null);
    const [{ data: led, error: ledErr }, { data: inv, error: invErr }] = await Promise.all([
      supabase
        .from("seller_commission_ledger")
        .select("*, item:marketplace_order_items(title_snapshot, line_total_bdt, order_id)")
        .order("created_at", { ascending: false })
        .limit(200),
      supabase.from("seller_invoices").select("*").order("period_month", { ascending: false }),
    ]);
    if (ledErr || invErr) setError((ledErr ?? invErr)!.message);
    setLedger((led as any[]) ?? []);
    setInvoices((inv as any[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load().catch((e) => {
      setError(String(e));
      setLoading(false);
    });
  }, []);

  const totals = useMemo(() => {
    const owed = ledger
      .filter((l) => l.entry_type === "cod_owed" && ["accrued", "invoiced"].includes(l.status))
      .reduce((s, l) => s + Number(l.amount_bdt), 0);
    const kept = ledger
      .filter((l) => l.entry_type === "online_split")
      .reduce((s, l) => s + Number(l.amount_bdt), 0);
    const openInvoices = invoices
      .filter((i) => i.status === "open" || i.status === "overdue")
      .reduce((s, i) => s + Number(i.total_owed_bdt), 0);
    return { owed, kept, openInvoices };
  }, [ledger, invoices]);

  if (loading) {
    return (
      <DashboardShell title="Payouts & commission">
        <Loader2 className="mx-auto h-6 w-6 animate-spin" />
      </DashboardShell>
    );
  }

  if (error) {
    return (
      <DashboardShell title="Payouts & commission">
        <Card className="surface-card">
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <p className="text-sm text-muted-foreground">We couldn't load your commission records just now.</p>
            <Button variant="outline" onClick={() => load().catch(() => toast.error("Still not loading"))}>
              Try again
            </Button>
          </CardContent>
        </Card>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Payouts & commission" subtitle="What you owe on cash orders and what was kept from online orders">
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Stat icon={<Wallet className="h-4 w-4" />} label="Commission you owe" value={formatBDT(totals.owed)} />
        <Stat icon={<ReceiptText className="h-4 w-4" />} label="Unpaid invoices" value={formatBDT(totals.openInvoices)} />
        <Stat icon={<Wallet className="h-4 w-4" />} label="Commission on online orders" value={formatBDT(totals.kept)} />
      </div>

      <h2 className="mb-2 text-sm font-medium">Monthly invoices</h2>
      {invoices.length === 0 ? (
        <Card className="surface-card">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No invoices yet. Commission on cash orders is invoiced at the end of each month.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {invoices.map((i) => (
            <Card key={i.id} className="surface-card">
              <CardContent className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{monthLabel(i.period_month)}</div>
                  <div className="text-xs text-muted-foreground">
                    {i.due_date ? `Due ${new Date(i.due_date).toLocaleDateString("en-GB")}` : "No due date set"}
                    {i.paid_at ? ` · Paid ${new Date(i.paid_at).toLocaleDateString("en-GB")}` : ""}
                  </div>
                </div>
                <div className="font-display text-lg font-bold">{formatBDT(i.total_owed_bdt)}</div>
                <Badge variant="outline" className={invoiceTone[i.status] ?? ""}>{i.status}</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <h2 className="mb-2 mt-6 text-sm font-medium">Commission per order</h2>
      {ledger.length === 0 ? (
        <Card className="surface-card">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Nothing here yet — records appear as your orders are placed.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {ledger.map((l) => (
            <Card key={l.id} className="surface-card">
              <CardContent className="flex flex-wrap items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{l.item?.title_snapshot ?? "Order item"}</div>
                  <div className="text-xs text-muted-foreground">
                    {l.entry_type === "cod_owed" ? "Cash order — you owe this" : "Online order — deducted at source"}
                    {" · "}
                    {new Date(l.created_at).toLocaleDateString("en-GB")}
                  </div>
                </div>
                <div className="text-sm font-medium">{formatBDT(l.amount_bdt)}</div>
                <Badge variant="outline" className="text-[10px] uppercase">{l.status}</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card className="surface-card">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {icon} {label}
        </div>
        <div className="mt-1 font-display text-xl font-bold">{value}</div>
      </CardContent>
    </Card>
  );
}
