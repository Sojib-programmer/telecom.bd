import { Link } from "react-router-dom";
import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/contexts/LanguageContext";
import { ArrowRight, Camera, ClipboardCheck, PackageCheck, Wallet } from "lucide-react";

/** /sell — public seller landing: how it works, commission, documents. */
export default function Sell() {
  const { t } = useTranslation();
  const steps = [
    { icon: ClipboardCheck, title: t("sell.step1Title"), body: t("sell.step1Body") },
    { icon: Camera, title: t("sell.step2Title"), body: t("sell.step2Body") },
    { icon: PackageCheck, title: t("sell.step3Title"), body: t("sell.step3Body") },
    { icon: Wallet, title: t("sell.step4Title"), body: t("sell.step4Body") },
  ];
  const commission = [
    { label: t("sell.commissionNormal"), rate: "10%" },
    { label: t("sell.commissionUrgent"), rate: "15%" },
    { label: t("sell.commissionEmergency"), rate: "20%" },
  ];
  return (
    <PublicLayout>
      <Seo title="Sell on Telecom.bd — Seller onboarding" description="Open a seller shop on Telecom.bd. Free to list, commission only on completed sales: normal 10%, urgent 15%, emergency 20%. Cash on delivery." path="/sell" />
      <section className="container max-w-4xl py-12">
        <h1 className="font-display text-3xl font-bold">{t("sell.title")}</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">{t("sell.intro")}</p>
        <Button asChild className="mt-6 bg-gradient-primary shadow-glow hover:opacity-90">
          <Link to="/auth?mode=signup&role=supplier">{t("sell.cta")} <ArrowRight className="ml-2 h-4 w-4" /></Link>
        </Button>

        <h2 className="mt-12 font-display text-xl font-semibold">{t("sell.howTitle")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {steps.map((s) => (
            <Card key={s.title} className="surface-card"><CardContent className="p-5">
              <s.icon className="h-6 w-6 text-primary-glow" />
              <h3 className="mt-2 font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.body}</p>
            </CardContent></Card>
          ))}
        </div>

        <h2 className="mt-12 font-display text-xl font-semibold">{t("sell.commissionTitle")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t("sell.commissionIntro")}</p>
        <div className="mt-4 overflow-hidden rounded-lg border border-border/60">
          <table className="w-full text-sm">
            <tbody>
              {commission.map((c) => (
                <tr key={c.label} className="border-b border-border/40 last:border-0">
                  <td className="px-4 py-3">{c.label}</td>
                  <td className="px-4 py-3 text-right font-semibold">{c.rate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{t("sell.codFlow")}</p>

        <h2 className="mt-12 font-display text-xl font-semibold">{t("sell.docsTitle")}</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>{t("sell.docNid")}</li>
          <li>{t("sell.docLicence")}</li>
          <li>{t("sell.docShop")}</li>
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">{t("sell.docsNote")}</p>

        <h2 className="mt-12 font-display text-xl font-semibold">{t("sell.rulesTitle")}</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>{t("sell.rulePhoto")}</li>
          <li>{t("sell.ruleDispatch")}</li>
          <li>{t("sell.ruleReturns")}</li>
          <li>{t("sell.ruleShipping")}</li>
        </ul>

        <h2 className="mt-12 font-display text-xl font-semibold">{t("sell.gradeTitle")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t("sell.gradeBody")}</p>

        <h2 className="mt-12 font-display text-xl font-semibold">{t("sell.verifyTitle")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t("sell.verifyBody")}</p>

        <h2 className="mt-12 font-display text-xl font-semibold">{t("sell.settlementTitle")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t("sell.settlementBody")}</p>

        <Button asChild className="mt-10 bg-gradient-primary shadow-glow hover:opacity-90">
          <Link to="/auth?mode=signup&role=supplier">{t("sell.cta")} <ArrowRight className="ml-2 h-4 w-4" /></Link>
        </Button>
      </section>
    </PublicLayout>
  );
}
