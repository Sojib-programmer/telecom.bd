import { useEffect, useState } from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { ProductImage } from "@/components/ProductImage";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { formatBDT } from "@/lib/format";
import { Loader2, MapPin, Search, ShieldCheck, Star, Store, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "@/contexts/LanguageContext";
import { cleanTitle, hasRealRating } from "@/lib/display";
import { matchesSearch } from "@/lib/search";

interface Shop {
  id: string;
  business_name: string;
  slug: string;
  district: string | null;
  description: string | null;
  logo_url: string | null;
  banner_url: string | null;
  reliability_score: number | null;
  is_verified: boolean;
  created_at: string;
  live_listings: number;
}

export default function SellerShop() {
  const { slug } = useParams();
  const location = useLocation();
  const { t } = useTranslation();
  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    if (!user || !shop) { setIsOwner(false); return; }
    supabase.from("suppliers").select("id").eq("id", shop.id).eq("user_id", user.id).maybeSingle()
      .then(({ data, error }) => setIsOwner(!error && !!data));
  }, [user, shop]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const { data } = await supabase.rpc("public_shop" as any, { _slug: slug });
      const s = (Array.isArray(data) ? data[0] : data) as Shop | undefined;
      if (cancelled) return;
      setShop(s ?? null);
      if (s) {
        const { data: prods } = await supabase
          .from("products")
          .select("id,title,slug,images,price_bdt,compare_at_price_bdt,stock_qty,quality_tier,brand")
          .eq("seller_id", s.id)
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(96);
        if (!cancelled) setProducts(prods ?? []);
      }
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <PublicLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary-glow" />
        </div>
      </PublicLayout>
    );
  }

  if (!shop) {
    return (
      <PublicLayout>
        <Seo
          title="Shop not found — Telecom.bd"
          description="This shop is not available on Telecom.bd."
          path={location.pathname}
          noIndex
        />
        <div className="container py-20 text-center">
          <h1 className="font-display text-2xl font-semibold">This shop isn't available</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            It may still be under review or no longer selling.
          </p>
          <Link to="/shop/sellers" className="mt-4 inline-block text-primary underline">
            Browse all shops
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const path = `/shop/seller/${shop.slug}`;
  const filtered = products.filter((p) => matchesSearch(q, `${p.title} ${p.brand ?? ""}`));
  const since = new Date(shop.created_at).getFullYear();

  return (
    <PublicLayout>
      <Seo
        title={`${shop.business_name} — phones & parts in ${shop.district ?? "Bangladesh"} | Telecom.bd`}
        description={
          shop.description?.slice(0, 155) ??
          `Buy from ${shop.business_name}, a ${shop.is_verified ? "verified " : ""}seller on Telecom.bd with ${shop.live_listings} live listings. Cash on delivery available.`
        }
        path={path}
        image={shop.banner_url ?? shop.logo_url ?? undefined}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Store",
          name: shop.business_name,
          url: `https://telecom.bd${path}`,
          image: shop.logo_url ?? undefined,
          description: shop.description ?? undefined,
          address: shop.district
            ? { "@type": "PostalAddress", addressRegion: shop.district, addressCountry: "BD" }
            : undefined,
        }}
      />

      <div className="h-36 w-full overflow-hidden bg-secondary/40 md:h-52">
        {shop.banner_url ? (
          <img src={shop.banner_url} alt="" className="h-full w-full object-cover" loading="eager" />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-secondary via-background to-secondary" />
        )}
      </div>

      <section className="container -mt-10 pb-10">
        <Card className="surface-card">
          <CardContent className="flex flex-wrap items-center gap-4 p-5">
            <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-secondary">
              {shop.logo_url ? (
                <img src={shop.logo_url} alt={`${shop.business_name} logo`} className="h-full w-full object-cover" />
              ) : (
                <Store className="h-7 w-7 text-primary-glow" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-2xl font-bold tracking-tight">{shop.business_name}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {shop.district && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {shop.district}
                  </span>
                )}
                <span>· {shop.live_listings} live listings</span>
                <span>· Selling since {since}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {isOwner && (
                <Button asChild size="sm">
                  <Link to="/supplier"><LayoutDashboard className="mr-1 h-3.5 w-3.5" /> Manage shop</Link>
                </Button>
              )}
              {shop.is_verified ? (
                <Badge className="border-primary/30 bg-primary/10 text-primary-glow">
                  <ShieldCheck className="mr-1 h-3 w-3" /> Verified seller
                </Badge>
              ) : (
                <Badge className="border-warning/30 bg-warning/15 text-warning">{t("buyer.Sample listing")}</Badge>
              )}
              {hasRealRating(Number(shop.reliability_score)) ? (
                <Badge variant="secondary">
                  <Star className="mr-1 h-3 w-3 fill-warning text-warning" />
                  {Number(shop.reliability_score).toFixed(1)}
                </Badge>
              ) : (
                <Badge variant="secondary">{t("buyer.New seller")}</Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {shop.description && (
          <p className="mt-4 max-w-3xl text-sm text-muted-foreground">{shop.description}</p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <h2 className="font-display text-lg font-semibold">Listings from this shop</h2>
          <div className="relative ml-auto w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search this shop…"
              aria-label="Search this shop"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <Card className="surface-card mt-4">
            <CardContent className="py-14 text-center text-sm text-muted-foreground">
              {products.length === 0 ? "This shop has no live listings right now." : "Nothing matched your search."}
            </CardContent>
          </Card>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {filtered.map((p) => (
              <Link key={p.id} to={`/shop/product/${p.slug ?? p.id}`}>
                <Card className="surface-card h-full transition-all hover:border-primary/40">
                  <div className="aspect-square overflow-hidden rounded-t-lg bg-secondary/30">
                    <ProductImage src={p.images?.[0]} alt={p.title} className="h-full w-full object-cover" />
                  </div>
                  <CardContent className="space-y-1 p-3">
                    <div className="line-clamp-2 text-sm font-medium">{cleanTitle(p.title)}</div>
                    <div className="font-display font-semibold text-primary-glow">{formatBDT(p.price_bdt)}</div>
                    <div className="text-xs text-muted-foreground">
                      {p.stock_qty > 0 ? `In stock: ${p.stock_qty}` : "Out of stock"}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}

        <p className="mt-8 text-xs text-muted-foreground">
          Shipped directly by {shop.business_name} via nationwide courier. Returns follow the{" "}
          <Link to="/policies/returns" className="text-primary underline">
            Telecom.bd return policy
          </Link>
          .
        </p>
      </section>
    </PublicLayout>
  );
}
