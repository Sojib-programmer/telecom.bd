import { Link, useNavigate } from "react-router-dom";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/contexts/AuthContext";
import { formatBDT } from "@/lib/format";
import { Minus, Plus, ShoppingCart, Trash2, Package } from "lucide-react";

export default function Cart() {
  const { session } = useAuth();
  const { lines, updateQty, removeLine, subtotal, loading, error, refresh } = useCart();
  const nav = useNavigate();

  const goToCheckout = () => {
    if (!session) {
      nav("/auth?redirect=" + encodeURIComponent("/checkout"));
      return;
    }
    nav("/checkout");
  };

  return (
    <PublicLayout>
      <Seo title="Cart — Telecom.bd" description="Your cart" path="/cart" />
      <section className="container py-8">
        <h1 className="mb-6 font-display text-3xl font-bold">Your cart</h1>

        {error ? (
          <Card className="surface-card">
            <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="text-sm text-muted-foreground">
                We couldn't load your cart just now. Check your connection and try again.
              </p>
              <Button variant="outline" onClick={() => refresh()}>Try again</Button>
            </CardContent>
          </Card>
        ) : loading ? (
          <div className="h-32 animate-pulse rounded-lg bg-secondary/40" />
        ) : lines.length === 0 ? (
          <Card className="surface-card">
            <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
              <ShoppingCart className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Your cart is empty.</p>
              <Button asChild variant="link"><Link to="/shop">Browse products</Link></Button>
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
                        {p.images?.[0] ? (
                          <img src={p.images[0]} alt={p.title} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <Package className="h-6 w-6 text-muted-foreground/40" />
                          </div>
                        )}
                      </Link>
                      <div className="flex flex-1 flex-col justify-between">
                        <div>
                          <Link to={`/shop/product/${p.slug ?? p.id}`} className="line-clamp-2 text-sm font-medium hover:text-primary">
                            {p.title}
                          </Link>
                          <div className="mt-0.5 text-xs text-muted-foreground">
                            {formatBDT(l.unit_price_snapshot)} each
                          </div>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center rounded-md border border-border">
                            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Decrease quantity of ${p.title}`} onClick={() => updateQty(l.id, l.qty - 1)}>
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="w-8 text-center text-sm" aria-live="polite">{l.qty}</span>
                            <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Increase quantity of ${p.title}`} onClick={() => updateQty(l.id, Math.min(p.stock_qty, l.qty + 1))}>
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-display font-bold">{formatBDT(lineTotal)}</span>
                            <Button variant="ghost" size="icon" aria-label={`Remove ${p.title} from cart`} onClick={() => removeLine(l.id)}>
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
                <h2 className="font-semibold">Order summary</h2>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>{formatBDT(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Shipping</span>
                  <span className="text-muted-foreground">Calculated at checkout</span>
                </div>
                <div className="flex justify-between border-t border-border pt-3 font-display text-lg font-bold">
                  <span>Total</span>
                  <span className="text-primary">{formatBDT(subtotal)}</span>
                </div>
                <Button className="w-full bg-gradient-primary shadow-glow hover:opacity-90" onClick={goToCheckout}>
                  {session ? "Checkout" : "Sign in to checkout"}
                </Button>
                <Button asChild variant="ghost" className="w-full">
                  <Link to="/shop">Continue shopping</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
