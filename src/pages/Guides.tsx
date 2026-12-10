import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, ShoppingBag } from "lucide-react";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Badge } from "@/components/ui/badge";
import { BLOG_POSTS } from "@/content/blog";
import { GUIDE_ISSUES } from "@/content/guides";
import { useTranslation } from "@/contexts/LanguageContext";

function formatBdt(n: number): string {
  return `৳${n.toLocaleString("en-US")}`;
}

export default function Guides() {
  const { t, num } = useTranslation();

  return (
    <PublicLayout>
      <Seo
        title="Phone Repair Guides — Screens, Batteries, Charging Ports | Telecom.bd"
        description="Common phone problems explained step by step: cracked screens, dead batteries, charging ports, cameras and back panels — with the exact part, symptoms and a dated price snapshot from Telecom.bd listings."
        path="/guides"
      />
      <section className="container py-12 md:py-16">
        <div className="max-w-2xl">
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">{t("guides.eyebrow")}</div>
          <h1 className="mt-3 font-display text-3xl font-light md:text-4xl">{t("guides.title")}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">{t("guides.subtitle")}</p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {GUIDE_ISSUES.map((issue) => {
            const article = BLOG_POSTS.find((p) => p.slug === issue.articleSlug);
            return (
              <article key={issue.id} className="overflow-hidden rounded-2xl border border-border bg-card/40">
                <img
                  src={issue.photo}
                  alt={t(issue.photoAltKey)}
                  loading="lazy"
                  className="aspect-[16/9] w-full object-cover"
                />
                <div className="p-6">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-xl font-medium">{t(issue.titleKey)}</h2>
                    <Badge variant="secondary" className="shrink-0 border border-border">
                      {t("home.fromPrice", { price: num(formatBdt(issue.fromPriceBdt)) })}
                    </Badge>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(issue.descKey)}</p>

                  <h3 className="mt-5 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {t("guides.symptoms")}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed">{t(issue.symptomsKey)}</p>

                  <h3 className="mt-5 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                    {t("guides.whatToBuy")}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed">{t(issue.partKey)}</p>

                  <div className="mt-6 flex flex-wrap gap-2">
                    <Link
                      to={`/shop?q=${encodeURIComponent(issue.shopQuery)}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" /> {t("guides.shopParts")}
                    </Link>
                    {article && (
                      <Link
                        to={`/blog/${article.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-xs font-medium transition-colors hover:bg-card"
                      >
                        <BookOpen className="h-3.5 w-3.5" /> {t("guides.readGuide")} <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <p className="mt-8 max-w-2xl text-xs leading-relaxed text-muted-foreground">{t("guides.priceNote")}</p>
      </section>
    </PublicLayout>
  );
}
