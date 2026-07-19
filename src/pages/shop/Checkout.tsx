import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/contexts/AuthContext";
import { formatBDT } from "@/lib/format";
import { Loader2, Truck, Wallet } from "lucide-react";
import { toast } from "sonner";

const schema = z.object({
  full_name: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^01[0-9]{9}$/, "Enter a valid BD phone (01XXXXXXXXX)"),
  district: z.string().trim().min(2).max(60),
  address: z.string().trim().min(5).max(300),
  notes: z.string().trim().max(500).optional(),
});

export default function Checkout() {
  const { session } = useAuth();
  const { lines, subtotal, refresh } = useCart();
  const nav = useNavigate();
  const [method, setMethod] = useState<"cod" | "online">("cod");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    district: "",
    address: "",
    notes: "",
  });

  if (!session) return <Navigate to="/auth?redirect=/checkout" replace />;

  const setField = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async () => {
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    if (lines.length === 0) {
      toast.error("Your cart is empty");
      return;
    }
    setSubmitting(true);
    const { data, error } = await supabase.rpc("checkout_cart", {
      _payment_method: method,
      _buyer_phone: parsed.data.phone,
      _shipping_address: {
        full_name: parsed.data.full_name,
        district: parsed.data.district,
        address: parsed.data.address,
      },
      _notes: parsed.data.notes ?? null,
    });
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await refresh();
    if (method === "online") {
      toast.info("Online payment isn't wired yet — order placed as pending.");
    } else {
      toast.success("Order placed! Sellers will pack & dispatch.");
    }
    nav(`/account/orders/${data}`);
  };

  return (
    <PublicLayout>
      <Seo title="Checkout — Telecom.bd" description="Complete your order" canonical="/checkout" />
      <section className="container py-8">
        <h1 className="mb-6 font-display text-3xl font-bold">Checkout</h1>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card className="surface-card">
              <CardContent className="space-y-4 p-4">
                <h2 className="font-semibold">Shipping address</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label>Full name</Label>
                    <Input value={form.full_name} onChange={setField("full_name")} maxLength={100} />
                  </div>
                  <div>
                    <Label>Phone (bKash preferred)</Label>
                    <Input value={form.phone} onChange={setField("phone")} placeholder="017XXXXXXXX" maxLength={11} />
                  </div>
                  <div>
                    <Label>District</Label>
                    <Input value={form.district} onChange={setField("district")} maxLength={60} />
                  </div>
                </div>
                <div>
                  <Label>Address</Label>
                  <Textarea value={form.address} onChange={setField("address")} rows={2} maxLength={300} />
                </div>
                <div>
                  <Label>Order notes (optional)</Label>
                  <Textarea value={form.notes} onChange={setField("notes")} rows={2} maxLength={500} />
                </div>
              </CardContent>
            </Card>

            <Card className="surface-card">
              <CardContent className="space-y-3 p-4">
                <h2 className="font-semibold">Payment method</h2>
                <RadioGroup value={method} onValueChange={(v) => setMethod(v as any)} className="space-y-2">
                  <label className="flex cursor-pointer items-center gap-3 rounded-md border border-border p-3 hover:border-primary/40">
                    <RadioGroupItem value="cod" />
                    <Truck className="h-5 w-5 text-primary" />
                    <div className="flex-1">
                      <div className="font-medium">Cash on delivery</div>
                      <div className="text-xs text-muted-foreground">Pay the courier in cash on receipt.</div>
                    </div>
                  </label>
                  <label className="flex cursor-pointer items-center gap-3 rounded-md border border-border p-3 hover:border-primary/40">
                    <RadioGroupItem value="online" />
                    <Wallet className="h-5 w-5 text-primary" />
                    <div className="flex-1">
                      <div className="font-medium">Online payment</div>
                      <div className="text-xs text-muted-foreground">bKash / card (coming soon — placed as pending).</div>
                    </div>
                  </label>
                </RadioGroup>
              </CardContent>
            </Card>
          </div>

          <Card className="surface-card h-fit">
            <CardContent className="space-y-3 p-4">
              <h2 className="font-semibold">Order summary</h2>
              <div className="space-y-1 text-sm">
                {lines.map((l) => (
                  <div key={l.id} className="flex justify-between gap-2">
                    <span className="line-clamp-1 text-muted-foreground">
                      {l.product?.title} × {l.qty}
                    </span>
                    <span>{formatBDT(Number(l.unit_price_snapshot) * l.qty)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between border-t border-border pt-2 text-sm">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatBDT(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Shipping</span>
                <span className="text-muted-foreground">Paid on delivery</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-display text-lg font-bold">
                <span>Total</span>
                <span className="text-primary">{formatBDT(subtotal)}</span>
              </div>
              <Button
                onClick={submit}
                disabled={submitting || lines.length === 0}
                className="w-full bg-gradient-primary shadow-glow hover:opacity-90"
              >
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Place order
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>
    </PublicLayout>
  );
}
