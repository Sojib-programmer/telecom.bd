import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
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
import { SITE, supportWaLink } from "@/config/site";

const CATEGORIES = [
  { icon: Smartphone,      label: "Phones",           desc: "New · refurb · used", to: "/shop/smartphones" },
  { icon: Layers,          label: "Displays",         desc: "LCD / OLED",          to: "/shop?q=Display" },
  { icon: BatteryCharging, label: "Batteries",        desc: "OEM + copy",          to: "/shop?q=Battery" },
  { icon: Plug,            label: "Chargers",         desc: "20W – 33W fast",      to: "/shop?q=Charger" },
  { icon: Cable,           label: "Cables",           desc: "Type-C · Lightning",  to: "/shop?q=Cable" },
  { icon: Usb,             label: "OTG & adapters",   desc: "Dongles · readers",   to: "/shop?q=OTG" },
  { icon: CircuitBoard,    label: "Charging IC",      desc: "Ports + flex",        to: "/shop?q=Charging" },
  { icon: Camera,          label: "Cameras",          desc: "Front + rear",        to: "/shop?q=Camera" },
];


const STEPS = [
  { n: "01", title: "Search the shop",  desc: "Filter by brand, model, part and quality tier." },
  { n: "02", title: "Add to cart",      desc: "Buy from multiple verified sellers in one order." },
  { n: "03", title: "Cash on delivery", desc: "Inspect the parts, then pay the courier. No advance." },
  { n: "04", title: "Track to your door", desc: "Every item shows packed, shipped and delivered status." },
];

export default function Index() {
  const [q, setQ] = useState("");
  const nav = useNavigate();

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
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-30" />
        <div className="absolute right-[-10%] top-1/2 h-[600px] w-[600px] -translate-y-1/2 rounded-full bg-primary/10 blur-3xl" />

        <div className="container relative grid items-center gap-12 py-16 md:grid-cols-2 md:py-24">
          <div className="animate-fade-in">
            <Badge variant="secondary" className="mb-5 border border-primary/30 bg-primary/10 text-primary">
              <Zap className="mr-1 h-3 w-3" /> Bangladesh's repair parts marketplace
            </Badge>
            <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight md:text-6xl">
              Phone parts,<br />
              <span className="text-gradient-primary">cash on delivery.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-muted-foreground md:text-lg">
              Screens, batteries, charging ports and boards from verified wholesale sellers across Bangladesh. Order online, inspect on arrival, pay the courier.
            </p>

            <form onSubmit={submit} className="mt-8 flex max-w-xl gap-2 rounded-lg border border-border bg-card p-2 shadow-elevated">
              <Search className="ml-2 h-5 w-5 self-center text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder='e.g. "iPhone 11 screen"'
                className="border-0 bg-transparent text-base focus-visible:ring-0"
                aria-label="Search parts"
              />
              <Button type="submit" className="bg-gradient-primary shadow-glow hover:opacity-90">
                Search parts <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-primary" /> Verified sellers only</span>
              <span className="flex items-center gap-1.5"><Truck className="h-3.5 w-3.5 text-primary" /> Cash on delivery</span>
              <span className="flex items-center gap-1.5"><Zap className="h-3.5 w-3.5 text-primary" /> Free shipping over ৳3,000</span>
            </div>
          </div>

          <div className="relative animate-slide-up">
            <div className="absolute -inset-4 rounded-2xl bg-gradient-primary opacity-20 blur-2xl" />
            <div className="surface-card relative overflow-hidden">
              <img
                src={heroImg}
                alt="Mobile phone repair parts on a workbench"
                width={1536}
                height={1024}
                fetchPriority="high"
                decoding="async"
                className="aspect-[3/2] w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-card via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card/90 p-3 backdrop-blur">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Shop now</div>
                  <div className="text-sm font-medium">Screens · Batteries · Charging ports</div>
                </div>
                <Button size="sm" asChild className="bg-gradient-primary">
                  <Link to="/shop">Browse</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="border-y border-border/60 bg-secondary/30">
        <div className="container grid grid-cols-2 gap-y-6 py-8 md:grid-cols-4">
          <Stat value="COD" label="Pay on delivery" />
          <Stat value="6" label="Part categories" />
          <Stat value="64" label="Districts delivered" />
          <Stat value="৳3,000" label="Free shipping over" />
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="container py-16 md:py-24">
        <SectionTitle eyebrow="Catalog" title="What we stock" />
        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {CATEGORIES.map((c) => (
            <Link
              key={c.label}
              to={`/shop?q=${encodeURIComponent(c.label)}`}
              className="surface-card group flex flex-col items-start gap-3 p-5 transition-all hover:border-primary/50 hover:shadow-glow"
            >
              <div className="grid h-10 w-10 place-items-center rounded-md bg-primary/10 text-primary group-hover:bg-primary/20">
                <c.icon className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display font-semibold">{c.label}</div>
                <div className="text-xs text-muted-foreground">{c.desc}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-y border-border/60 bg-secondary/20 py-16 md:py-24">
        <div className="container">
          <SectionTitle eyebrow="Workflow" title="From cart to doorstep" />
          <div className="mt-12 grid gap-4 md:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.n} className="surface-card relative p-6">
                <div className="font-mono text-xs text-primary">{s.n}</div>
                <h3 className="mt-2 font-display text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CHANNELS */}
      <section className="container py-16 md:py-24">
        <div className="grid gap-6 md:grid-cols-2">
          <ChannelCard
            icon={MessageCircle}
            title="Order help on WhatsApp"
            desc="Can't find a part? Send us a photo and we'll source it."
            cta="Open WhatsApp"
            href={supportWaLink("Hi Telecom.bd, I need help finding a phone part.")}
          />
          <ChannelCard
            icon={Send}
            title="Join Technician Network"
            desc="Real-time market prices, new stock alerts, seller deals."
            cta="Join Telegram"
            href={`https://t.me/${SITE.supportTelegram}`}
          />
        </div>
      </section>


      {/* FOR SUPPLIERS CTA */}
      <section className="container pb-16 md:pb-24">
        <div className="surface-card relative overflow-hidden p-8 md:p-12">
          <div className="absolute right-0 top-0 h-full w-1/2 bg-gradient-primary opacity-10 blur-3xl" />
          <div className="relative grid items-center gap-8 md:grid-cols-[2fr_1fr]">
            <div>
              <Badge variant="secondary" className="mb-4">For wholesale suppliers</Badge>
              <h2 className="font-display text-3xl font-bold md:text-4xl">Sell without showrooms.</h2>
              <p className="mt-3 max-w-2xl text-muted-foreground">
                Receive matched buyer requests in real time. Quote prices, fulfill orders, get paid. We handle demand, you handle stock.
              </p>
              <ul className="mt-6 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                {["Free supplier listing", "Verified buyer leads", "Reliability score boosts visibility", "Telegram + WhatsApp alerts"].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-primary" /> {f}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex md:justify-end">
              <Button size="lg" asChild className="bg-gradient-primary shadow-glow">
                <Link to="/auth?mode=signup&role=supplier">Become a supplier <ArrowRight className="ml-2 h-4 w-4" /></Link>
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
    <div className="text-center md:text-left">
      <div className="font-display text-2xl font-bold text-foreground md:text-3xl">{value}</div>
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
    </div>
  );
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="max-w-2xl">
      <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">{eyebrow}</div>
      <h2 className="mt-2 font-display text-3xl font-bold md:text-4xl">{title}</h2>
    </div>
  );
}

function ChannelCard({ icon: Icon, title, desc, cta, href }: { icon: any; title: string; desc: string; cta: string; href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="surface-card group flex items-center gap-5 p-6 transition-all hover:border-primary/50 hover:shadow-glow">
      <div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary/20">
        <Icon className="h-6 w-6" />
      </div>
      <div className="flex-1">
        <h3 className="font-display text-lg font-semibold">{title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
      </div>
      <ArrowRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
    </a>
  );
}
