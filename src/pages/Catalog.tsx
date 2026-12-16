import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/PublicLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Smartphone } from "lucide-react";
import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { displayModelName } from "@/lib/display";
import { matchesModel } from "@/lib/search";
import { useTranslation } from "@/contexts/LanguageContext";

interface Category {
  id: string;
  name: string;
  description: string | null;
}

interface DeviceModel {
  id: string;
  brand: string;
  model_name: string;
  release_year: number | null;
}

export default function Catalog() {
  const { t, num } = useTranslation();
  const [cats, setCats] = useState<Category[]>([]);
  const [models, setModels] = useState<DeviceModel[]>([]);
  const [listingCounts, setListingCounts] = useState<Record<string, number>>({});
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      supabase.from("categories").select("*").order("display_order"),
      supabase.from("device_models").select("*").order("brand").order("model_name"),
      supabase.from("products").select("id, category_id").eq("status", "active"),
    ]).then(([c, m, p]) => {
      setCats(c.data ?? []);
      setModels(m.data ?? []);
      const counts: Record<string, number> = {};
      for (const row of (p.data ?? []) as { category_id: string }[]) {
        counts[row.category_id] = (counts[row.category_id] ?? 0) + 1;
      }
      setListingCounts(counts);
      setLoading(false);
    });
  }, []);

  const filtered = models.filter((m) =>
    !q || matchesModel(q, m.brand, m.model_name)
  );

  // Group the filtered models by brand — the data is what it is (32 models,
  // 10 brands); grouping is display only, no invented rows.
  const byBrand = useMemo(() => {
    const groups = new Map<string, DeviceModel[]>();
    for (const m of filtered) {
      const list = groups.get(m.brand) ?? [];
      list.push(m);
      groups.set(m.brand, list);
    }
    return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

  return (
    <PublicLayout>
      <Seo
        title="Parts Catalog — Device Models & Repair Parts | Telecom.bd"
        description="Browse mobile phone repair parts and supported device models sourced through Telecom.bd's verified supplier network across Bangladesh."
        path="/catalog"
      />
      <section className="container py-12">
        <div className="max-w-2xl">
          <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary-glow">Catalog</div>
          <h1 className="mt-2 font-display text-3xl font-bold md:text-4xl">{t("catalog.title")}</h1>
          <p className="mt-2 text-muted-foreground">
            {t("catalog.subtitle")}
          </p>
        </div>

        <h2 className="mt-10 font-display text-xl font-semibold">{t("catalog.categoriesHeading")}</h2>
        {loading ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-lg bg-secondary/40" />
            ))}
          </div>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cats.map((c) => {
              const count = listingCounts[c.id] ?? 0;
              const to = count > 0
                ? `/shop?cat=${c.id}`
                : `/request-part?q=${encodeURIComponent(c.name)}`;
              return (
                <Link key={c.id} to={to}>
                  <Card className="surface-card h-full transition-all hover:border-primary/40">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="font-display font-semibold">{c.name}</div>
                        <Badge variant="secondary" className="shrink-0 text-xs">
                          {count > 0
                            ? t(count === 1 ? "catalog.listing" : "catalog.listings", { count: num(count) })
                            : t("catalog.noListings")}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{c.description}</p>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}

        <h2 className="mt-10 font-display text-xl font-semibold">{t("catalog.brandsHeading")}</h2>
        <div className="mt-3 flex max-w-md gap-2 rounded-lg border border-border bg-card p-2">
          <Search className="ml-2 h-5 w-5 self-center text-muted-foreground" />
          <Input placeholder={t("catalog.searchPlaceholder")} value={q} onChange={(e) => setQ(e.target.value)}
            className="border-0 bg-transparent focus-visible:ring-0" />
        </div>
        {loading ? (
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-secondary/40" />
            ))}
          </div>
        ) : (
          <div className="mt-6 space-y-8">
            {byBrand.map(([brand, brandModels]) => (
              <div key={brand}>
                <div className="flex items-baseline gap-3">
                  <h3 className="font-display text-lg font-semibold">{brand}</h3>
                  <span className="text-xs text-muted-foreground">
                    {t(brandModels.length === 1 ? "catalog.model" : "catalog.models", { count: num(brandModels.length) })}
                  </span>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {brandModels.map((m) => (
                    <Link key={m.id} to={`/request-part?q=${encodeURIComponent(displayModelName(m.brand, m.model_name))}`}>
                      <Card className="surface-card transition-all hover:border-primary/40">
                        <CardContent className="flex items-center gap-3 p-4">
                          <Smartphone className="h-4 w-4 text-primary-glow" />
                          <div className="flex-1">
                            <div className="font-medium">{displayModelName(m.brand, m.model_name)}</div>
                            <div className="text-xs text-muted-foreground">{m.release_year}</div>
                          </div>
                          <Badge variant="secondary" className="text-xs">{t("catalog.request")}</Badge>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
