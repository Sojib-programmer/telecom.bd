import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { Seo } from "@/components/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/dashboard/EmptyState";
import { useReorder } from "@/hooks/useReorder";
import { formatBDT, timeAgo } from "@/lib/format";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { ListChecks, Package, RotateCcw, Search, XCircle } from "lucide-react";

type Tab = "all" | "active" | "delivered" | "cancelled";

export default function MyOrders() {
  const { user } = useAuth();
  const { reorder, busy: reordering } = useReorder();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [cancelling, setCancelling] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    setError(null);
    setLoading(true);
    const { data, error: err } = await supabase
      .from("marketplace_orders")
      .select("id,order_number,total_bdt,payment_method,payment_status,placed_at,items:marketplace_order_items(id,title_snapshot,qty,fulfilment_status,product_id,cancel_reason)")
      .eq("buyer_id", user.id)
      .order("placed_at", { ascending: false });
    if (err) {
      setError(err.message);
      setOrders([]);
    } else {
      setOrders((data as any[]) ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, [user]);

  const filtered = useMemo(() => {
    let rows = orders;
    if (tab === "active") rows = rows.filter((o) => o.payment_status !== "refunded" && o.items?.some((i: any) => !["delivered", "cancelled"].includes(i.fulfilment_status)));
    if (tab === "delivered") rows = rows.filter((o) => o.items?.every((i: any) => i.fulfilment_status === "delivered"));
    if (tab === "cancelled") rows = rows.filter((o) => o.payment_status === "refunded" || o.items?.every((i: any) => i.fulfilment_status === "cancelled"));
    if (query.trim()) {
      const q = query.toLowerCase();
      rows = rows.filter((o) =>
        (o.order_number ?? "").toLowerCase().includes(q) ||
        o.items?.some((i: any) => (i.title_snapshot ?? "").toLowerCase().includes(q))
      );
    }
    return rows;
  }, [orders, tab, query]);

  const cancelOrder = async (id: string, reason?: string) => {
    setCancelling(id);
    const { error: err } = await supabase.rpc("buyer_cancel_order", { _order_id: id, _reason: reason || "Cancelled by buyer" });
    setCancelling(null);
    if (err) {
      toast.error(err.message);
      return;
    }
    toast.success("Order cancelled");
    void load();
  };

  const canCancel = (o: any) => {
    if (o.payment_status === "refunded") return false;
    return o.items?.some((i: any) => !["shipped", "delivered", "cancelled"].includes(i.fulfilment_status));
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: "all", label: "All" },
    { key: "active", label: "Active" },
    { key: "delivered", label: "Delivered" },
    { key: "cancelled", label: "Cancelled" },
  ];

  return (
    <DashboardShell title="My orders" subtitle="Track and reorder your marketplace purchases">
      <Seo title="My orders — Telecom.bd" description="Your marketplace orders" path="/account/orders" noIndex />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1">
          {tabs.map((t) => (
            <Button
              key={t.key}
              size="sm"
              variant={tab === t.key ? "default" : "outline"}
              onClick={() => setTab(t.key)}
              className={tab === t.key ? "bg-gradient-primary" : ""}
            >
              {t.label}
            </Button>
          ))}
        </div>
        <div className="relative max-w-xs">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by order or item"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {loading ? (
        <ListSkeleton />
      ) : error ? (
        <ErrorState message={error} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title={query ? "No matching orders" : "No orders yet"}
          description={query ? "Try a different search term." : "Once you place an order, it appears here with tracking and reorder options."}
          actionLabel={!query ? "Browse the shop" : undefined}
          actionTo={!query ? "/shop" : undefined}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((o) => (
            <Card key={o.id} className="surface-card">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/account/orders/${o.id}`} className="font-mono text-xs text-muted-foreground hover:text-primary-glow-glow">
                      #{o.order_number ?? o.id.slice(0, 8)}
                    </Link>
                    <span className="text-xs text-muted-foreground">· {timeAgo(o.placed_at)}</span>
                  </div>
                  <div className="mt-1 text-sm font-medium">
                    {o.items?.length ?? 0} item(s) · {formatBDT(o.total_bdt)}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary" className="uppercase text-[9px]">{o.payment_method}</Badge>
                    <Badge variant="outline" className="uppercase text-[9px]">{o.payment_status}</Badge>
                    {o.items?.map((i: any) => (
                      <Badge key={i.id} variant="outline" className="text-[9px] capitalize">
                        {i.fulfilment_status}
                      </Badge>
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1 text-xs text-muted-foreground">
                    {o.items?.slice(0, 3).map((i: any) => (
                      <span key={i.id} className="flex items-center gap-1">
                        <Package className="h-3 w-3" /> {i.title_snapshot}
                      </span>
                    ))}
                    {(o.items?.length ?? 0) > 3 && <span>+{(o.items.length as number) - 3} more</span>}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" asChild>
                    <Link to={`/account/orders/${o.id}`}>Details</Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={reordering}
                    onClick={() =>
                      reorder(
                        o.items
                          ?.filter((i: any) => i.product_id)
                          .map((i: any) => ({ product_id: i.product_id, qty: i.qty, title: i.title_snapshot })) ?? [],
                        { goToCart: true }
                      )
                    }
                  >
                    <RotateCcw className="mr-1 h-3.5 w-3.5" /> Reorder
                  </Button>
                  {canCancel(o) && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive">
                          <XCircle className="mr-1 h-3.5 w-3.5" /> Cancel
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will cancel all items that have not been shipped yet. Shipped or delivered items cannot be cancelled.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Keep order</AlertDialogCancel>
                          <AlertDialogAction
                            disabled={!!cancelling}
                            onClick={() => cancelOrder(o.id, "Buyer cancelled from orders page")}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            {cancelling === o.id ? "Cancelling…" : "Yes, cancel"}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
