import { Link } from "react-router-dom";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ShieldCheck, Zap, Truck, Users, Globe2, Award, Target, Rocket,
  ArrowRight, CheckCircle2, Building2, Scale, HeartHandshake, TrendingUp,
} from "lucide-react";

const PILLARS = [
  { icon: ShieldCheck, title: "Verified Only", desc: "Every supplier vetted with NID, trade licence, and reliability score. No unverified middlemen ever touch your order." },
  { icon: Zap,         title: "Minutes, Not Days", desc: "Auto-matched requests reach ranked suppliers instantly. First quote in under 15 minutes on average." },
  { icon: Truck,       title: "Same-Day Dhaka", desc: "Nationwide reach with same-day fulfilment inside Dhaka. Verified courier partners across 64 districts." },
  { icon: Scale,       title: "Transparent Pricing", desc: "See every quote side-by-side. No hidden markups, no phone-call negotiation, no favouritism." },
];

const NUMBERS = [
  { v: "240+", l: "Verified suppliers" },
  { v: "64",   l: "Districts served" },
  { v: "<15m", l: "Avg first quote" },
  { v: "6",    l: "Part categories" },
];

const HOW_WE_SELL = [
  { n: "01", t: "You post, we broadcast", d: "Your part request is pushed to the top-ranked suppliers who actually stock that SKU — not everyone with a shop sign." },
  { n: "02", t: "Suppliers compete, you win", d: "Multiple wholesale quotes arrive in your inbox. You pick on price, ETA, warranty, and reliability score." },
  { n: "03", t: "Escrow-safe payment", d: "bKash, Nagad, or cash on delivery. Funds release only after you confirm the part is genuine and working." },
  { n: "04", t: "Rate & re-order", d: "One-tap rating locks the supplier's rank. Bad actors drop off the platform. Good ones get more of your business." },
];

const RESELL = [
  "Bulk sourcing for multi-branch repair chains at wholesale-of-wholesale pricing.",
  "White-label invoicing so you resell to walk-in customers under your own shop name.",
  "Reserved stock for high-volume shops — priority allocation before the general network.",
  "Credit terms (net-7 / net-15) for verified repeat buyers with a clean payment history.",
];

export default function About() {
  return (
    <PublicLayout>
      <Seo
        title="About Telecom.bd — Bangladesh's Verified Phone Parts Sourcing Network"
        description="Telecom.bd is a private limited company operating Bangladesh's largest verified sourcing network for mobile phone repair parts. Learn our mission, workflow, and why 240+ suppliers and thousands of repair shops trust us."
        path="/about"
      />

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="absolute inset-0 grid-bg opacity-30" />
        <div className="absolute left-[-10%] top-1/2 h-[500px] w-[500px] -translate-y-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="container relative py-20 md:py-28">
          <Badge variant="secondary" className="mb-5 border border-primary/30 bg-primary/10 text-primary">
            <Building2 className="mr-1 h-3 w-3" /> About Telecom.bd
          </Badge>
          <h1 className="max-w-4xl font-display text-4xl font-bold leading-[1.05] tracking-tight md:text-6xl">
            We don't sell parts. <br />
            We <span className="text-gradient-primary">rebuilt the supply chain</span> behind them.
          </h1>
          <p className="mt-6 max-w-3xl text-base text-muted-foreground md:text-lg">
            Telecom.bd is a Bangladeshi private limited company that runs the country's first on-demand,
            verified sourcing network for mobile phone repair components. We connect repair shops
            directly with wholesale suppliers — no Patuatuli middlemen, no phone-tag, no fake screens
            arriving three days late.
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
          <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">A word from the founder</div>
          <h2 className="mt-2 font-display text-3xl font-bold md:text-4xl">
            "The repair industry deserved better than Patuatuli chaos."
          </h2>
          <div className="mt-8 space-y-5 text-base text-muted-foreground md:text-lg">
            <p>
              For twenty years, every mobile repair shop in Bangladesh — from Rajshahi to Chattogram — has
              been forced through the same broken chain: call a bhai in Patuatuli, hope he picks up, hope
              he quotes a fair price, hope the courier arrives before your customer walks out.
            </p>
            <p>
              We built Telecom.bd because that hope tax was killing small businesses. A ten-minute repair
              shouldn't require a half-day sourcing hunt. A verified OLED shouldn't cost 40% more just
              because you don't have a cousin in Old Dhaka. And a supplier with real stock shouldn't
              lose the sale to a louder shouter with none.
            </p>
            <p className="text-foreground">
              Our promise is simple: <strong>verified suppliers, transparent pricing, minutes to a quote,
              same-day to your bench.</strong> Everything else — the Telegram bot, the reliability scoring,
              the escrow, the district-level courier routing — exists to protect that promise.
            </p>
            <p>
              We are not a marketplace. We are the infrastructure Bangladesh's repair industry
              should have had a decade ago. And we're just getting started.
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
              <div className="font-display text-3xl font-bold md:text-4xl">{s.v}</div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">{s.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* PILLARS */}
      <section className="container py-16 md:py-24">
        <div className="max-w-2xl">
          <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Why we dominate</div>
          <h2 className="mt-2 font-display text-3xl font-bold md:text-4xl">
            Four pillars every competitor lacks.
          </h2>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p) => (
            <div key={p.title} className="surface-card p-6">
              <div className="grid h-10 w-10 place-items-center rounded-md bg-primary/10 text-primary">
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
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">How we sell</div>
            <h2 className="mt-2 font-display text-3xl font-bold md:text-4xl">
              A workflow built for the repair bench, not the boardroom.
            </h2>
            <p className="mt-4 text-muted-foreground">
              We don't hold inventory. We don't mark up parts. We operate a matching network that
              rewards fast, honest suppliers and punishes everyone else.
            </p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-4">
            {HOW_WE_SELL.map((s) => (
              <div key={s.n} className="surface-card p-6">
                <div className="font-mono text-xs text-primary">{s.n}</div>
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
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Resell & bulk</div>
            <h2 className="mt-2 font-display text-3xl font-bold md:text-4xl">
              Built for shops that resell, not just repair.
            </h2>
            <p className="mt-4 text-muted-foreground">
              Running a chain? Reselling to smaller shops in your district? We have a dedicated
              wholesale tier with priority allocation, credit terms, and white-label invoicing.
            </p>
          </div>
          <ul className="space-y-4">
            {RESELL.map((r) => (
              <li key={r} className="surface-card flex items-start gap-3 p-5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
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
          <MvvCard icon={Rocket} label="Vision" title="South Asia's repair backbone." body="From Rajshahi to Kathmandu to Colombo — one verified network powering every independent repair shop." />
          <MvvCard icon={HeartHandshake} label="Values" title="Verified. Transparent. Fast." body="No unverified suppliers. No hidden fees. No excuses on delivery time. If we break the promise, we refund." />
        </div>
      </section>

      {/* COMPANY LEGAL */}
      <section className="container py-16 md:py-24">
        <div className="surface-card mx-auto max-w-4xl p-8 md:p-10">
          <div className="flex items-center gap-3">
            <Building2 className="h-5 w-5 text-primary" />
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Company profile</div>
          </div>
          <h2 className="mt-3 font-display text-2xl font-bold md:text-3xl">Telecom.bd Limited</h2>
          <p className="mt-3 text-muted-foreground">
            A private limited company incorporated under the Companies Act, 1994 (Act XVIII of 1994),
            registered with the Registrar of Joint Stock Companies and Firms, Government of the People's
            Republic of Bangladesh.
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
        <Icon className="h-4 w-4 text-primary" />
        <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">{label}</div>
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
