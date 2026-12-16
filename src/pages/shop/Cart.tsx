import { useTranslation } from "@/contexts/LanguageContext";
import { buyerLabel, buyerError } from "@/lib/i18n";
import { ProductImage } from "@/components/ProductImage";
import { Link, useNavigate } from "react-router-dom";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/useCart";
import { isSampleSeller, useVerifiedSellerIds } from "@/hooks/useVerifiedSellers";
import { useShipping } from "@/hooks/useShipping";
import { formatBDT } from "@/lib/format";
import { cleanTitle } from "@/lib/display";
import { Minus, Plus, ShoppingCart, Trash2, Package } from "lucide-react";

export default function Cart() {
  const { t, num, lang } = useTranslation();
  const money = (amount: Parameters<typeof formatBDT>[0]) => num(formatBDT(amount));
  const { lines, updateQty, removeLine, subtotal, loading, error, refresh } = useCart();
  const { feeFor, freeAboveBdt } = useShipping();
  const verifiedIds = useVerifiedSellerIds();
  const hasSample = lines.some((l) => isSampleSeller(l.product?.seller_id, verifiedIds));
  const nav = useNavigate();

  const shipping = lines.length === 0 ? 0 : feeFor(subtotal);

  const goToCheckout = () => {
    nav("/checkout");
  };

  return (
    <PublicLayout>
      <Seo title={`${t("buyer.Your cart")} — Telecom.bd`} description={t("buyer.Your cart")} path="/cart" />
      <section className="container py-8">
        <h1 className="mb-6 font-display text-3xl font-bold">{t("buyer.Your cart")}</h1>

        {error ? (
          <Card className="surface-card">
            <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="text-sm text-muted-foreground">
                {t("buyer.We couldn't load your cart just now. Check your connection and try again.")}
              </p>
              <Button variant="outline" onClick={() => refresh()}>{t("buyer.Try again")}</Button>
            </CardContent>
          </Card>
        ) : loading ? (
          <div className="space-y-3" role="status" aria-label="Loading cart">{[0,1,2].map(i=><div key={i} className="h-28 animate-pulse rounded-lg border border-border bg-secondary" />)}</div>
        ) : lines.length === 0 ? (
          <Card className="surface-card">
            <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
              <ShoppingCart className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">{t("buyer.Your cart is empty.")}</p>
              <Button asChild variant="link"><Link to="/shop">{t("buyer.Browse products")}</Link></Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-3 lg:col-span-2">
              {lines.map((l) => {
                const p = l.product;
                if (!p) return null;
                const lineTotal = Number(l.unit_price_snapshot) * l.qty;
                return (
                  <Card key={l.id} className="surface-card">
                    <CardContent className="flex gap-3 p-3">
                      <Link
                        to={`/shop/product/${p.slug ?? p.id}`}
                        className="h-20 w-20 shrink-0 overflow-hidden rounded bg-secondary/30"
                      >
                        <ProductImage src={p.images?.[0]} alt={p.title} className="h-full w-full object-cover" />
                      </Link>
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <Link to={`/shop/product/${p.slug ?? p.id}`} className="line-clamp-2 text-sm font-medium hover:text-primary-glow-glow">
                            {cleanTitle(p.title)}
                          </Link>
                          <div className="mt-0.5 text-xs text-muted-foreground">
                            {t("buyer.{price} each", {price: money(l.unit_price_snapshot)})}
                            {isSampleSeller(p.seller_id, verifiedIds) && (
                              <span className="ml-2 rounded bg-warning px-1.5 py-0.5 text-[10px] font-bold uppercase text-black">{t("buyer.Sample short")}</span>
                            )}
                          </div>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center rounded-md border border-border">
                            <Button variant="ghost" size="icon" className="h-11 w-11" aria-label={t("buyer.Decrease quantity of {name}", {name: p.title})} onClick={() => updateQty(l.id, l.qty - 1)}>
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="w-8 text-center text-sm" aria-live="polite">{num(l.qty)}</span>
                            <Button variant="ghost" size="icon" className="h-11 w-11" aria-label={t("buyer.Increase quantity of {name}", {name: p.title})} onClick={() => updateQty(l.id, Math.min(p.stock_qty, l.qty + 1))}>
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-display font-bold text-primary-glow">{money(lineTotal)}</span>
                            <Button variant="ghost" size="icon" aria-label={t("buyer.Remove {name} from cart", {name: p.title})} onClick={() => removeLine(l.id)}>
                              <Trash2 className="h-4 w-4 text-muted-foreground" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <Card className="surface-card h-fit">
              <CardContent className="space-y-3 p-4">
                <h2 className="font-semibold">{t("buyer.Order summary")}</h2>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t("buyer.Subtotal")}</span>
                  <span>{money(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{t("buyer.Shipping")}</span>
                  <span>{shipping === 0 ? t("buyer.Free") : money(shipping)}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-3 font-display text-lg font-bold">
                  <span>{t("buyer.Total")}</span>
                  <span className="text-primary-glow">{money(subtotal + shipping)}</span>
                </div>
                <div className="space-y-1.5 text-xs text-muted-foreground">
                  <p>{subtotal >= freeAboveBdt
                    ? t("buyer.You have free delivery")
                    : t("buyer.Add {amount} more for free delivery", { amount: money(freeAboveBdt - subtotal) })}</p>
                  <div className="h-1.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={Math.min(100, Math.round((subtotal / freeAboveBdt) * 100))} aria-valuemin={0} aria-valuemax={100}>
                    <div className="h-full bg-primary transition-all" style={{ width: `${Math.min(100, (subtotal / freeAboveBdt) * 100)}%` }} />
                  </div>
                  <p>{t("buyer.Cash on delivery — pay when your order arrives. Delivery in Dhaka 1–2 days, outside Dhaka 2–4 days.")}</p>
                </div>
                {hasSample && (
                  <p role="note" className="rounded-md border-2 border-warning bg-warning/20 p-3 text-sm font-semibold text-warning">
                    {t("buyer.Sample warning")} <Link to="/request-part" className="underline">{t("buyer.Request this part instead")}</Link>
                  </p>
                )}
                {hasSample ? (
                  <>
                    <Button className="w-full" disabled aria-disabled="true">{t("buyer.Checkout")}</Button>
                    <Button asChild className="w-full bg-gradient-primary shadow-glow hover:opacity-90">
                      <Link to="/request-part">{t("buyer.Request this part instead")}</Link>
                    </Button>
                  </>
                ) : (
                  <Button className="w-full bg-gradient-primary shadow-glow hover:opacity-90" onClick={goToCheckout}>
                    {t("buyer.Checkout")}
                  </Button>
                )}
                <Button asChild variant="ghost" className="w-full">
                  <Link to="/shop">{t("buyer.Continue shopping")}</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
