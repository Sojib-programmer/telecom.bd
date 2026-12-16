import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { TopNav } from "@/components/TopNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatusBadge } from "@/components/StatusBadge";
import { QUALITY_OPTIONS } from "@/lib/types";
import { formatBDT, timeAgo } from "@/lib/format";
import { toast } from "sonner";
import { ArrowLeft, Loader2 } from "lucide-react";

const schema = z.object({
  supplier_price: z.coerce.number().positive().max(10_000_000),
  eta_hours: z.coerce.number().int().positive().max(720),
  quality_tier: z.enum(["oem", "high_copy", "copy"]),
  notes: z.string().max(500).optional().or(z.literal("")),
});

export default function SupplierRequestDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [request, setRequest] = useState<any | null>(null);
  const [supplier, setSupplier] = useState<any | null>(null);
  const [marginPct, setMarginPct] = useState(10);
  const [existingQuote, setExistingQuote] = useState<any | null>(null);
  const [form, setForm] = useState({ supplier_price: "", eta_hours: "", quality_tier: "oem" as any, notes: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user || !id) return;
    const load = async () => {
      const [s, r] = await Promise.all([
        supabase.rpc("my_supplier_profile" as any).maybeSingle(),
        supabase.from("requests").select("*").eq("id", id).maybeSingle(),
      ]);
      const sd = s.data as any;
      setSupplier(sd); setRequest(r.data);
      if (sd && r.data) {
        const { data: existing } = await supabase.from("quotes").select("*").eq("request_id", r.data.id).eq("supplier_id", sd.id).maybeSingle();
        setExistingQuote(existing);
        // Get margin
        const { data: rules } = await supabase.from("commission_rules").select("margin_percent,urgency,category_id").eq("is_active", true);
        const match = rules?.find((x: any) => (x.category_id === r.data.category_id || !x.category_id) && (!x.urgency || x.urgency === r.data.urgency));
        if (match) setMarginPct(Number(match.margin_percent));
      }
    };
    load();
  }, [user, id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplier || !request) return;
    const parsed = schema.safeParse(form);
    if (!parsed.success) { toast.error(parsed.error.errors[0].message); return; }
    setBusy(true);
    const supplierPrice = parsed.data.supplier_price;
    const buyerPrice = Math.round(supplierPrice * (1 + marginPct / 100));
    const margin = buyerPrice - supplierPrice;

    const { error } = await supabase.from("quotes").insert({
      request_id: request.id,
      supplier_id: supplier.id,
      supplier_price: supplierPrice,
      buyer_price: buyerPrice, // recomputed server-side by commission trigger
      margin_amount: margin,
      eta_hours: parsed.data.eta_hours,
      quality_tier: parsed.data.quality_tier,
      notes: parsed.data.notes || null,
      status: "pending",
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    // Mark request as quoted if still open
    if (request.status === "open") {
      await supabase.from("requests").update({ status: "quoted" }).eq("id", request.id);
    }
    toast.success("Quote submitted");
    nav("/supplier/requests");
  };

  if (!request) return <div className="flex min-h-screen flex-col"><TopNav /><div className="container py-12 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></div></div>;

  const previewBuyer = form.supplier_price ? Math.round(Number(form.supplier_price) * (1 + marginPct / 100)) : 0;

  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <main className="container max-w-2xl py-6">
        <Button variant="ghost" size="sm" onClick={() => nav(-1)} className="mb-4"><ArrowLeft className="mr-1 h-4 w-4" /> Back</Button>

        <Card className="surface-card">
          <CardHeader>
            <div className="flex items-start justify-between gap-2">
              <div>
                <CardTitle className="font-display">{request.device_model_text}</CardTitle>
                <p className="mt-1 text-muted-foreground">{request.part_description}</p>
              </div>
              <StatusBadge kind="request" value={request.status} />
            </div>
          </CardHeader>
          <CardContent className="text-sm">
            <div className="grid gap-2 sm:grid-cols-3">
              <div><span className="text-muted-foreground">Urgency:</span> {request.urgency}</div>
              <div><span className="text-muted-foreground">Quality:</span> {request.preferred_quality ?? "any"}</div>
              <div><span className="text-muted-foreground">District:</span> {request.district ?? "—"}</div>
            </div>
            {request.notes && <p className="mt-3 rounded-md bg-secondary/40 p-3 text-muted-foreground">{request.notes}</p>}
            <p className="mt-3 text-xs text-muted-foreground">Submitted {timeAgo(request.created_at)}</p>
          </CardContent>
        </Card>

        {existingQuote ? (
          <Card className="surface-card mt-6 border-primary/30">
            <CardHeader><CardTitle className="text-base">Your quote</CardTitle></CardHeader>
            <CardContent className="text-sm">
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                <div><span className="text-muted-foreground">Your price:</span> {formatBDT(existingQuote.supplier_price)}</div>
                <div><span className="text-muted-foreground">Buyer price:</span> {formatBDT(existingQuote.buyer_price)}</div>
                <div><span className="text-muted-foreground">ETA:</span> {existingQuote.eta_hours}h</div>
                <div><StatusBadge kind="quote" value={existingQuote.status} /></div>
              </div>
            </CardContent>
          </Card>
        ) : supplier?.approval_status === "approved" ? (
          <Card className="surface-card mt-6">
            <CardHeader><CardTitle className="text-base">Submit a quote</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={submit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Your price (৳) *</Label>
                    <Input type="number" min={1} step="1" value={form.supplier_price} onChange={(e) => setForm({ ...form, supplier_price: e.target.value })} required />
                    {previewBuyer > 0 && <p className="text-xs text-muted-foreground">Buyer pays: <span className="font-medium text-primary-glow">{formatBDT(previewBuyer)}</span> (incl. {marginPct}% platform margin)</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label>ETA (hours) *</Label>
                    <Input type="number" min={1} max={720} value={form.eta_hours} onChange={(e) => setForm({ ...form, eta_hours: e.target.value })} required />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Quality tier *</Label>
                  <Select value={form.quality_tier} onValueChange={(v: any) => setForm({ ...form, quality_tier: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{QUALITY_OPTIONS.map((q) => <SelectItem key={q.value} value={q.value}>{q.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Notes (optional)</Label>
                  <Textarea rows={2} maxLength={500} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
                <Button type="submit" disabled={busy} className="w-full bg-gradient-primary shadow-glow">
                  {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Submit quote
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : (
          <Card className="surface-card mt-6 border-warning/30">
            <CardContent className="p-5 text-sm">Approval required before quoting. Admin will review your application shortly.</CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
