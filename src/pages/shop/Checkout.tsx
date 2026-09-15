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
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/contexts/AuthContext";
import { formatBDT } from "@/lib/format";
import { Loader2, Truck, Smartphone } from "lucide-react";

import { toast } from "sonner";

const schema = z.object({
  full_name: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^01[0-9]{9}$/, "Enter a valid BD phone (01XXXXXXXXX)"),
  district: z.string().trim().min(2).max(60),
  address: z.string().trim().min(5).max(300),
  notes: z.string().trim().max(500).optional(),
});

const WALLETS = [
  { value: "bkash", label: "bKash", number: "01700-000000" },
  { value: "nagad", label: "Nagad", number: "01700-000000" },
  { value: "rocket", label: "Rocket", number: "017000000001" },
];

export default function Checkout() {
  const { session } = useAuth();
  const { lines, subtotal, refresh } = useCart();
  const nav = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [method, setMethod] = useState<"cod" | "online">("cod");
  const [wallet, setWallet] = useState("bkash");
  const [txn, setTxn] = useState("");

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

  const shipping = subtotal >= 3000 ? 0 : 80;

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
    if (method === "online" && txn.trim().length < 6) {
      toast.error("Enter the transaction ID from your payment app");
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
      _payment_channel: method === "online" ? wallet : null,
      _payment_reference: method === "online" ? txn.trim() : null,
    } as any);
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await refresh();
    toast.success(method === "cod" ? "Order placed! Pay the courier on delivery." : "Order placed! We will confirm your payment shortly.");
    nav(`/account/orders/${data}`);

  };

  return (
    <PublicLayout>
      <Seo title="Checkout — Telecom.bd" description="Complete your order" path="/checkout" />
      <section className="container py-8">
        <h1 className="mb-6 font-display text-3xl font-bold">Checkout</h1>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card className="surface-card">
              <CardContent className="space-y-4 p-4">
                <h2 className="font-semibold">Shipping address</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="checkout-full-name">Full name</Label>
                    <Input id="checkout-full-name" name="full_name" autoComplete="name" value={form.full_name} onChange={setField("full_name")} maxLength={100} />
                  </div>
                  <div>
                    <Label htmlFor="checkout-phone">Phone (bKash preferred)</Label>
                    <Input id="checkout-phone" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={setField("phone")} placeholder="017XXXXXXXX" maxLength={11} />
                  </div>
                  <div>
                    <Label htmlFor="checkout-district">District</Label>
                    <Input id="checkout-district" name="district" autoComplete="address-level1" value={form.district} onChange={setField("district")} maxLength={60} />
                  </div>
                </div>
                <div>
                  <Label htmlFor="checkout-address">Address</Label>
                  <Textarea id="checkout-address" name="address" autoComplete="street-address" value={form.address} onChange={setField("address")} rows={2} maxLength={300} />
                </div>
                <div>
                  <Label htmlFor="checkout-notes">Order notes (optional)</Label>
                  <Textarea id="checkout-notes" name="notes" value={form.notes} onChange={setField("notes")} rows={2} maxLength={500} />
                </div>
              </CardContent>
            </Card>

            <Card className="surface-card">
              <CardContent className="space-y-3 p-4">
                <h2 className="font-semibold">Payment method</h2>

                <button
                  type="button"
                  onClick={() => setMethod("cod")}
                  className={`flex w-full items-center gap-3 rounded-md border p-3 text-left ${method === "cod" ? "border-primary/40 bg-primary/5" : "border-border"}`}
                >
                  <Truck className="h-5 w-5 text-primary" />
                  <div className="flex-1">
                    <div className="font-medium">Cash on delivery</div>
                    <div className="text-xs text-muted-foreground">
                      Pay the courier in cash when your parts arrive. Inspect before you pay.
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setMethod("online")}
                  className={`flex w-full items-center gap-3 rounded-md border p-3 text-left ${method === "online" ? "border-primary/40 bg-primary/5" : "border-border"}`}
                >
                  <Smartphone className="h-5 w-5 text-primary" />
                  <div className="flex-1">
                    <div className="font-medium">bKash / Nagad / Rocket</div>
                    <div className="text-xs text-muted-foreground">
                      Send the total, then enter the transaction ID. We confirm it before dispatch.
                    </div>
                  </div>
                </button>

                {method === "online" && (
                  <div className="space-y-3 rounded-md border border-border p-3">
                    <div className="flex flex-wrap gap-2">
                      {WALLETS.map((w) => (
                        <Button
                          key={w.value}
                          type="button"
                          size="sm"
                          variant={wallet === w.value ? "default" : "outline"}
                          onClick={() => setWallet(w.value)}
                        >
                          {w.label}
                        </Button>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Send <strong>{formatBDT(subtotal + shipping)}</strong> to{" "}
                      <strong>{WALLETS.find((w) => w.value === wallet)?.number}</strong> (Send Money), then paste the transaction ID below.
                    </p>
                    <div>
                      <Label htmlFor="checkout-txn">Transaction ID</Label>
                      <Input
                        id="checkout-txn"
                        value={txn}
                        onChange={(e) => setTxn(e.target.value)}
                        placeholder="e.g. 8N7A2K9QX1"
                        maxLength={40}
                      />
                    </div>
                  </div>
                )}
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
                <span>{shipping === 0 ? "Free" : formatBDT(shipping)}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-display text-lg font-bold">
                <span>Total</span>
                <span className="text-primary">{formatBDT(subtotal + shipping)}</span>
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
