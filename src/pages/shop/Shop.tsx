import { useTranslation } from "@/contexts/LanguageContext";
import { buyerLabel, buyerError } from "@/lib/i18n";
import { ProductImage } from "@/components/ProductImage";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatBDT } from "@/lib/format";
import { matchesSearch, rankBySearch } from "@/lib/search";
import { cleanTitle } from "@/lib/display";
import { Package, Search, ShieldCheck, Store } from "lucide-react";

interface SellerRef { slug: string; business_name: string; is_verified: boolean }

interface Product {
  id: string;
  title: string;
  slug: string | null;
  images: string[];
  price_bdt: number;
  compare_at_price_bdt: number | null;
  stock_qty: number;
  quality_tier: string | null;
  brand: string | null;
  category_id: string | null;
  seller_id: string | null;
}

export const CATALOGS = [
  { key: "all", label: "All", path: "/shop" },
  { key: "smartphones", label: "Smartphones", path: "/shop/smartphones" },
  { key: "handsets", label: "Handsets", path: "/shop/handsets" },
  { key: "parts", label: "Parts", path: "/shop/parts" },
] as const;

const SEO: Record<string, { title: string; description: string; heading: string; sub: string }> = {
  all: {
    title: "Shop smartphones, handsets & repair parts — Telecom.bd",
    description:
      "Buy smartphones, feature handsets and mobile repair parts from Bangladeshi sellers — sample listings labelled. Cash on delivery only, nationwide courier.",
    heading: "Shop the marketplace",
    sub: "Smartphones · Handsets · Repair parts · Sample listings labelled · COD available",
  },
  smartphones: {
    title: "Buy smartphones in Bangladesh — new, refurbished & used | Telecom.bd",
    description:
      "New, refurbished and used smartphones from sellers across Bangladesh — sample listings labelled. Transparent pricing in BDT, cash on delivery, nationwide courier.",
    heading: "Smartphones",
    sub: "New, refurbished and used devices — sample listings labelled",
  },
  handsets: {
    title: "Feature phones & handset accessories in Bangladesh | Telecom.bd",
    description:
      "Button phones, feature handsets, chargers, cables and everyday accessories from trusted Bangladeshi sellers. COD available nationwide.",
    heading: "Handsets & accessories",
    sub: "Feature phones, chargers, cables and daily accessories",
  },
  parts: {
    title: "Mobile repair parts — LCDs, batteries, ICs | Telecom.bd",
    description:
      "Wholesale mobile repair parts for Bangladeshi repair shops: displays, batteries, charging ICs, back panels, cameras and boards. OEM and copy tiers.",
    heading: "Repair parts",
    sub: "Displays, batteries, charging ICs, panels, cameras and boards",
  },
};

export default function Shop() {
  const { t, num, lang } = useTranslation();
  const money = (amount: Parameters<typeof formatBDT>[0]) => num(formatBDT(amount));
  const { pathname } = useLocation();
  const routeGroup = ["smartphones", "handsets", "parts"].find((g) => pathname === `/shop/${g}`);
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string; slug: string; category_group: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sellers, setSellers] = useState<Record<string, SellerRef>>({});

  const q = params.get("q") ?? "";
  const [searchText, setSearchText] = useState(q);
  useEffect(() => { setSearchText(q); }, [q]);
  useEffect(() => {
    if (searchText === q) return;
    const id = setTimeout(() => {
      const next = new URLSearchParams(params);
      if (searchText) next.set("q", searchText); else next.delete("q");
      setParams(next, { replace: true });
    }, 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);
  const category = params.get("cat") ?? "";
  const condition = params.get("cond") ?? "";
  const brandFilter = params.get("brand") ?? "";
  const sort = params.get("sort") ?? "match";
  const group = routeGroup ?? params.get("group") ?? "all";
  const seo = SEO[group] ?? SEO.all;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [{ data: cats }, { data: stocked }, { data: shops }] = await Promise.all([
        supabase.from("categories").select("id,name,slug,category_group").order("display_order"),
        supabase.from("products").select("category_id").eq("status", "active"),
        supabase.rpc("public_shops" as any),
      ]);
      if (cancelled) return;
      const map: Record<string, SellerRef> = {};
      for (const s of (shops as any[]) ?? []) if (s.slug) map[s.id] = { slug: s.slug, business_name: s.business_name, is_verified: !!s.is_verified };
      setSellers(map);
      // Only offer categories that actually have something to buy.
      const withStock = new Set((stocked ?? []).map((p: any) => p.category_id).filter(Boolean));
      setCategories(((cats as any[]) ?? []).filter((c) => withStock.has(c.id)) as any);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const groupCats = useMemo(
    () => (group === "all" ? categories : categories.filter((c) => c.category_group === group)),
    [categories, group],
  );

  const groupCatIds = useMemo(() => groupCats.map((c) => c.id).join(","), [groupCats]);

  useEffect(() => {
    if (categories.length === 0 && group !== "all") return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    let query = supabase
      .from("products")
      .select("id,title,slug,images,price_bdt,compare_at_price_bdt,stock_qty,quality_tier,brand,category_id,seller_id")
      .eq("status", "active")
      .gt("stock_qty", 0)
      .order("created_at", { ascending: false })
      .limit(60);
    if (category) query = query.eq("category_id", category);
    else if (group !== "all") query = query.in("category_id", groupCatIds ? groupCatIds.split(",") : ["00000000-0000-0000-0000-000000000000"]);
    const catById = new Map(categories.map((c) => [c.id, c.name]));
    query.then(({ data, error }) => {
      if (cancelled) return;
      if (error) {
        setLoadError(error.message);
        console.error("Shop product query failed", error);
      }
      const all = (data as any) ?? [];
      // Synonym-aware, partial-word search across title, brand and category.
      // The catalog is small (~60 listings), so one fetch + client filtering
      // is simpler and more correct than a server-side ilike on title only.
      const filtered = q
        ? rankBySearch(q, all.filter((p: any) =>
            matchesSearch(q, `${p.title} ${p.brand ?? ""} ${catById.get(p.category_id) ?? ""}`),
          ), (p: any) => p.title)
        : all;
      setProducts(filtered);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [q, category, group, categories.length, groupCatIds]);


  const conditionOptions = useMemo(() => Array.from(new Set(products.map((p) => p.quality_tier).filter(Boolean))) as string[], [products]);
  const brandOptions = useMemo(() => Array.from(new Set(products.map((p) => p.brand).filter(Boolean))).sort() as string[], [products]);
  const displayed = useMemo(() => {
    let list = products;
    if (condition) list = list.filter((p) => p.quality_tier === condition);
    if (brandFilter) list = list.filter((p) => p.brand === brandFilter);
    if (sort === "price-asc") list = [...list].sort((a, b) => a.price_bdt - b.price_bdt);
    if (sort === "price-desc") list = [...list].sort((a, b) => b.price_bdt - a.price_bdt);
    return list;
  }, [products, condition, brandFilter, sort]);
  const pillParams = useMemo(() => {
    const next = new URLSearchParams();
    for (const k of ["q", "cond", "brand", "sort"]) { const v = params.get(k); if (v) next.set(k, v); }
    const s = next.toString();
    return s ? `?${s}` : "";
  }, [params]);

  const update = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };

  const path = CATALOGS.find((c) => c.key === group)?.path ?? "/shop";
  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: seo.heading,
    description: seo.description,
    url: `https://telecom.bd${path}`,
    isPartOf: { "@type": "WebSite", name: "Telecom.bd", url: "https://telecom.bd/" },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: products.length,
      itemListElement: products.slice(0, 20).map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `https://telecom.bd/shop/product/${p.slug ?? p.id}`,
        name: cleanTitle(p.title),
      })),
    },
  };

  return (
    <PublicLayout>
      <Seo title={lang === "bn" ? `${buyerLabel(seo.heading, lang)} — Telecom.bd` : seo.title} description={seo.description} path={path} jsonLd={collectionJsonLd} />
      <section className="container py-8">
        <div className="mb-5">
          <h1 className="font-display text-3xl font-bold tracking-tight">{buyerLabel(seo.heading, lang)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{buyerLabel(seo.sub, lang)}</p>
        </div>


        <div className="mb-5 flex flex-wrap gap-1.5">
          {CATALOGS.map((c) => (
            <Button
              key={c.key}
              asChild
              size="sm"
              variant={group === c.key ? "default" : "outline"}
              className="h-8 px-3 text-xs"
            >
              <Link to={`${c.path}${pillParams}`}>{buyerLabel(c.label, lang)}</Link>
            </Button>
          ))}
        </div>

        <div className="mb-6 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t("buyer.Search parts, brands, models…")}
              aria-label={t("buyer.Search parts, brands, models…")}
              className="pl-9"
            />
          </div>
          <Select value={category || "all"} onValueChange={(v) => update("cat", v === "all" ? "" : v)}>
            <SelectTrigger className="w-full sm:w-56">
              <SelectValue placeholder={t("buyer.Category")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("buyer.All categories")}</SelectItem>
              {groupCats.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {buyerLabel(c.name, lang)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={condition || "all"} onValueChange={(v) => update("cond", v === "all" ? "" : v)}>
            <SelectTrigger className="w-full sm:w-40" aria-label={t("buyer.Condition")}>
              <SelectValue placeholder={t("buyer.Condition")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("buyer.All conditions")}</SelectItem>
              {conditionOptions.map((c) => (
                <SelectItem key={c} value={c}>{buyerLabel(c, lang)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={brandFilter || "all"} onValueChange={(v) => update("brand", v === "all" ? "" : v)}>
            <SelectTrigger className="w-full sm:w-40" aria-label={t("buyer.Brand")}>
              <SelectValue placeholder={t("buyer.Brand")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("buyer.All brands")}</SelectItem>
              {brandOptions.map((b) => (
                <SelectItem key={b} value={b}>{b}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={(v) => update("sort", v === "match" ? "" : v)}>
            <SelectTrigger className="w-full sm:w-44" aria-label={t("buyer.Sort")}>
              <SelectValue placeholder={t("buyer.Sort")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="match">{t("buyer.Best match")}</SelectItem>
              <SelectItem value="price-asc">{t("buyer.Price: low to high")}</SelectItem>
              <SelectItem value="price-desc">{t("buyer.Price: high to low")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-lg border border-border bg-secondary" role="status" aria-label="Loading products" />
            ))}
          </div>
        ) : loadError ? (
          <Card className="surface-card">
            <CardContent className="py-16 text-center text-sm text-destructive">
              {t("buyer.We couldn't load the catalog right now. Please refresh the page.")}
              
            </CardContent>
          </Card>
        ) : displayed.length === 0 ? (
          <Card className="surface-card">
            <CardContent className="flex flex-col items-center gap-3 py-16 text-center text-sm text-muted-foreground">
              <p>{t("buyer.No products found in this catalog yet. Check back soon — new sellers are onboarding daily.")}</p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild className="bg-gradient-primary shadow-glow hover:opacity-90">
                  <Link to={`/request-part${q ? `?q=${encodeURIComponent(q)}` : ""}`}>{t("buyer.Request this part")}</Link>
                </Button>
                {q && (
                  <Button variant="outline" onClick={() => setSearchText("")}>{t("buyer.Clear search")}</Button>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
          <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
            {buyerLabel(seo.heading, lang)} · {t("buyer.{count} listings", { count: num(displayed.length) })}
          </h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {displayed.map((p) => (
                <Card key={p.id} className="surface-card group flex h-full flex-col overflow-hidden transition-all hover:border-primary/40 hover:shadow-glow">
                  <Link to={`/shop/product/${p.slug ?? p.id}`} className="flex-1">
                  <div className="relative aspect-square overflow-hidden bg-secondary/30">
                    {!sellers[p.seller_id ?? ""]?.is_verified && (
                      <span className="absolute left-2 top-2 z-10 rounded bg-warning px-1.5 py-0.5 text-[10px] font-bold uppercase text-black">{t("buyer.Sample short")}</span>
                    )}
                    <ProductImage
                      src={p.images?.[0]}
                      alt={p.title}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  </div>

                  <CardContent className="space-y-1 p-3">
                    <div className="flex items-center gap-1">
                      {p.quality_tier && (
                        <Badge variant="secondary" className="h-4 px-1 text-[9px] uppercase">
                          {buyerLabel(p.quality_tier, lang)}
                        </Badge>
                      )}
                      {p.brand && <span className="text-[10px] text-muted-foreground">{p.quality_tier === "high_copy" || p.quality_tier === "copy" ? t("buyer.For {brand}", { brand: p.brand }) : p.brand}</span>}
                    </div>
                    <h3 className="line-clamp-2 text-sm font-medium leading-tight">{cleanTitle(p.title)}</h3>
                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="font-display font-bold text-primary-glow">{money(p.price_bdt)}</span>
                      {p.compare_at_price_bdt && p.compare_at_price_bdt > p.price_bdt && (
                        <span className="text-xs text-muted-foreground line-through">
                          {money(p.compare_at_price_bdt)}
                        </span>
                      )}
                    </div>
                  </CardContent>
                  </Link>
                  {p.seller_id && sellers[p.seller_id] && (
                    <div className="flex items-center gap-2 px-3 pb-3">
                      <Link
                        to={`/shop/seller/${sellers[p.seller_id].slug}`}
                        className="flex min-w-0 flex-1 items-center gap-1 text-[11px] text-muted-foreground hover:text-primary-glow hover:underline"
                      >
                        <span className="truncate">{sellers[p.seller_id].business_name}</span>
                        {sellers[p.seller_id].is_verified ? <ShieldCheck className="h-3 w-3 shrink-0 text-primary-glow" aria-label={t("buyer.Verified seller")} /> : <span className="shrink-0 rounded bg-warning/15 px-1 text-[9px] font-medium text-warning">{t("buyer.Sample listing")}</span>}
                      </Link>
                      <Link
                        to={`/shop/seller/${sellers[p.seller_id].slug}`}
                        aria-label={t("buyer.Open {name} shop", { name: sellers[p.seller_id].business_name })}
                        className="inline-flex shrink-0 items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] font-medium hover:border-primary hover:text-primary-glow-glow"
                      >
                        <Store className="h-3 w-3" /> {t("buyer.Shop")}
                      </Link>
                    </div>
                  )}
                </Card>
            ))}
          </div>
          </>
        )}
      </section>
    </PublicLayout>
  );
}
