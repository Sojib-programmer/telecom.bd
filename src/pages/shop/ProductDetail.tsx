import { useTranslation } from "@/contexts/LanguageContext";
import { buyerLabel, buyerError } from "@/lib/i18n";
import { ProductImage } from "@/components/ProductImage";
import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatBDT } from "@/lib/format";
import { useCart } from "@/hooks/useCart";
import { useShipping } from "@/hooks/useShipping";
import { cleanTitle, displayModelName, hasRealRating } from "@/lib/display";
import { Loader2, Minus, Plus, ShieldCheck, Store, Heart } from "lucide-react";
import { useSavedItems } from "@/hooks/useSavedItems";

export default function ProductDetail() {
  const { t, num, lang } = useTranslation();
  const money = (amount: Parameters<typeof formatBDT>[0]) => num(formatBDT(amount));
  const { slug } = useParams();
  const nav = useNavigate();
  const { addToCart } = useCart();
  const { feeFor, flatFeeBdt, freeAboveBdt } = useShipping();
  const [product, setProduct] = useState<any>(null);
  const [seller, setSeller] = useState<any>(null);
  const [compat, setCompat] = useState<{ id: string; brand: string; model_name: string }[]>([]);
  const [qty, setQty] = useState(1);
  const [imgIdx, setImgIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const { ids: savedIds, toggle: toggleSaved } = useSavedItems();
  const location = useLocation();

  useEffect(() => {
    if (!slug) return;
    (async () => {
      setLoading(true);
      setLoadError(null);
      // Try slug first, then fall back to id
      let { data, error } = await supabase
        .from("products")
        .select("*,category:categories(name,slug)")
        .eq("slug", slug)
        .eq("status", "active")
        .maybeSingle();
      if (!data && !error) {
        const res = await supabase
          .from("products")
          .select("*,category:categories(name,slug)")
          .eq("id", slug)
          .eq("status", "active")
          .maybeSingle();
        data = res.data;
        error = res.error;
      }
      if (error) {
        setLoadError(error.message);
        setLoading(false);
        return;
      }
      setProduct(data);
      if (data?.min_order_qty > 1) setQty(data.min_order_qty);
      if (data?.seller_id) {
        const { data: s } = await supabase.rpc("public_seller_card", { _seller_id: data.seller_id });
        setSeller(Array.isArray(s) ? s[0] ?? null : s ?? null);
      }
      if (data?.id) {
        const { data: pc } = await supabase
          .from("product_compatibility")
          .select("device_models(id,brand,model_name)")
          .eq("product_id", data.id);
        setCompat(((pc ?? []) as any[]).map((r) => r.device_models).filter(Boolean));
      }
      setLoading(false);
    })();
  }, [slug]);

  // One product, one URL: the slug form is canonical. An old id-form link
  // (/shop/product/<uuid>) resolves to the same product via the id fallback
  // above, so collapse it to the slug URL instead of serving identical
  // content at two URLs (Google flagged the slug URL as a duplicate).
  useEffect(() => {
    if (!product || !slug) return;
    const canonical = `/shop/product/${product.slug ?? product.id}`;
    if (slug !== (product.slug ?? product.id)) {
      nav(canonical, { replace: true });
    }
  }, [product, slug, nav]);

  const handleAdd = async () => {
    if (!seller?.is_verified) return;
    setAdding(true);
    const ok = await addToCart(product.id, qty);
    setAdding(false);
    if (ok) nav("/cart");
  };

  if (loading) {
    return (
      <PublicLayout>
        <div className="container grid gap-6 py-10 md:grid-cols-2" role="status" aria-label="Loading listing">
          <div className="h-80 animate-pulse rounded-lg border border-border bg-secondary" />
          <div className="space-y-3">{[0,1,2,3].map(i=><div key={i} className="h-8 animate-pulse rounded border border-border bg-secondary" />)}</div>
        </div>
      </PublicLayout>
    );
  }

  if (!product) {
    return (
      <PublicLayout>
        <Seo
          title={t("buyer.Listing not available — Telecom.bd")}
          description="This listing is no longer available. Browse other phone parts and accessories on Telecom.bd."
          path={location.pathname}
          noIndex
        />
        <div className="container py-20 text-center">
          <h1 className="font-display text-2xl font-semibold">{loadError ? "Could not load this listing" : t("buyer.This listing isn't available")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {loadError ? "Please check your connection and try again." : t("buyer.It may have sold out or been removed. Try the shop for similar parts.")}
          </p>
          <Link to="/shop" className="mt-4 inline-block text-primary-glow underline">
            {t("buyer.Back to shop")}
          </Link>
        </div>
      </PublicLayout>
    );
  }


  const outOfStock = product.stock_qty < 1;
  const isSample = !seller?.is_verified;
  const canAdd = !isSample && !outOfStock && qty >= (product.min_order_qty ?? 1) && qty <= product.stock_qty;
  const canonicalPath = `/shop/product/${product.slug ?? product.id}`;
  const displayTitle = cleanTitle(product.title);
  const deliveryFee = feeFor(Number(product.price_bdt) * qty);
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: displayTitle,
    image: product.images?.length ? product.images : undefined,
    description: product.description ?? `${product.title} available in Bangladesh.`,
    brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
    sku: product.sku ?? undefined,
    offers: {
      "@type": "Offer",
      url: `https://telecom.bd${canonicalPath}`,
      price: Number(product.price_bdt),
      priceCurrency: "BDT",
      availability: outOfStock
        ? "https://schema.org/OutOfStock"
        : "https://schema.org/InStock",
      seller: seller?.business_name
        ? { "@type": "Organization", name: seller.business_name }
        : undefined,
    },
  };

  return (
    <PublicLayout>
      <Seo
        title={`${displayTitle} — Telecom.bd`}
        description={product.description?.slice(0, 155) ?? `Buy ${displayTitle} in Bangladesh. COD available. Sample listings are labelled.`}
        path={canonicalPath}
        ogType="product"
        image={product.images?.[0]}
        jsonLd={productJsonLd}
      />

      <section className="container py-8">
        <div className="mb-4 text-sm text-muted-foreground">
          <Link to="/shop" className="hover:text-foreground">{t("buyer.Shop")}</Link>
          {product.category?.name && <> / <span>{buyerLabel(product.category.name, lang)}</span></>}
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Gallery */}
          <div>
            <div className="aspect-square overflow-hidden rounded-lg border border-border bg-secondary/30">
              <ProductImage
                src={product.images?.[imgIdx]}
                alt={product.title}
                loading="eager"
                className="h-full w-full object-cover"
              />
            </div>
            {product.images?.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto">
                {product.images.map((src: string, i: number) => (
                  <button
                    key={i}
                    onClick={() => setImgIdx(i)}
                    aria-label={t("buyer.Show image {count} of {name}", {count: num(i + 1), name: product.title})}
                    className={`h-16 w-16 shrink-0 overflow-hidden rounded border-2 ${
                      i === imgIdx ? "border-primary" : "border-transparent"
                    }`}
                  >
                    <ProductImage src={src} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1">
              {product.quality_tier && (
                <Badge variant="secondary" className="uppercase">{buyerLabel(product.quality_tier, lang)}</Badge>
              )}
              {product.brand && <Badge variant="outline">{product.quality_tier === "high_copy" || product.quality_tier === "copy" ? t("buyer.For {brand}", { brand: product.brand }) : product.brand}</Badge>}
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight">{displayTitle}</h1>
            {!seller?.is_verified && (
              <p role="note" className="rounded-md border-2 border-warning bg-warning/20 p-3 text-base font-semibold text-warning">
                {t("buyer.Sample warning")} <Link to="/request-part" className="underline">{t("buyer.Request this part instead")}</Link>
              </p>
            )}
            {(product.quality_tier === "high_copy" || product.quality_tier === "copy") && (
              <p className="rounded-md border border-border bg-secondary/40 p-3 text-sm text-muted-foreground">
                {t(product.quality_tier === "high_copy"
                  ? "buyer.High Copy grade: a quality aftermarket part made to fit this model — not an original {brand} part. Check the description and seller warranty before ordering."
                  : "buyer.Copy grade: an aftermarket part made to fit this model — not an original {brand} part.",
                  { brand: product.brand ?? "brand" })}
              </p>
            )}

            <div className="flex items-baseline gap-3">
              <span className="font-display text-3xl font-bold text-primary-glow">{money(product.price_bdt)}</span>
              {product.compare_at_price_bdt && product.compare_at_price_bdt > product.price_bdt && (
                <span className="text-lg text-muted-foreground line-through">
                  {money(product.compare_at_price_bdt)}
                </span>
              )}
            </div>

            <div className="text-sm">
              {outOfStock ? (
                <span className="text-destructive">{t("buyer.Out of stock")}</span>
              ) : (
                <span className="text-muted-foreground">
                  {t("buyer.In stock:")} <span className="font-medium text-foreground">{num(product.stock_qty)}</span>
                  {product.min_order_qty > 1 && ` · ${t("buyer.Min order {count}", {count: num(product.min_order_qty)})}`}
                </span>
              )}
            </div>

            {compat.length > 0 && (
              <div>
                <div className="mb-1 text-sm font-medium">{t("buyer.Compatible models")}</div>
                <div className="flex flex-wrap gap-1.5">
                  {compat.map((m) => (
                    <Badge key={m.id} variant="outline" className="text-xs">
                      {displayModelName(m.brand, m.model_name)}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {seller && (
              <Card className="surface-card">
                <CardContent className="flex items-center gap-3 p-3">
                  <div className="grid h-10 w-10 place-items-center rounded-md bg-secondary">
                    <Store className="h-5 w-5 text-primary-glow" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      {seller.slug ? (
                        <Link to={`/shop/seller/${seller.slug}`} className="font-medium hover:text-primary-glow hover:underline">{seller.business_name}</Link>
                      ) : (
                        <span className="font-medium">{seller.business_name}</span>
                      )}
                      {seller.is_verified ? <ShieldCheck className="h-4 w-4 text-primary-glow" /> : <span className="rounded bg-warning/15 px-1.5 py-0.5 text-[10px] font-medium text-warning">{t("buyer.Sample listing")}</span>}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {seller.district ?? t("buyer.Bangladesh")} ·{" "}
                      {hasRealRating(Number(seller.reliability_score))
                        ? t("buyer.Reliability {score}/5", {score: num(Number(seller.reliability_score).toFixed(1))})
                        : t("buyer.New seller")}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {!outOfStock && (
              <div className="flex items-center gap-3">
                <div className="flex items-center rounded-md border border-border">
                  <Button variant="ghost" size="icon" aria-label={t("buyer.Decrease quantity")} disabled={isSample} onClick={() => setQty((q) => Math.max(product.min_order_qty ?? 1, q - 1))}>
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="w-10 text-center font-medium" aria-live="polite">{num(qty)}</span>
                  <Button variant="ghost" size="icon" aria-label={t("buyer.Increase quantity")} disabled={isSample} onClick={() => setQty((q) => Math.min(product.stock_qty, q + 1))}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <Button
                  onClick={handleAdd}
                  disabled={!canAdd || adding}
                  className="flex-1 bg-gradient-primary shadow-glow hover:opacity-90"
                >
                  {adding ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  {isSample ? t("buyer.Sample — cannot order yet") : `${t("buyer.Add to cart")} · ${money(product.price_bdt * qty)}`}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Save item"
                  aria-pressed={savedIds.has(product.id)}
                  onClick={() => void toggleSaved(product.id)}
                >
                  <Heart className={`h-4 w-4 ${savedIds.has(product.id) ? "fill-current text-primary-glow" : ""}`} />
                </Button>
              </div>
            )}

            <Card className="surface-card">
              <CardContent className="space-y-1.5 p-4 text-sm">
                <h2 className="font-semibold">{t("buyer.Delivery")}</h2>
                <p className="text-muted-foreground">
                  {deliveryFee === 0
                    ? t("buyer.Free delivery over {amount}", { amount: money(freeAboveBdt) })
                    : t("buyer.Delivery costs {fee} for orders under {threshold}", { fee: money(flatFeeBdt), threshold: money(freeAboveBdt) })}
                </p>
                <p className="text-muted-foreground">{t("buyer.Delivery in Dhaka 1–2 days, outside Dhaka 2–4 days.")}</p>
                <p className="text-muted-foreground">
                  {t("buyer.Cash on delivery — inspect the part before you pay. Returns follow the seller terms in the listing; see Shipping & returns.")}
                </p>
                <p className="text-muted-foreground">
                  {t("buyer.Warranty, if any, is provided by the seller as stated in the listing. Telecom.bd does not provide warranty.")}
                </p>
                <Link to="/policies/shipping" className="inline-block text-primary-glow underline">
                  {t("buyer.Shipping & returns")}
                </Link>
              </CardContent>
            </Card>

            {product.description && (
              <div className="pt-2">
                <h2 className="mb-2 font-semibold">{t("buyer.Description")}</h2>
                <p className="whitespace-pre-wrap text-sm text-muted-foreground">{product.description}</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
