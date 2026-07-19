import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatBDT } from "@/lib/format";
import { Package, Search } from "lucide-react";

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
}

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const q = params.get("q") ?? "";
  const category = params.get("cat") ?? "";

  useEffect(() => {
    supabase.from("categories").select("id,name,slug").order("display_order").then(({ data }) =>
      setCategories(data ?? [])
    );
  }, []);

  useEffect(() => {
    setLoading(true);
    let query = supabase
      .from("products")
      .select("id,title,slug,images,price_bdt,compare_at_price_bdt,stock_qty,quality_tier,brand,category_id")
      .eq("status", "active")
      .gt("stock_qty", 0)
      .order("created_at", { ascending: false })
      .limit(60);
    if (q) query = query.ilike("title", `%${q}%`);
    if (category) query = query.eq("category_id", category);
    query.then(({ data }) => {
      setProducts(data ?? []);
      setLoading(false);
    });
  }, [q, category]);

  const update = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };

  return (
    <PublicLayout>
      <Seo
        title="Shop mobile repair parts — Telecom.bd Marketplace"
        description="Browse thousands of verified mobile repair parts from trusted sellers across Bangladesh. LCDs, batteries, ICs, tools — cash on delivery or online."
        canonical="/shop"
      />
      <section className="container py-8">
        <div className="mb-6">
          <h1 className="font-display text-3xl font-bold tracking-tight">Shop parts</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Verified sellers · Nationwide delivery · COD available
          </p>
        </div>

        <div className="mb-6 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              defaultValue={q}
              placeholder="Search parts, brands, models…"
              className="pl-9"
              onKeyDown={(e) => {
                if (e.key === "Enter") update("q", (e.target as HTMLInputElement).value);
              }}
            />
          </div>
          <Select value={category || "all"} onValueChange={(v) => update("cat", v === "all" ? "" : v)}>
            <SelectTrigger className="w-full sm:w-56">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-lg bg-secondary/40" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <Card className="surface-card">
            <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
              <Package className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No products match your search.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <Link key={p.id} to={`/shop/product/${p.slug ?? p.id}`}>
                <Card className="surface-card group h-full overflow-hidden transition-all hover:border-primary/40 hover:shadow-glow">
                  <div className="aspect-square overflow-hidden bg-secondary/30">
                    {p.images?.[0] ? (
                      <img
                        src={p.images[0]}
                        alt={p.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Package className="h-10 w-10 text-muted-foreground/40" />
                      </div>
                    )}
                  </div>
                  <CardContent className="space-y-1 p-3">
                    <div className="flex items-center gap-1">
                      {p.quality_tier && (
                        <Badge variant="secondary" className="h-4 px-1 text-[9px] uppercase">
                          {p.quality_tier}
                        </Badge>
                      )}
                      {p.brand && <span className="text-[10px] text-muted-foreground">{p.brand}</span>}
                    </div>
                    <h3 className="line-clamp-2 text-sm font-medium leading-tight">{p.title}</h3>
                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="font-display font-bold text-primary">{formatBDT(p.price_bdt)}</span>
                      {p.compare_at_price_bdt && p.compare_at_price_bdt > p.price_bdt && (
                        <span className="text-xs text-muted-foreground line-through">
                          {formatBDT(p.compare_at_price_bdt)}
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}
