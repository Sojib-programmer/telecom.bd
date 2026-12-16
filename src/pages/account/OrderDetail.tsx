import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatBDT, timeAgo } from "@/lib/format";
import { Loader2, Package, MessageCircle, Mail } from "lucide-react";
import { SITE, supportWaLink, SUPPORT_WHATSAPP_IS_PLACEHOLDER } from "@/config/site";


export default function OrderDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id || !user) return;
    supabase
      .from("marketplace_orders")
      .select("*,items:marketplace_order_items(*,seller:suppliers(business_name,slug))")
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => {
        setOrder(data);
        setLoading(false);
      });
  }, [id, user]);

  if (loading) {
    return (
      <PublicLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary-glow" />
        </div>
      </PublicLayout>
    );
  }

  if (!order) {
    return (
      <PublicLayout>
        <div className="container py-20 text-center">
          <p className="text-muted-foreground">Order not found.</p>
          <Link to="/account/orders" className="mt-4 inline-block text-primary underline">Back to orders</Link>
        </div>
      </PublicLayout>
    );
  }

  const addr = order.shipping_address ?? {};

  return (
    <PublicLayout>
      <Seo title={`Order #${order.id.slice(0, 8)} — Telecom.bd`} description="Order detail" path={`/account/orders/${order.id}`} />
      <section className="container py-8">
        <Link to="/account/orders" className="text-sm text-muted-foreground hover:text-foreground">← All orders</Link>
        <div className="mt-3 mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold">Order #{order.id.slice(0, 8)}</h1>
            <p className="text-sm text-muted-foreground">Placed {timeAgo(order.placed_at)}</p>
          </div>
          <div className="flex gap-2">
            <Badge variant="secondary" className="uppercase">{order.payment_method}</Badge>
            <Badge variant="outline" className="uppercase">{order.payment_status}</Badge>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            {order.items?.map((it: any) => (
              <Card key={it.id} className="surface-card">
                <CardContent className="flex gap-3 p-3">
                  <div className="grid h-16 w-16 shrink-0 place-items-center rounded bg-secondary/30">
                    <Package className="h-6 w-6 text-muted-foreground/50" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium">{it.title_snapshot}</div>
                    <div className="text-xs text-muted-foreground">
                      Sold by {it.seller?.business_name ?? "—"} · Qty {it.qty}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="uppercase text-[9px]">{it.fulfilment_status}</Badge>
                      {it.courier && (
                        <span className="text-[10px] text-muted-foreground">
                          {it.courier} {it.tracking_code && `· ${it.tracking_code}`}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display font-bold">{formatBDT(it.line_total_bdt)}</div>
                    <div className="text-[10px] text-muted-foreground">{formatBDT(it.unit_price_bdt)} × {it.qty}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="space-y-4">
            <Card className="surface-card">
              <CardContent className="space-y-1 p-4 text-sm">
                <h2 className="mb-2 font-semibold">Ship to</h2>
                <div>{addr.full_name}</div>
                <div className="text-muted-foreground">{addr.address}</div>
                <div className="text-muted-foreground">{addr.district}</div>
                <div className="mt-2 text-muted-foreground">{order.buyer_phone}</div>
              </CardContent>
            </Card>

            <Card className="surface-card">
              <CardContent className="space-y-2 p-4 text-sm">
                <h2 className="mb-2 font-semibold">Summary</h2>
                <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatBDT(order.subtotal_bdt)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Shipping</span><span>{formatBDT(order.shipping_fee_bdt ?? 0)}</span></div>
                <div className="flex justify-between border-t border-border pt-2 font-display text-base font-bold">
                  <span>Total</span><span className="text-primary-glow">{formatBDT(order.total_bdt)}</span>
                </div>
                {order.payment_method === "cod" && (
                  <p className="pt-1 text-xs text-muted-foreground">
                    Pay {formatBDT(order.total_bdt)} in cash to the courier on delivery.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="surface-card">
              <CardContent className="space-y-3 p-4 text-sm">
                <h2 className="font-semibold">Need help with this order?</h2>
                {SUPPORT_WHATSAPP_IS_PLACEHOLDER ? (
                  <>
                    <p className="text-xs text-muted-foreground">
                      Email our support desk — mention your order number.
                    </p>
                    <Button asChild variant="outline" size="sm" className="w-full">
                      <a href={`mailto:${SITE.supportEmail}?subject=${encodeURIComponent(`Help with order ${order.order_number ?? order.id.slice(0, 8)}`)}`}>
                        <Mail className="mr-1 h-4 w-4" /> Email support
                      </a>
                    </Button>
                  </>
                ) : (
                  <>
                    <p className="text-xs text-muted-foreground">
                      Message our support desk on WhatsApp — your order number is filled in already.
                    </p>
                    <Button asChild variant="outline" size="sm" className="w-full">
                      <a
                        href={supportWaLink(`Hi Telecom.bd, I need help with order ${order.order_number ?? order.id.slice(0, 8)}.`)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle className="mr-1 h-4 w-4" /> WhatsApp support
                      </a>
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>

          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
