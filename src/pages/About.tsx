import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ShieldCheck, Zap, Truck, Users, Globe2, Award, Target, Rocket,
  ArrowRight, CheckCircle2, Building2, Scale, HeartHandshake, TrendingUp,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "@/contexts/LanguageContext";
import { isPublicShop } from "@/lib/display";
import { BRAND } from "@/lib/company";

const PILLARS = [
  { icon: ShieldCheck, title: "Listed sellers", desc: "Sellers are listed with their shop details. Check the seller, grade and stock on each listing before ordering." },
  { icon: Zap,         title: "Order in minutes", desc: "Find the part, add it to your cart and check out with cash on delivery." },
  { icon: Truck,       title: "64 districts", desc: "Delivery across Bangladesh: Dhaka in 1–2 days, outside Dhaka in 2–4 days." },
  { icon: Scale,       title: "Transparent Pricing", desc: "Listed prices are shown in BDT before you order. Delivery fees are shown at checkout." },
];

const HOW_WE_SELL = [
  { n: "01", t: "You search, you find", d: "Filter the shop by brand, model, part and quality tier, and check listed price and stock." },
  { n: "02", t: "One cart, many sellers", d: "Buy from listed sellers in a single order, cash on delivery." },
  { n: "03", t: "Cash on delivery", d: "Inspect the parts in front of the courier, then pay in cash." },
  { n: "04", t: "Rate & re-order", d: "Ratings help other shops judge sellers over time." },
];

const RESELL = [
  "Bulk sourcing for multi-branch repair chains — prices are set by each seller.",
  "Monthly commission invoice — pay only on what actually sells.",
  "List once and offer delivery across Bangladesh through courier.",
  "Request-a-part for anything not listed — suppliers can quote on it.",
];

export default function About() {
  const { t, num } = useTranslation();
  const [counts, setCounts] = useState<{ shops: number | null; listings: number | null; categories: number | null }>({
    shops: null,
    listings: null,
    categories: null,
  });

  useEffect(() => {
    (async () => {
      const [{ data: shops }, { data: products }, { count: categories }] = await Promise.all([
        supabase.rpc("public_shops" as any),
        supabase.from("products").select("seller_id").eq("status", "active"),
        supabase.from("categories").select("id", { count: "exact", head: true }),
      ]);
      const publicShops = ((shops as any[]) ?? []).filter(isPublicShop);
      const publicIds = new Set(publicShops.map((x: any) => x.id));
      setCounts({
        shops: publicShops.length,
        listings: ((products as any[]) ?? []).filter((x) => publicIds.has(x.seller_id)).length,
        categories: categories ?? 0,
      });
    })();
  }, []);

  // Live counts only — no invented totals.
  const NUMBERS = [
    { v: counts.shops === null ? null : num(counts.shops), l: "Listed sellers" },
    { v: "64", l: "Districts served" },
    { v: counts.listings === null ? null : num(counts.listings), l: "Live listings" },
    { v: counts.categories === null ? null : num(counts.categories), l: "Part categories" },
  ];

  return (
    <PublicLayout>
      <Seo
        title="About Telecom.bd — Phone Parts Marketplace in Bangladesh"
        description="Telecom.bd is a marketplace for mobile phone repair parts in Bangladesh, operated by Marketsync Global Ltd. Learn how ordering works."
        path="/about"
      />

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="absolute inset-0 grid-bg opacity-30" />
        <div className="absolute left-[-10%] top-1/2 h-[500px] w-[500px] -translate-y-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="container relative py-20 md:py-28">
          <Badge variant="secondary" className="mb-5 border border-primary/30 bg-primary/10 text-primary-glow">
            <Building2 className="mr-1 h-3 w-3" /> {t("about.badge")}
          </Badge>
          <h1 className="max-w-4xl font-display text-4xl font-bold leading-[1.05] tracking-tight md:text-6xl">
            {t("about.heroA")} <br />
            <span className="text-gradient-primary">{t("about.heroB")}</span>.
          </h1>
          <p className="mt-6 max-w-3xl text-base text-muted-foreground md:text-lg">
{t("about.heroSub")}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="bg-gradient-primary shadow-glow">
              <Link to="/auth?mode=signup&role=buyer">Start sourcing <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/auth?mode=signup&role=supplier">Become a supplier</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* FOUNDER SPEECH */}
      <section className="container py-16 md:py-24">
        <div className="mx-auto max-w-4xl">
          <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary-glow">{t("about.founderEyebrow")}</div>
          <h2 className="mt-2 font-display text-3xl font-bold md:text-4xl">
            {t("about.founderTitle")}
          </h2>
          <div className="mt-8 space-y-5 text-base text-muted-foreground md:text-lg">
            <p>
              For twenty years, every mobile repair shop in Bangladesh — from Rajshahi to Chattogram — has
              been forced through the same broken chain: call a bhai in Patuatuli, hope he picks up, hope
              he quotes a fair price, hope the courier arrives before your customer walks out.
            </p>
            <p>
              We built Telecom.bd because that hope tax was killing small businesses. A ten-minute repair
              shouldn't require a half-day sourcing hunt. An OLED shouldn't cost more just
              because you don't have a cousin in Old Dhaka. And a supplier with real stock shouldn't
              lose the sale to a louder shouter with none.
            </p>
            <p className="text-foreground">
              Our promise is simple: <strong>listed sellers, clear pricing, cash on
              delivery to your bench.</strong> Listings show grade, price and seller so shops can decide before ordering.
            </p>
            <p>
              We are a marketplace, and we are still building it with the shops and sellers who use it.
            </p>
          </div>
          <div className="mt-8 border-l-2 border-primary pl-4">
            <div className="font-display font-semibold">The Telecom.bd Team</div>
            <div className="text-sm text-muted-foreground">Kashidanga City Gate, Rajshahi</div>
          </div>
        </div>
      </section>

      {/* NUMBERS */}
      <section className="border-y border-border/60 bg-secondary/30">
        <div className="container grid grid-cols-2 gap-y-6 py-10 md:grid-cols-4">
          {NUMBERS.map((s) => (
            <div key={s.l} className="text-center md:text-left">
              {s.v === null ? <div className="mx-auto h-9 w-14 animate-pulse rounded bg-secondary md:mx-0" aria-busy="true" /> : <div className="font-display text-3xl font-bold md:text-4xl">{s.v}</div>}
              <div className="text-xs uppercase tracking-wider text-muted-foreground">{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* PILLARS */}
      <section className="container py-16 md:py-24">
        <div className="max-w-2xl">
          <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary-glow">{t("about.pillarsEyebrow")}</div>
          <h2 className="mt-2 font-display text-3xl font-bold md:text-4xl">
            {t("about.pillarsTitle")}
          </h2>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p) => (
            <div key={p.title} className="surface-card p-6">
              <div className="grid h-10 w-10 place-items-center rounded-md bg-primary/10 text-primary-glow">
                <p.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold">{p.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW WE SELL */}
      <section className="border-y border-border/60 bg-secondary/20 py-16 md:py-24">
        <div className="container">
          <div className="max-w-2xl">
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary-glow">{t("about.howEyebrow")}</div>
            <h2 className="mt-2 font-display text-3xl font-bold md:text-4xl">
              {t("about.howTitle")}
            </h2>
            <p className="mt-4 text-muted-foreground">
              We don't hold inventory. Sellers list their own stock at their own prices, and buyers
              order direct — cash on delivery, inspected before you pay. Part grades (for example
              OEM or high-copy) are shown on listings; check the grade before ordering.
            </p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-4">
            {HOW_WE_SELL.map((s) => (
              <div key={s.n} className="surface-card p-6">
                <div className="font-mono text-xs text-primary-glow">{s.n}</div>
                <h3 className="mt-2 font-display text-lg font-semibold">{s.t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RESELL */}
      <section className="container py-16 md:py-24">
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary-glow">{t("about.resellEyebrow")}</div>
            <h2 className="mt-2 font-display text-3xl font-bold md:text-4xl">
              {t("about.resellTitle")}
            </h2>
            <p className="mt-4 text-muted-foreground">
              Running a chain? Reselling to smaller shops in your district? Compare listed
              sellers and prices in one place.
            </p>
          </div>
          <ul className="space-y-4">
            {RESELL.map((r) => (
              <li key={r} className="surface-card flex items-start gap-3 p-5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary-glow" />
                <span className="text-sm text-foreground">{r}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* MISSION / VISION / VALUES */}
      <section className="border-y border-border/60 bg-secondary/20 py-16 md:py-24">
        <div className="container grid gap-6 md:grid-cols-3">
          <MvvCard icon={Target} label="Mission" title="End the sourcing tax." body="Cut the hours, phone calls, and hidden markups between a repair technician and the exact part they need." />
          <MvvCard icon={Rocket} label="Vision" title="Easier sourcing for repair shops." body="Help independent repair shops in Bangladesh source parts more easily." />
          <MvvCard icon={HeartHandshake} label="Values" title="Verified. Transparent. Fast." body="Clear listings, clear prices, and cash on delivery. Check grade, seller and delivery terms on each order." />
        </div>
      </section>

      {/* COMPANY LEGAL */}
      <section className="container py-16 md:py-24">
        <div className="surface-card mx-auto max-w-4xl p-8 md:p-10">
          <div className="flex items-center gap-3">
            <Building2 className="h-5 w-5 text-primary-glow" />
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary-glow">{t("about.companyEyebrow")}</div>
          </div>
          <h2 className="mt-3 font-display text-2xl font-bold md:text-3xl">{BRAND.legalName}</h2>
          <p className="mt-3 text-muted-foreground">
            Telecom.bd is operated by {BRAND.legalName}, a private limited company incorporated
            under the Companies Act, 1994 (Act XVIII of 1994), registered with the Registrar of
            Joint Stock Companies and Firms, Government of the People's Republic of Bangladesh.
          </p>
          <dl className="mt-6 grid gap-4 text-sm md:grid-cols-2">
            <LegalRow label="Registration No." value="RAJC-2483/2025" />
            <LegalRow label="TIN" value="317774303960" />
            <LegalRow label="Trade Licence" value="01/13-2665" />
            <LegalRow label="Registered Office" value="Kashidanga City Gate, Rajpara, Rajshahi-6201, Bangladesh" />
          </dl>
        </div>
      </section>
    </PublicLayout>
  );
}

function MvvCard({ icon: Icon, label, title, body }: any) {
  return (
    <div className="surface-card p-6">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-primary-glow" />
        <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary-glow">{label}</div>
      </div>
      <h3 className="mt-3 font-display text-xl font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}

function LegalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border bg-background/40 p-4">
      <dt className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-mono text-sm text-foreground">{value}</dd>
    </div>
  );
}
