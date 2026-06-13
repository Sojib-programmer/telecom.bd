import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Badge } from "@/components/ui/badge";
import { BLOG_POSTS } from "@/content/blog";
import NotFound from "@/pages/NotFound";
import { ArrowLeft, Calendar, Clock } from "lucide-react";

export default function BlogPost() {
  const { slug } = useParams<{ slug: string }>();
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) return <NotFound />;

  const url = `https://telecom.bd/blog/${post.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    author: { "@type": "Organization", name: "Telecom.bd" },
    publisher: {
      "@type": "Organization",
      name: "Telecom.bd",
      logo: { "@type": "ImageObject", url: "https://telecom.bd/favicon.svg" },
    },
    mainEntityOfPage: url,
  };

  return (
    <PublicLayout>
      <Seo title={`${post.title} | Telecom.bd`} description={post.description} path={`/blog/${post.slug}`} />
      <Helmet>
        <meta property="og:type" content="article" />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>

      <article className="container max-w-3xl py-16 md:py-24">
        <Link
          to="/blog"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> All posts
        </Link>

        <header className="mt-8">
          <div className="flex flex-wrap gap-2">
            {post.tags.map((t) => (
              <Badge key={t} variant="secondary" className="text-[10px] uppercase tracking-wider">{t}</Badge>
            ))}
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold leading-tight md:text-5xl">
            {post.title}
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">{post.description}</p>
          <div className="mt-5 flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {formatDate(post.date)}</span>
            <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {post.readMin} min read</span>
          </div>
        </header>

        <div className="prose-blog mt-10">
          {renderBody(post.body)}
        </div>

        <div className="mt-16 rounded-lg border border-border bg-card p-6">
          <div className="font-display text-lg font-semibold">Need to source this part today?</div>
          <p className="mt-1 text-sm text-muted-foreground">
            Post a request on Telecom.bd. Verified wholesale suppliers across Bangladesh quote within minutes.
          </p>
          <Link
            to="/request/new"
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-gradient-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-glow hover:opacity-90"
          >
            Submit a parts request
          </Link>
        </div>
      </article>
    </PublicLayout>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function renderBody(body: string) {
  const lines = body.trim().split("\n");
  const blocks: React.ReactNode[] = [];
  let para: string[] = [];
  let list: string[] = [];

  const flushPara = () => {
    if (para.length) {
      blocks.push(
        <p key={`p-${blocks.length}`} className="my-4 leading-relaxed text-foreground/90">
          {renderInline(para.join(" "))}
        </p>,
      );
      para = [];
    }
  };
  const flushList = () => {
    if (list.length) {
      blocks.push(
        <ul key={`ul-${blocks.length}`} className="my-4 list-disc space-y-1.5 pl-6 text-foreground/90">
          {list.map((li, i) => (
            <li key={i}>{renderInline(li)}</li>
          ))}
        </ul>,
      );
      list = [];
    }
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flushPara(); flushList(); continue; }
    if (line.startsWith("## ")) {
      flushPara(); flushList();
      blocks.push(
        <h2 key={`h-${blocks.length}`} className="mt-10 font-display text-2xl font-semibold">
          {line.slice(3)}
        </h2>,
      );
    } else if (/^[-*]\s+/.test(line)) {
      flushPara();
      list.push(line.replace(/^[-*]\s+/, ""));
    } else if (/^\d+\.\s+/.test(line)) {
      flushPara();
      list.push(line.replace(/^\d+\.\s+/, ""));
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara(); flushList();
  return blocks;
}

function renderInline(text: string) {
  // Bold **x** support
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : <span key={i}>{p}</span>,
  );
}
