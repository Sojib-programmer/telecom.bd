import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PublicLayout } from "@/components/PublicLayout";
import { Badge } from "@/components/ui/badge";
import {
  Search, Zap, ShieldCheck, Truck, Smartphone, BatteryCharging,
  CircuitBoard, Camera, Cpu, Layers, ArrowRight, MessageCircle, Send, CheckCircle2,
  Plug, Cable, Usb,
} from "lucide-react";
import heroImg from "@/assets/hero-parts.jpg";
import { Seo } from "@/components/Seo";
import { SITE, supportWaLink, SUPPORT_WHATSAPP_IS_PLACEHOLDER } from "@/config/site";
import { useTranslation } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";

export default function Index() {
  const { t, num } = useTranslation();
  const [q, setQ] = useState("");
  const [categoryCount, setCategoryCount] = useState<number | null>(null);
  const nav = useNavigate();

  useEffect(() => {
    supabase
      .from("categories")
      .select("id", { count: "exact", head: true })
      .then(({ count }) => setCategoryCount(count ?? 0));
  }, []);

  const CATEGORIES = [
    { icon: Smartphone,      label: t("home.catPhones"),      desc: t("home.catPhonesDesc"),      to: "/shop/smartphones" },
    { icon: Layers,          label: t("home.catDisplays"),    desc: t("home.catDisplaysDesc"),    to: "/shop?q=Display" },
    { icon: BatteryCharging, label: t("home.catBatteries"),   desc: t("home.catBatteriesDesc"),   to: "/shop?q=Battery" },
    { icon: Plug,            label: t("home.catChargers"),    desc: t("home.catChargersDesc"),    to: "/shop?q=Charger" },
    { icon: Cable,           label: t("home.catCables"),      desc: t("home.catCablesDesc"),      to: "/shop?q=Cable" },
    { icon: Usb,             label: t("home.catOtg"),         desc: t("home.catOtgDesc"),         to: "/shop?q=OTG" },
    { icon: CircuitBoard,    label: t("home.catChargingIc"),  desc: t("home.catChargingIcDesc"),  to: "/shop?q=Charging" },
    { icon: Camera,          label: t("home.catCameras"),     desc: t("home.catCamerasDesc"),     to: "/shop?q=Camera" },
  ];

  const STEPS = [
    { n: "01", title: t("home.step1Title"), desc: t("home.step1Desc") },
    { n: "02", title: t("home.step2Title"), desc: t("home.step2Desc") },
    { n: "03", title: t("home.step3Title"), desc: t("home.step3Desc") },
    { n: "04", title: t("home.step4Title"), desc: t("home.step4Desc") },
  ];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    nav(`/shop?q=${encodeURIComponent(q)}`);
  };

  return (
    <PublicLayout>
      <Seo
        title="Telecom.bd — Buy Mobile Repair Parts Online in Bangladesh"
        description="Marketplace for mobile phone repair parts in Bangladesh. Screens, batteries, charging ports and more from verified sellers. Cash on delivery nationwide."
        path="/"
      />
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.06),transparent_65%)]" />

        <div className="container relative flex flex-col items-center py-20 text-center md:py-28">
          <span className="inline-flex items-center rounded-full border border-border bg-secondary/60 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            {t("home.badge")}
          </span>

          <h1 className="mt-7 max-w-3xl font-display text-4xl font-light leading-[1.08] tracking-tight md:text-6xl">
            {t("home.heroTitleA")}
            <br />
            <span className="text-muted-foreground">{t("home.heroTitleB")}</span>
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground md:text-base">
            {t("home.heroSub")}
          </p>

          <form onSubmit={submit} className="relative mt-9 w-full max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("home.searchPlaceholder")}
              className="h-14 rounded-xl border-border bg-secondary/40 pl-11 pr-32 text-sm placeholder:text-muted-foreground/70"
              aria-label={t("home.searchLabel")}
            />
            <Button
              type="submit"
              size="sm"
              variant="secondary"
              className="absolute right-2 top-1/2 h-10 -translate-y-1/2 rounded-lg border border-border px-4 text-xs font-medium"
            >
              {t("home.searchButton")} <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </form>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" /> {t("home.badgeVerified")}</span>
            <span className="flex items-center gap-1.5"><Truck className="h-3.5 w-3.5" /> {t("home.badgeCod")}</span>
            <span className="flex items-center gap-1.5"><Zap className="h-3.5 w-3.5" /> {t("home.badgeShipping")}</span>
          </div>

          <div className="relative mt-16 w-full max-w-4xl overflow-hidden rounded-2xl border border-border">
            <img
              src={heroImg}
              alt={t("home.heroImageAlt")}
              width={1536}
              height={1024}
              {...{ fetchpriority: "high" }}
              decoding="async"
              className="aspect-[16/9] w-full object-cover opacity-90"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 bg-background/70 p-4 text-left backdrop-blur">
              <div>
                <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{t("home.shopNow")}</div>
                <div className="mt-1 text-sm">{t("home.heroCardText")}</div>
              </div>
              <Button size="sm" variant="secondary" asChild className="border border-border">
                <Link to="/shop">{t("home.browse")}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="container py-10 md:py-14">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-4">
          <Stat value="COD" label={t("home.statCod")} />
          <Stat value={categoryCount === null ? "–" : num(categoryCount)} label={t("home.statCategories")} />
          <Stat value="64" label={t("home.statDistricts")} />
          <Stat value="৳3,000" label={t("home.statShipping")} />
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="container py-10 md:py-16">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-xl font-medium md:text-2xl">{t("home.stockHeading")}</h2>
          <Link to="/shop" className="text-xs text-muted-foreground transition-colors hover:text-foreground">
            {t("home.viewAll")}
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          {CATEGORIES.map((c) => (
            <Link
              key={c.label}
              to={c.to}
              className="group flex flex-col justify-between gap-8 rounded-2xl border border-border bg-card/40 p-5 transition-colors hover:border-border hover:bg-card"
            >
              <div className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-secondary/60 text-muted-foreground transition-colors group-hover:text-foreground">
                <c.icon className="h-4 w-4" strokeWidth={1.5} />
              </div>
              <div>
                <div className="text-sm font-medium">{c.label}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">{c.desc}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>


      {/* HOW IT WORKS */}
      <section className="border-y border-border/60 py-16 md:py-24">
        <div className="container">
          <SectionTitle eyebrow={t("home.workflowEyebrow")} title={t("home.workflowTitle")} />
          <div className="mt-10 grid gap-3 md:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-2xl border border-border bg-card/40 p-6">
                <div className="font-mono text-xs text-muted-foreground">{s.n}</div>
                <h3 className="mt-3 font-display text-base font-medium">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CHANNELS */}
      <section className="container py-16 md:py-24">
        <div className={`grid gap-6 ${SUPPORT_WHATSAPP_IS_PLACEHOLDER ? "" : "md:grid-cols-2"}`}>
          {!SUPPORT_WHATSAPP_IS_PLACEHOLDER && (
            <ChannelCard
              icon={MessageCircle}
              title={t("home.channelWhatsappTitle")}
              desc={t("home.channelWhatsappDesc")}
              cta={t("home.channelWhatsappCta")}
              href={supportWaLink("Hi Telecom.bd, I need help finding a phone part.")}
            />
          )}
          <ChannelCard
            icon={Send}
            title={t("home.channelTelegramTitle")}
            desc={t("home.channelTelegramDesc")}
            cta={t("home.channelTelegramCta")}
            href={`https://t.me/${SITE.supportTelegram}`}
          />
        </div>
      </section>


      {/* FOR SELLERS CTA */}
      <section className="container pb-16 md:pb-24">
        <div className="relative overflow-hidden rounded-2xl border border-primary/25 bg-primary/[0.04] p-7 md:p-10">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
          <div className="relative grid items-center gap-6 md:grid-cols-[2fr_1fr]">
            <div>
              <Badge variant="secondary" className="mb-3 border border-primary/30 bg-primary/10 text-[10px] uppercase tracking-[0.16em] text-primary">{t("home.sellerBadge")}</Badge>
              <h2 className="font-display text-2xl font-light md:text-4xl">{t("home.sellerTitle")}</h2>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                {t("home.sellerDesc")}
              </p>
              <ul className="mt-5 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                {[t("home.sellerFeat1"), t("home.sellerFeat2"), t("home.sellerFeat3"), t("home.sellerFeat4")].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary/70" strokeWidth={1.5} /> {f}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex md:justify-end">
              <Button size="lg" asChild>
                <Link to="/auth?mode=signup&role=supplier">{t("home.sellerCta")} <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="bg-card/60 px-5 py-6 text-center md:text-left">
      <div className="font-display text-xl font-medium text-foreground md:text-2xl">{value}</div>
      <div className="mt-1 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{label}</div>
    </div>
  );
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="max-w-2xl">
      <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">{eyebrow}</div>
      <h2 className="mt-3 font-display text-2xl font-light md:text-4xl">{title}</h2>
    </div>
  );
}

function ChannelCard({ icon: Icon, title, desc, cta, href }: { icon: any; title: string; desc: string; cta: string; href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={cta} className="group flex items-center gap-5 rounded-2xl border border-border bg-card/40 p-6 transition-colors hover:bg-card">
      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-border bg-secondary/60 text-muted-foreground transition-colors group-hover:text-foreground">
        <Icon className="h-5 w-5" strokeWidth={1.5} />
      </div>
      <div className="flex-1">
        <h3 className="font-display text-base font-medium">{title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
      </div>
      <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
    </a>
  );
}
