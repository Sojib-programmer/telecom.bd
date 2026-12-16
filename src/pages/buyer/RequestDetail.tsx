import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { TopNav } from "@/components/TopNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/StatusBadge";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatBDT, timeAgo } from "@/lib/format";
import { toast } from "sonner";
import { ArrowLeft, Clock, Star, ShieldCheck, Zap, CheckCircle2, Loader2 } from "lucide-react";

export default function RequestDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [request, setRequest] = useState<any | null>(null);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState<string | null>(null);
  const [confirmQuote, setConfirmQuote] = useState<any | null>(null);

  const load = async () => {
    if (!id) return;
    const [reqRes, qRes] = await Promise.all([
      supabase.from("requests").select("*").eq("id", id).maybeSingle(),
      supabase.from("quotes")
        .select("*, suppliers!inner(id,business_name,is_verified,reliability_score,district)")
        .eq("request_id", id)
        .order("buyer_price", { ascending: true }),
    ]);
    setRequest(reqRes.data);
    setQuotes(qRes.data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [id]);

  // Realtime updates for quotes
  useEffect(() => {
    if (!id) return;
    const ch = supabase.channel(`quotes-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "quotes", filter: `request_id=eq.${id}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [id]);

  const accept = async (quoteId: string) => {
    if (!user || !request) return;
    setAccepting(quoteId);

    const { data: orderId, error } = await supabase.rpc("accept_quote", { _quote_id: quoteId });
    if (error || !orderId) {
      toast.error(error?.message ?? "Failed to accept quote");
      setAccepting(null);
      return;
    }

    toast.success("Quote accepted — order created");
    nav(`/buyer/orders/${orderId}`);
  };

  if (loading) return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <div className="container py-12 text-center text-muted-foreground"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></div>
    </div>
  );

  if (!request) return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <div className="container py-12 text-center text-muted-foreground">Request not found.</div>
    </div>
  );

  const isOwner = user?.id === request.buyer_id;

  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <main className="container max-w-4xl py-6">
        <Button variant="ghost" size="sm" onClick={() => nav(-1)} className="mb-4">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back
        </Button>

        <Card className="surface-card border-border/60">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="font-display">{request.device_model_text}</CardTitle>
                <StatusBadge kind="request" value={request.status} />
              </div>
              <p className="mt-1 text-muted-foreground">{request.part_description}</p>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm sm:grid-cols-2 md:grid-cols-4">
            <Detail label="Quantity" value={`${request.quantity ?? 1} pcs`} />
            <Detail label="Urgency" value={request.urgency} icon={Zap} />
            <Detail label="Quality" value={request.preferred_quality ?? "Any"} />

            <Detail label="District" value={request.district ?? "—"} />
            <Detail label="Submitted" value={timeAgo(request.created_at)} icon={Clock} />
            {request.notes && (
              <div className="sm:col-span-2 md:col-span-4">
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Notes</div>
                <p className="mt-1 text-sm">{request.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">
              Quotes <span className="text-muted-foreground">({quotes.length})</span>
            </h2>
            {request.status === "open" && quotes.length === 0 && (
              <Badge variant="secondary" className="border-primary/30 bg-primary/10 text-primary-glow">
                <Loader2 className="mr-1 h-3 w-3 animate-spin" /> Matching suppliers
              </Badge>
            )}
          </div>

          {quotes.length === 0 ? (
            <Card className="surface-card mt-3">
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Waiting for supplier quotes. You'll be notified as they arrive.
              </CardContent>
            </Card>
          ) : (
            <div className="mt-3 space-y-3">
              {quotes.map((q) => (
                <Card key={q.id} className="surface-card">
                  <CardContent className="grid gap-3 p-5 md:grid-cols-[1fr_auto] md:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{q.suppliers.business_name}</span>
                        {q.suppliers.is_verified && (
                          <Badge className="border-primary/30 bg-primary/10 text-primary-glow">
                            <ShieldCheck className="mr-1 h-3 w-3" /> Verified
                          </Badge>
                        )}
                        {q.suppliers.reliability_score > 0 && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Star className="h-3 w-3 fill-warning text-warning" /> {Number(q.suppliers.reliability_score).toFixed(1)}
                          </span>
                        )}
                        <StatusBadge kind="quote" value={q.status} />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                        <span className="font-display text-xl font-bold text-primary-glow">{formatBDT(q.buyer_price)}</span>
                        <span className="text-muted-foreground">ETA: <span className="text-foreground">{q.eta_hours}h</span></span>
                        <span className="text-muted-foreground">Quality: <span className="uppercase text-foreground">{q.quality_tier.replace("_", " ")}</span></span>
                      </div>
                      {q.notes && <p className="mt-2 text-xs text-muted-foreground">{q.notes}</p>}
                    </div>
                    {isOwner && q.status === "pending" && request.status !== "accepted" && (
                      <Button onClick={() => setConfirmQuote(q)} disabled={accepting === q.id}
                        className="bg-gradient-primary shadow-glow">
                        {accepting === q.id ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-1 h-4 w-4" />}
                        Accept quote
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      <AlertDialog open={Boolean(confirmQuote)} onOpenChange={(o) => !o && setConfirmQuote(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Accept this quote?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-1 text-sm">
                {confirmQuote && (
                  <>
                    <div><strong>{confirmQuote.suppliers.business_name}</strong> · {formatBDT(confirmQuote.buyer_price)}</div>
                    <div>ETA {confirmQuote.eta_hours}h · Quality {String(confirmQuote.quality_tier).replace("_", " ")}</div>
                  </>
                )}
                <div>Accepting creates an order with this supplier and rejects the other quotes on this request.</div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Not yet</AlertDialogCancel>
            <AlertDialogAction
              disabled={!confirmQuote || accepting === confirmQuote?.id}
              onClick={() => { if (confirmQuote) { const q = confirmQuote; setConfirmQuote(null); void accept(q.id); } }}
            >
              Confirm & accept
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Detail({ label, value, icon: Icon }: { label: string; value: string; icon?: any }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-0.5 flex items-center gap-1.5 capitalize">
        {Icon && <Icon className="h-3.5 w-3.5 text-primary-glow" />}
        <span>{value}</span>
      </div>
    </div>
  );
}
