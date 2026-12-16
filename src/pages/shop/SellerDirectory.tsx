import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, MapPin, ShieldCheck, Star, Store } from "lucide-react";
import { useTranslation } from "@/contexts/LanguageContext";
import { hasRealRating, isPublicShop } from "@/lib/display";

export default function SellerDirectory() {
  const { t } = useTranslation();
  const [shops, setShops] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.rpc("public_shops" as any).then(({ data }) => {
      // Public directory: real-name shops with stock; unverified = sample, labelled.
      setShops(((data as any[]) ?? []).filter(isPublicShop));
      setLoading(false);
    });
  }, []);

  return (
    <PublicLayout>
      <Seo
        title="Phone & parts shops in Bangladesh — Telecom.bd"
        description="Browse shops on Telecom.bd. Sample shops are labelled until real sellers onboard. Smartphones, handsets and repair parts from sellers across Dhaka, Chattogram, Rajshahi, Sylhet and beyond."
        path="/shop/sellers"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Telecom.bd seller shops",
          url: "https://telecom.bd/shop/sellers",
        }}
      />

      <section className="container py-10">
        <h1 className="font-display text-3xl font-bold tracking-tight">Shops on Telecom.bd</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Verified shops are listed below. Sample shops are not live sellers and cannot take orders — real seller onboarding is open.
        </p>

        {loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading shops">
            {[0,1,2].map(i=><div key={i} className="h-40 animate-pulse rounded-lg border border-border bg-secondary" />)}
          </div>
        ) : shops.length === 0 ? (
          <Card className="surface-card mt-6">
            <CardContent className="py-14 text-center text-sm text-muted-foreground">
              No verified shops are live yet. Sample listings in the shop cannot be ordered.
            </CardContent>
          </Card>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shops.map((s) => (
              <Link key={s.id} to={`/shop/seller/${s.slug}`}>
                <Card className="surface-card h-full transition-all hover:border-primary/40">
                  <CardContent className="flex gap-3 p-4">
                    <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-secondary">
                      {s.logo_url ? (
                        <img src={s.logo_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <Store className="h-5 w-5 text-primary-glow" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-medium">{s.business_name}</span>
                        {s.is_verified ? <ShieldCheck className="h-4 w-4 shrink-0 text-primary-glow" /> : <span className="shrink-0 rounded bg-warning/15 px-1.5 py-0.5 text-[10px] font-medium text-warning">{t("buyer.Sample listing")}</span>}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        {s.district && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {s.district}
                          </span>
                        )}
                        <span>{s.live_listings} listings</span>
                        {hasRealRating(Number(s.reliability_score)) ? (
                          <span className="inline-flex items-center gap-1">
                            <Star className="h-3 w-3 fill-warning text-warning" />
                            {Number(s.reliability_score).toFixed(1)}
                          </span>
                        ) : (
                          <span>{t("buyer.New seller")}</span>
                        )}
                      </div>
                      {s.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{s.description}</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}

        <Card className="surface-card mt-10">
          <CardContent className="flex flex-wrap items-center gap-4 p-6">
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg font-semibold">Sell on Telecom.bd</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Open your own shop page and list real stock with photos. COD courier and remittance terms are confirmed before dispatch.
              </p>
            </div>
            <Button asChild className="bg-gradient-primary shadow-glow">
              <Link to="/sell">Open a shop</Link>
            </Button>
          </CardContent>
        </Card>
      </section>
    </PublicLayout>
  );
}
