import { useTranslation } from "@/contexts/LanguageContext";
import { buyerLabel, buyerError } from "@/lib/i18n";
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
import { Loader2, Truck, Smartphone, CreditCard } from "lucide-react";

import { toast } from "sonner";
import { WALLETS, FEATURES } from "@/config/site";
import { useShipping } from "@/hooks/useShipping";

export default function Checkout() {
  const { t, num, lang } = useTranslation();
  const money = (amount: Parameters<typeof formatBDT>[0]) => num(formatBDT(amount));

  const schema = z.object({
    full_name: z.string().trim().min(2, t("buyer.Enter your full name (2–100 characters)")).max(100, t("buyer.Enter your full name (2–100 characters)")),
    phone: z.string().trim().regex(/^01[0-9]{9}$/, t("buyer.Enter a valid BD phone (01XXXXXXXXX)")),
    district: z.string().trim().min(2, t("buyer.Enter your district (2–60 characters)")).max(60, t("buyer.Enter your district (2–60 characters)")),
    address: z.string().trim().min(5, t("buyer.Enter your address (5–300 characters)")).max(300, t("buyer.Enter your address (5–300 characters)")),
    notes: z.string().trim().max(500, t("buyer.Notes must be at most 500 characters")).optional(),
  });
  const { session } = useAuth();
  const { lines, subtotal, refresh } = useCart();
  const nav = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [method, setMethod] = useState<"cod" | "online" | "eps">("cod");
  const [wallet, setWallet] = useState("bkash");
  const [txn, setTxn] = useState("");

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    district: "",
    address: "",
    notes: "",
  });

  const { feeFor } = useShipping();

  if (!session) return <Navigate to="/auth?redirect=/checkout" replace />;

  const setField = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const shipping = feeFor(subtotal);

  const submit = async () => {
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    if (lines.length === 0) {
      toast.error(t("buyer.Your cart is empty"));
      return;
    }
    if (method === "online" && txn.trim().length < 6) {
      toast.error(t("buyer.Enter the transaction ID from your payment app"));
      return;
    }
    setSubmitting(true);
    const { data, error } = await supabase.rpc("checkout_cart", {
      _payment_method: method === "cod" ? "cod" : "online",
      _buyer_phone: parsed.data.phone,
      _shipping_address: {
        full_name: parsed.data.full_name,
        district: parsed.data.district,
        address: parsed.data.address,
      },
      _notes: parsed.data.notes ?? null,
      _payment_channel: method === "online" ? wallet : method === "eps" ? "eps" : null,
      _payment_reference: method === "online" ? txn.trim() : null,
    } as any);
    if (error) {
      setSubmitting(false);
      toast.error(buyerError(error.message, lang));
      return;
    }
    await refresh();
    if (method === "eps") {
      const { data: pay, error: payErr } = await supabase.functions.invoke("eps-initiate", {
        body: { order_id: data, origin: window.location.origin },
      });
      if (payErr || !pay?.redirect_url) {
        setSubmitting(false);
        toast.error(t("buyer.Order saved, but online payment could not start. Retry from your order page."));
        nav(`/account/orders/${data}`);
        return;
      }
      window.location.assign(pay.redirect_url);
      return;
    }
    setSubmitting(false);
    toast.success(method === "cod" ? t("buyer.Order placed! Pay the courier on delivery.") : t("buyer.Order placed! We will confirm your payment shortly."));
    nav(`/account/orders/${data}`);


  };

  return (
    <PublicLayout>
      <Seo title={`${t("buyer.Checkout")} — Telecom.bd`} description="Complete your order" path="/checkout" />
      <section className="container py-8">
        <h1 className="mb-6 font-display text-3xl font-bold">{t("buyer.Checkout")}</h1>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card className="surface-card">
              <CardContent className="space-y-4 p-4">
                <h2 className="font-semibold">{t("buyer.Shipping address")}</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="checkout-full-name">{t("buyer.Full name")}</Label>
                    <Input id="checkout-full-name" name="full_name" autoComplete="name" value={form.full_name} onChange={setField("full_name")} maxLength={100} />
                  </div>
                  <div>
                    <Label htmlFor="checkout-phone">{t("buyer.Phone (bKash preferred)")}</Label>
                    <Input id="checkout-phone" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={setField("phone")} placeholder="017XXXXXXXX" maxLength={11} />
                  </div>
                  <div>
                    <Label htmlFor="checkout-district">{t("buyer.District")}</Label>
                    <Input id="checkout-district" name="district" autoComplete="address-level1" value={form.district} onChange={setField("district")} maxLength={60} />
                  </div>
                </div>
                <div>
                  <Label htmlFor="checkout-address">{t("buyer.Address")}</Label>
                  <Textarea id="checkout-address" name="address" autoComplete="street-address" value={form.address} onChange={setField("address")} rows={2} maxLength={300} />
                </div>
                <div>
                  <Label htmlFor="checkout-notes">{t("buyer.Order notes (optional)")}</Label>
                  <Textarea id="checkout-notes" name="notes" value={form.notes} onChange={setField("notes")} rows={2} maxLength={500} />
                </div>
              </CardContent>
            </Card>

            <Card className="surface-card">
              <CardContent className="space-y-3 p-4">
                <h2 className="font-semibold">{t("buyer.Payment method")}</h2>

                <Button
                  variant="outline"
                  aria-pressed={method === "cod"}
                  type="button"
                  onClick={() => setMethod("cod")}
                  className={`flex h-auto w-full items-center gap-3 whitespace-normal rounded-md border p-3 text-left ${method === "cod" ? "border-primary/40 bg-primary/5" : "border-border"}`}
                >
                  <Truck className="h-5 w-5 text-primary" />
                  <div className="flex-1">
                    <div className="font-medium">{t("buyer.Cash on delivery")}</div>
                    <div className="text-xs text-muted-foreground">
                      {t("buyer.Pay the courier in cash when your parts arrive. Inspect before you pay.")}
                    </div>
                  </div>
                </Button>

                {FEATURES.onlinePayments && (
                  <Button
                    variant="outline"
                    aria-pressed={method === "eps"}
                    type="button"
                    onClick={() => setMethod("eps")}
                    className={`flex h-auto w-full items-center gap-3 whitespace-normal rounded-md border p-3 text-left ${method === "eps" ? "border-primary/40 bg-primary/5" : "border-border"}`}
                  >
                    <CreditCard className="h-5 w-5 text-primary" />
                    <div className="flex-1">
                      <div className="font-medium">{t("buyer.Pay online (EPS)")}</div>
                      <div className="text-xs text-muted-foreground">
                        {t("buyer.bKash, Nagad, Rocket, cards or bank — confirmed instantly.")}
                      </div>
                    </div>
                  </Button>
                )}

                <Button
                  variant="outline"
                  aria-pressed={method === "online"}
                  type="button"
                  onClick={() => setMethod("online")}
                  className={`flex h-auto w-full items-center gap-3 whitespace-normal rounded-md border p-3 text-left ${method === "online" ? "border-primary/40 bg-primary/5" : "border-border"}`}
                >
                  <Smartphone className="h-5 w-5 text-primary" />
                  <div className="flex-1">
                    <div className="font-medium">{t("buyer.bKash / Nagad / Rocket")}</div>
                    <div className="text-xs text-muted-foreground">
                      {t("buyer.Send the total, then enter the transaction ID. We confirm it before dispatch.")}
                    </div>
                  </div>
                </Button>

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
                          {buyerLabel(w.label, lang)}
                        </Button>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("buyer.Send {amount} to {number} (Send Money), then paste the transaction ID below.", { amount: money(subtotal + shipping), number: WALLETS.find((w) => w.value === wallet)?.number ?? "" })}
                    </p>
                    <div>
                      <Label htmlFor="checkout-txn">{t("buyer.Transaction ID")}</Label>
                      <Input
                        id="checkout-txn"
                        value={txn}
                        onChange={(e) => setTxn(e.target.value)}
                        placeholder={t("buyer.e.g. 8N7A2K9QX1")}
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
              <h2 className="font-semibold">{t("buyer.Order summary")}</h2>
              <div className="space-y-1 text-sm">
                {lines.map((l) => (
                  <div key={l.id} className="flex justify-between gap-2">
                    <span className="line-clamp-1 text-muted-foreground">
                      {l.product?.title} × {num(l.qty)}
                    </span>
                    <span>{money(Number(l.unit_price_snapshot) * l.qty)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between border-t border-border pt-2 text-sm">
                <span className="text-muted-foreground">{t("buyer.Subtotal")}</span>
                <span>{money(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{t("buyer.Shipping")}</span>
                <span>{shipping === 0 ? t("buyer.Free") : money(shipping)}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-display text-lg font-bold">
                <span>{t("buyer.Total")}</span>
                <span className="text-primary">{money(subtotal + shipping)}</span>
              </div>

              <Button
                onClick={submit}
                disabled={submitting || lines.length === 0}
                className="w-full bg-gradient-primary shadow-glow hover:opacity-90"
              >
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t("buyer.Place order")}
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>
    </PublicLayout>
  );
}
