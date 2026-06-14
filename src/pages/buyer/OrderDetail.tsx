import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { TopNav } from "@/components/TopNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/StatusBadge";
import { formatBDT, timeAgo } from "@/lib/format";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Star, MessageCircle, Send, Truck, CreditCard, CheckCircle2 } from "lucide-react";
import { OrderStatus } from "@/lib/types";

const PIPELINE: OrderStatus[] = ["accepted", "paid", "processing", "dispatched", "delivered"];

export default function OrderDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [order, setOrder] = useState<any | null>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [rating, setRating] = useState<any | null>(null);
  const [trxId, setTrxId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("bkash");
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!id) return;
    const [oRes, eRes, rRes] = await Promise.all([
      supabase.from("orders").select("*, suppliers!inner(id,business_name,contact_phone,whatsapp_number,is_verified), requests(part_description,device_model_text)").eq("id", id).maybeSingle(),
      supabase.from("order_status_events").select("*").eq("order_id", id).order("created_at", { ascending: true }),
      supabase.from("ratings").select("*").eq("order_id", id).maybeSingle(),
    ]);
    setOrder(oRes.data);
    setEvents(eRes.data ?? []);
    setRating(rRes.data);
  };

  useEffect(() => { load(); }, [id]);

  useEffect(() => {
    if (!id) return;
    const ch = supabase.channel(`order-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `id=eq.${id}` }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "order_status_events", filter: `order_id=eq.${id}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [id]);

  const submitPayment = async () => {
    if (!order || !user) return;
    if (!trxId.trim()) { toast.error("Enter transaction ID"); return; }
    setBusy(true);
    const { error } = await supabase.from("orders").update({
      payment_method: paymentMethod,
      payment_reference: trxId.trim(),
      status: "paid",
      payment_confirmed_at: new Date().toISOString(),
    }).eq("id", order.id);
    if (!error) {
      await supabase.from("order_status_events").insert({
        order_id: order.id, from_status: "accepted", to_status: "paid",
        changed_by: user.id, note: `Payment via ${paymentMethod} (${trxId.trim()})`,
      });
      toast.success("Payment recorded");
    } else toast.error(error.message);
    setBusy(false);
  };

  const submitRating = async () => {
    if (!order || !user) return;
    if (stars < 1) { toast.error("Select stars"); return; }
    setBusy(true);
    const { error } = await supabase.from("ratings").insert({
      order_id: order.id, buyer_id: user.id, supplier_id: order.supplier_id,
      stars, comment: comment.trim() || null,
    });
    if (!error) {
      // Inline recompute of supplier reliability_score (avg of all stars)
      const { data: allRatings } = await supabase.from("ratings")
        .select("stars").eq("supplier_id", order.supplier_id);
      if (allRatings && allRatings.length > 0) {
        const avg = allRatings.reduce((s, r) => s + r.stars, 0) / allRatings.length;
        await supabase.from("suppliers")
          .update({ reliability_score: Number(avg.toFixed(2)) })
          .eq("id", order.supplier_id);
      }
      toast.success("Thanks for the feedback");
      load();
    } else toast.error(error.message);
    setBusy(false);
  };

  if (!order) return <div className="flex min-h-screen flex-col"><TopNav /><div className="container py-12 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></div></div>;

  const currentIdx = PIPELINE.indexOf(order.status);
  const isCancelled = order.status === "cancelled";
  const supplier = order.suppliers;

  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <main className="container max-w-4xl py-6">
        <Button variant="ghost" size="sm" onClick={() => nav(-1)} className="mb-4">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back
        </Button>

        <Card className="surface-card border-border/60">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-mono text-xs text-muted-foreground">{order.order_number}</div>
                <CardTitle className="mt-1 font-display">{order.requests?.device_model_text} · {order.requests?.part_description}</CardTitle>
                <div className="mt-1 text-sm text-muted-foreground">From {supplier?.business_name}</div>
              </div>
              <div className="text-right">
                <div className="font-display text-2xl font-bold text-primary">{formatBDT(order.buyer_price)}</div>
                <StatusBadge kind="order" value={order.status} />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {/* Pipeline */}
            {!isCancelled && (
              <div className="flex items-center justify-between gap-1">
                {PIPELINE.map((s, i) => (
                  <div key={s} className="flex flex-1 items-center">
                    <div className="flex flex-col items-center gap-1">
                      <div className={`grid h-7 w-7 place-items-center rounded-full text-[10px] font-bold ${
                        i <= currentIdx ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                      }`}>
                        {i < currentIdx ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                      </div>
                      <span className={`hidden text-[10px] uppercase tracking-wider sm:block ${
                        i <= currentIdx ? "text-foreground" : "text-muted-foreground"
                      }`}>{s}</span>
                    </div>
                    {i < PIPELINE.length - 1 && (
                      <div className={`mx-1 h-px flex-1 ${i < currentIdx ? "bg-primary" : "bg-border"}`} />
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Contact supplier */}
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              {supplier?.whatsapp_number && (
                <Button variant="outline" asChild>
                  <a href={`https://wa.me/${supplier.whatsapp_number.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Order ${order.order_number}`)}`} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="mr-2 h-4 w-4" /> Message on WhatsApp
                  </a>
                </Button>
              )}
              {supplier?.contact_phone && (
                <Button variant="outline" asChild>
                  <a href={`tel:${supplier.contact_phone}`}>📞 Call supplier</a>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Payment block */}
        {order.status === "accepted" && (
          <Card className="surface-card mt-6 border-primary/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base"><CreditCard className="h-4 w-4 text-primary" /> Submit payment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Pay <span className="font-semibold text-foreground">{formatBDT(order.buyer_price)}</span> via bKash / Nagad / Cash and enter your transaction ID below.
              </p>
              <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
                <select className="rounded-md border border-input bg-background px-3 py-2 text-sm" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  <option value="bkash">bKash</option>
                  <option value="nagad">Nagad</option>
                  <option value="rocket">Rocket</option>
                  <option value="cash">Cash</option>
                  <option value="bank">Bank transfer</option>
                </select>
                <Input placeholder="Transaction ID" value={trxId} onChange={(e) => setTrxId(e.target.value)} maxLength={64} />
              </div>
              <Button onClick={submitPayment} disabled={busy} className="bg-gradient-primary shadow-glow">
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Confirm payment
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Rating block */}
        {order.status === "delivered" && !rating && (
          <Card className="surface-card mt-6 border-primary/30">
            <CardHeader>
              <CardTitle className="text-base">Rate this supplier</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-1">
                {[1,2,3,4,5].map((s) => (
                  <button key={s} onClick={() => setStars(s)}>
                    <Star className={`h-7 w-7 ${s <= stars ? "fill-warning text-warning" : "text-muted-foreground"}`} />
                  </button>
                ))}
              </div>
              <Textarea rows={3} maxLength={500} placeholder="Optional comment" value={comment} onChange={(e) => setComment(e.target.value)} />
              <Button onClick={submitRating} disabled={busy || stars < 1}>Submit rating</Button>
            </CardContent>
          </Card>
        )}

        {rating && (
          <Card className="surface-card mt-6">
            <CardContent className="flex items-center gap-3 p-5">
              <div className="flex">
                {[1,2,3,4,5].map((s) => (
                  <Star key={s} className={`h-5 w-5 ${s <= rating.stars ? "fill-warning text-warning" : "text-muted-foreground"}`} />
                ))}
              </div>
              {rating.comment && <p className="text-sm text-muted-foreground">"{rating.comment}"</p>}
            </CardContent>
          </Card>
        )}

        {/* Status timeline */}
        {events.length > 0 && (
          <Card className="surface-card mt-6">
            <CardHeader><CardTitle className="text-base">Activity</CardTitle></CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm">
                {events.map((e) => (
                  <li key={e.id} className="flex gap-3">
                    <div className="mt-1 h-2 w-2 rounded-full bg-primary" />
                    <div className="flex-1">
                      <div><span className="font-medium capitalize">{e.to_status}</span> {e.note && <span className="text-muted-foreground">— {e.note}</span>}</div>
                      <div className="text-xs text-muted-foreground">{timeAgo(e.created_at)}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
