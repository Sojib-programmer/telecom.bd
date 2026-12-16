import { Link } from "react-router-dom";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Badge } from "@/components/ui/badge";
import { BLOG_POSTS } from "@/content/blog";
import { ArrowRight, Calendar, Clock } from "lucide-react";

export default function Blog() {
  const sorted = [...BLOG_POSTS].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <PublicLayout>
      <Seo
        title="Telecom.bd Blog — Phone Repair Sourcing, Pricing & Guides"
        description="Pricing benchmarks, sourcing guides, and repair techniques for mobile phone repair shops in Bangladesh."
        path="/blog"
      />
      <section className="container py-16 md:py-24">
        <div className="max-w-2xl">
          <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary-glow">Blog</div>
          <h1 className="mt-2 font-display text-4xl font-bold md:text-5xl">
            Sourcing, pricing & repair playbooks
          </h1>
          <p className="mt-4 text-muted-foreground">
            Field notes from Bangladesh's mobile phone repair supply chain. Written for shop owners, technicians, and wholesale suppliers.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {sorted.map((p) => (
            <Link
              key={p.slug}
              to={`/blog/${p.slug}`}
              className="surface-card group flex flex-col gap-4 p-6 transition-all hover:border-primary/50 hover:shadow-glow"
            >
              <div className="flex flex-wrap gap-2">
                {p.tags.map((t) => (
                  <Badge key={t} variant="secondary" className="text-[10px] uppercase tracking-wider">{t}</Badge>
                ))}
              </div>
              <h2 className="font-display text-xl font-semibold leading-tight group-hover:text-primary-glow-glow">
                {p.title}
              </h2>
              <p className="text-sm text-muted-foreground line-clamp-3">{p.description}</p>
              <div className="mt-auto flex items-center justify-between pt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-3">
                  <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {formatDate(p.date)}</span>
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {p.readMin} min</span>
                </span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 group-hover:text-primary-glow-glow" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
