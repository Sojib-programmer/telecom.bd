import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Badge } from "@/components/ui/badge";
import { MODEL_PAGES, GRADE_NOTE } from "@/lib/modelPages";
import { isSampleSeller, useVerifiedSellerIds } from "@/hooks/useVerifiedSellers";

interface Product { title: string; slug: string; price_bdt: number; seller_id: string | null; }

export default function ModelPartPage() {
  const { slug } = useParams();
  const page = MODEL_PAGES.find((p) => p.slug === slug);
  const verifiedIds = useVerifiedSellerIds();
  const [product, setProduct] = useState<Product | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!page) return;
    supabase.from("products")
      .select("title,slug,price_bdt,seller_id")
      .eq("slug", page.productSlug).eq("status", "active").maybeSingle()
      .then(({ data }) => { setProduct((data as Product) ?? null); setLoaded(true); });
  }, [page]);

  if (!page) {
    return (
      <PublicLayout>
        <Seo title="Part not found | Telecom.bd" description="This model part page does not exist." path={`/parts/${slug ?? ""}`} noIndex />
        <section className="container py-16">
          <h1 className="font-display text-3xl font-bold">Part page not found</h1>
          <p className="mt-2 text-muted-foreground">We only publish model pages for parts in our catalogue. Request the part and sellers can quote.</p>
          <Link className="mt-4 inline-block underline" to="/request-part">Request a part</Link>
        </section>
      </PublicLayout>
    );
  }

  const sample = !product || isSampleSeller(product.seller_id, verifiedIds);
  const heading = `${page.brand} ${page.model} ${page.component} — ${page.grade} grade, Bangladesh`;

  return (
    <PublicLayout>
      <Seo
        title={`${heading} | Telecom.bd`}
        description={`${page.model} ${page.component.toLowerCase()} (${page.grade} grade) on Telecom.bd. ${sample ? "Current listing is a labelled sample while real sellers onboard — no live stock claimed." : "Cash on delivery across Bangladesh."}`}
        path={`/parts/${page.slug}`}
      />
      <section className="container py-12">
        <nav className="text-sm text-muted-foreground" aria-label="Breadcrumb">
          <Link to="/catalog" className="underline">Catalog</Link> {" → "}{page.brand} {" → "}{page.model} {" → "}{page.component} {" → "}{page.grade}
        </nav>
        <h1 className="mt-3 font-display text-3xl font-bold md:text-4xl">{heading}</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">{GRADE_NOTE[page.grade]}</p>

        {sample && (
          <div className="mt-5 max-w-2xl rounded-lg border border-amber-500/50 bg-amber-500/10 p-4">
            <Badge variant="secondary">SAMPLE</Badge>
            <p className="mt-2 text-sm">
              The catalogue listing for this part is a <strong>sample</strong> shown while real
              sellers onboard and earn verification. It is not live stock and cannot be ordered.
              Request the part and a seller can quote, or check back as sellers go live.
            </p>
          </div>
        )}

        <div className="mt-6 max-w-2xl rounded-lg border border-border p-5">
          {!loaded ? (
            <p className="text-muted-foreground">Loading catalogue listing…</p>
          ) : product ? (
            <>
              <div className="flex items-center gap-2">
                <span className="font-display font-semibold">{product.title}</span>
                {sample && <Badge variant="secondary">SAMPLE</Badge>}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {sample ? "Sample catalogue price" : "Price"}: ৳{Number(product.price_bdt).toLocaleString("en-IN")}
                {" · "}Grade: {page.grade}
                {sample ? " · Not orderable" : " · Cash on delivery"}
              </p>
              <div className="mt-4 flex gap-4">
                <Link className="underline" to={`/shop/product/${product.slug}`}>View listing</Link>
                <Link className="underline" to={`/request-part?q=${encodeURIComponent(`${page.model} ${page.component}`)}`}>Request this part</Link>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">
              No active catalogue listing right now.{" "}
              <Link className="underline" to={`/request-part?q=${encodeURIComponent(`${page.model} ${page.component}`)}`}>Request this part</Link>
            </p>
          )}
        </div>

        <h2 className="mt-10 font-display text-xl font-semibold">More model parts</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {MODEL_PAGES.filter((p) => p.slug !== page.slug).map((p) => (
            <li key={p.slug}>
              <Link className="underline" to={`/parts/${p.slug}`}>
                {p.brand} {p.model} {p.component} — {p.grade}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </PublicLayout>
  );
}
