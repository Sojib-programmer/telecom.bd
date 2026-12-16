import { useTranslation } from "@/contexts/LanguageContext";
import { buyerError } from "@/lib/i18n";
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCart, clearGuestCart } from "@/hooks/useCart";
import { isSampleSeller, useVerifiedSellerIds } from "@/hooks/useVerifiedSellers";
import { useAuth } from "@/contexts/AuthContext";
import { formatBDT } from "@/lib/format";
import { cleanTitle } from "@/lib/display";
import { Loader2, Truck, CheckCircle2 } from "lucide-react";

import { toast } from "sonner";
import { useShipping } from "@/hooks/useShipping";
import { BD_DISTRICTS } from "@/lib/types";

export default function Checkout() {
  const { t, num, lang } = useTranslation();
  const money = (amount: Parameters<typeof formatBDT>[0]) => num(formatBDT(amount));

  const schema = z.object({
    full_name: z.string().trim().min(2, t("buyer.Enter your full name (2–100 characters)")).max(100, t("buyer.Enter your full name (2–100 characters)")),
    phone: z.string().trim().regex(/^01[0-9]{9}$/, t("buyer.Enter a valid BD phone (01XXXXXXXXX)")),
    district: z.string().trim().min(2, t("buyer.Enter your district (2–60 characters)")).max(60, t("buyer.Enter your district (2–60 characters)")),
    address: z.string().trim().min(5, t("buyer.Enter your address (5–300 characters)")).max(300, t("buyer.Enter your address (5–300 characters)")),
    notes: z.string().trim().max(500, t("buyer.Notes must be at most 500 characters")).optional(),
    email: z.string().trim().email().max(120).optional().or(z.literal("")),
  });
  const { session } = useAuth();
  const { lines, subtotal, refresh, loading: cartLoading } = useCart();
  const nav = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState<{ orderNumber: string } | null>(null);

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    district: "",
    address: "",
    notes: "",
    email: "",
  });

  const { feeFor } = useShipping();
  const verifiedIds = useVerifiedSellerIds();
  const hasSample = lines.some((l) => isSampleSeller(l.product?.seller_id, verifiedIds));

  const setField = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const shipping = feeFor(subtotal);

  const submit = async () => {
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    if (hasSample) {
      toast.error(t("buyer.Sample warning"));
      return;
    }
    if (lines.length === 0) {
      toast.error(t("buyer.Your cart is empty"));
      return;
    }
    const notesWithEmail = [parsed.data.email ? `Email: ${parsed.data.email}` : "", parsed.data.notes ?? ""].filter(Boolean).join("\n") || null;
    setSubmitting(true);
    if (!session) {
      // Guest COD checkout: no account needed. The server function prices
      // every line live, checks stock and creates the order (COD only).
      // Requires the guest_checkout_cart function in Supabase — see
      // supabase-changes-needed.md §1.
      const { data, error } = await supabase.rpc("guest_checkout_cart", {
        _full_name: parsed.data.full_name,
        _buyer_phone: parsed.data.phone,
        _district: parsed.data.district,
        _address: parsed.data.address,
        _items: lines.map((l) => ({ product_id: l.product_id, qty: l.qty })),
        _notes: notesWithEmail,
      });
      if (error) {
        setSubmitting(false);
        toast.error(buyerError(error.message, lang));
        return;
      }
      clearGuestCart();
      await refresh();
      setSubmitting(false);
      const orderNumber = (data as { order_number?: string } | null)?.order_number;
      setPlaced({ orderNumber: orderNumber ?? "" });
      return;
    }
    const { data, error } = await supabase.rpc("checkout_cart", {
      _payment_method: "cod",
      _buyer_phone: parsed.data.phone,
      _shipping_address: {
        full_name: parsed.data.full_name,
        district: parsed.data.district,
        address: parsed.data.address,
      },
      _notes: notesWithEmail,
      _payment_channel: null,
      _payment_reference: null,
    } as any);
    if (error) {
      setSubmitting(false);
      toast.error(buyerError(error.message, lang));
      return;
    }
    await refresh();
    setSubmitting(false);
    toast.success(t("buyer.Order placed! Pay the courier on delivery."));
    nav(`/account/orders/${data}`);


  };

  if (placed) {
    return (
      <PublicLayout>
        <Seo title={`${t("buyer.Order confirmed!")} — Telecom.bd`} description="Your order is placed" path="/checkout" />
        <section className="container py-8">
          <Card className="surface-card mx-auto max-w-lg">
            <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
              <CheckCircle2 className="h-10 w-10 text-primary-glow" />
              <h1 className="font-display text-2xl font-bold">{t("buyer.Order confirmed!")}</h1>
              {placed.orderNumber && (
                <p className="text-sm text-muted-foreground">
                  {t("buyer.Your order number is {number}", { number: placed.orderNumber })}
                </p>
              )}
              <p className="text-sm text-muted-foreground">{t("buyer.We will call you to confirm your order.")}</p>
              <p className="text-sm text-muted-foreground">
                {t("buyer.Save your order number — you can track it after signing in.")}
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                <Button asChild className="bg-gradient-primary shadow-glow hover:opacity-90">
                  <Link to="/shop">{t("buyer.Continue shopping")}</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/auth">{t("buyer.Sign in to see your orders")}</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </section>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <Seo title={`${t("buyer.Checkout")} — Telecom.bd`} description="Complete your order" path="/checkout" />
      <section className="container py-8">
        <h1 className="mb-6 font-display text-3xl font-bold">{t("buyer.Checkout")}</h1>
        {!session && (
          <p className="mb-6 -mt-4 text-sm text-muted-foreground">
            {t("buyer.Checking out as a guest — no account needed.")}
          </p>
        )}

        <form
          className="grid gap-6 lg:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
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
                    <Label htmlFor="checkout-phone">{t("buyer.Phone")}</Label>
                    <Input id="checkout-phone" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={setField("phone")} placeholder="017XXXXXXXX" maxLength={11} />
                  </div>
                  <div>
                    <Label htmlFor="checkout-district">{t("buyer.District")}</Label>
                    <select
                      id="checkout-district"
                      name="district"
                      aria-label={t("buyer.District")}
                      value={form.district}
                      onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <option value="">{t("buyer.Select your district")}</option>
                      {BD_DISTRICTS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="checkout-email">{t("buyer.Email (optional, for order updates)")}</Label>
                  <Input id="checkout-email" name="email" type="email" autoComplete="email" value={form.email} onChange={setField("email")} maxLength={120} />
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

                <div className="flex w-full items-center gap-3 rounded-md border border-primary/40 bg-primary/5 p-3">
                  <Truck className="h-5 w-5 shrink-0 text-primary-glow" />
                  <div className="flex-1">
                    <div className="font-medium">{t("buyer.Cash on delivery")}</div>
                    <div className="text-xs text-muted-foreground">
                      {t("buyer.Pay the courier in cash when your parts arrive. Inspect before you pay.")}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

          </div>

          <Card className="surface-card h-fit">
            <CardContent className="space-y-3 p-4">
              <h2 className="font-semibold">{t("buyer.Order summary")}</h2>
              {cartLoading ? (
                <div className="space-y-2" aria-busy="true" aria-label={t("buyer.Order summary")}>
                  <div className="h-4 animate-pulse rounded bg-secondary/60" />
                  <div className="h-4 animate-pulse rounded bg-secondary/60" />
                  <div className="h-6 animate-pulse rounded bg-secondary/60" />
                </div>
              ) : (<>
              <div className="space-y-1 text-sm">
                {lines.map((l) => (
                  <div key={l.id} className="flex justify-between gap-2">
                    <span className="line-clamp-1 text-muted-foreground">
                      {cleanTitle(l.product?.title ?? "")} × {num(l.qty)}
                      {isSampleSeller(l.product?.seller_id, verifiedIds) && (
                        <span className="ml-2 rounded bg-warning px-1.5 py-0.5 text-[10px] font-bold uppercase text-black">{t("buyer.Sample short")}</span>
                      )}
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
                <span className="text-primary-glow">{money(subtotal + shipping)}</span>
              </div>

              {hasSample && (
                <p role="alert" className="rounded-md border border-warning/40 bg-warning/15 p-2 text-xs font-medium text-warning">
                  {t("buyer.Sample warning")}{" "}
                  <Link to="/request-part" className="underline">{t("buyer.Request this part instead")}</Link>
                </p>
              )}
              <Button
                type="submit"
                disabled={submitting || lines.length === 0 || hasSample}
                className="w-full bg-gradient-primary shadow-glow hover:opacity-90"
              >
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t("buyer.Place order")}
              </Button>
              </>)}
            </CardContent>
          </Card>
        </form>
      </section>
    </PublicLayout>
  );
}
