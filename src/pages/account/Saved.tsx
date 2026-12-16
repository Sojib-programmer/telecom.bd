import { ProductImage } from "@/components/ProductImage";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardShell } from "@/components/DashboardShell";
import { Seo } from "@/components/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/dashboard/EmptyState";
import { formatBDT } from "@/lib/format";
import { useCart } from "@/hooks/useCart";
import { useSavedItems } from "@/hooks/useSavedItems";
import { Heart, Package, ShoppingCart } from "lucide-react";
import { isSampleSeller, useVerifiedSellerIds } from "@/hooks/useVerifiedSellers";

export default function Saved() {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { toggle } = useSavedItems();
  const verifiedIds = useVerifiedSellerIds();
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!user) return;
    setError(null);
    const { data, error: err } = await supabase
      .from("saved_items" as any)
      .select("id,product_id,created_at,product:products(id,title,slug,images,price_bdt,stock_qty,status,seller_id)")
      .order("created_at", { ascending: false });
    if (err) setError(err.message);
    setRows(((data as any[]) ?? []).filter((r) => r.product));
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, [user]);

  const remove = async (productId: string) => {
    await toggle(productId);
    setRows((prev) => prev.filter((r) => r.product_id !== productId));
  };

  return (
    <DashboardShell title="Saved items" subtitle="Parts you kept for later">
      <Seo title="Saved items — Telecom.bd" description="Your saved parts" path="/account/saved" noIndex />

      {loading ? (
        <ListSkeleton />
      ) : error ? (
        <ErrorState message={error} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Nothing saved yet"
          description="Tap the heart on any part to keep it here while you decide."
          actionLabel="Browse the shop"
          actionTo="/shop"
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {rows.map((r) => {
            const p = r.product;
            const out = p.stock_qty < 1 || p.status !== "active";
            const sample = isSampleSeller(p.seller_id, verifiedIds);
            return (
              <Card key={r.id} className="surface-card">
                <CardContent className="flex gap-3 p-3">
                  <Link to={`/shop/product/${p.slug ?? p.id}`} className="shrink-0">
                    <ProductImage src={p.images?.[0]} alt={p.title} className="h-20 w-20 rounded-md object-cover" />

                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link to={`/shop/product/${p.slug ?? p.id}`} className="line-clamp-2 text-sm font-medium hover:text-primary-glow-glow">
                      {p.title}
                    </Link>
                    <div className="mt-1 font-display font-bold text-primary-glow">{formatBDT(p.price_bdt)}</div>
                    {out ? (
                      <Badge variant="secondary" className="mt-1">Out of stock — we'll keep it saved</Badge>
                    ) : (
                      <div className="mt-2 flex gap-2">
                        <Button size="sm" disabled={sample} onClick={() => { if (!sample) void addToCart(p.id, 1); }} className="bg-gradient-primary">
                          <ShoppingCart className="mr-1 h-3.5 w-3.5" /> {sample ? "Sample — cannot order yet" : "Add to cart"}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => remove(p.id)}>Remove</Button>
                      </div>
                    )}
                    {out && (
                      <Button size="sm" variant="ghost" className="mt-2" onClick={() => remove(p.id)}>Remove</Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
