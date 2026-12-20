import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { BrandLogo } from "@/components/BrandLogo";
import { BRAND, COMPANY_LINE } from "@/lib/company";

export default function Press() {
  return (
    <PublicLayout>
      <Seo title="Press & Brand Kit — Telecom.bd" description="Telecom.bd brand kit: name, tagline, colours and company details. Sample catalogue labelled; seller onboarding open." path="/press" />
      <section className="container py-16 md:py-24">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary-glow">Press &amp; brand kit</p>
        <h1 className="mt-3 font-display text-4xl font-bold md:text-5xl">Telecom.bd</h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">{BRAND.tagline}. Clearly graded phone parts for repair shops in Bangladesh. Sample catalogue labelled; seller onboarding open.</p>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <div className="surface-card p-6"><BrandLogo size={48} /><p className="mt-4 text-sm text-muted-foreground">Wordmark: {BRAND.wordmark}</p></div>
          <div className="surface-card p-6">
            <h2 className="font-display text-lg font-semibold">Brand colours</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>Cobalt {BRAND.colors.cobalt}</li><li>Light cobalt {BRAND.colors.cobaltLight}</li>
              <li>Orange {BRAND.colors.orange}</li><li>Ink {BRAND.colors.ink}</li>
            </ul>
          </div>
          <div className="surface-card p-6 md:col-span-2">
            <h2 className="font-display text-lg font-semibold">Company</h2>
            <p className="mt-3 text-sm text-muted-foreground">{COMPANY_LINE}</p>
            <p className="mt-3 text-sm text-muted-foreground">Press contact: <a className="text-primary-glow hover:underline" href="mailto:support@telecom.bd">support@telecom.bd</a></p>
          </div>
          <div className="surface-card p-6 md:col-span-2">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Email partner</p>
            <a href="https://replay.email" target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex min-h-[44px] items-center gap-3">
              <img src="https://replay.email/logo.png" alt="Replay.Email" className="h-6 w-auto" loading="lazy" />
              <span className="text-primary-glow hover:underline">replay.email</span>
            </a>
            <p className="mt-3 text-sm text-muted-foreground">Replay press kit: <a className="text-primary-glow hover:underline" href="https://replay.email/press" target="_blank" rel="noopener noreferrer">replay.email/press</a></p>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
