import { Link } from "react-router-dom";
import { MessageCircle, Send, MapPin, Mail } from "lucide-react";
import { SITE, supportWaLink, SUPPORT_WHATSAPP_IS_PLACEHOLDER } from "@/config/site";
import { BrandLogo } from "@/components/BrandLogo";
import { useTranslation } from "@/contexts/LanguageContext";
import { BRAND, COMPANY_LINE, NETWORK_LINKS } from "@/lib/company";


export function SiteFooter() {
  const { t, num } = useTranslation();
  return (
    <footer className="mt-24 border-t border-border/60 bg-background/40">
      <div className="container grid gap-8 py-12 md:grid-cols-3 lg:grid-cols-5">
        <div>
          <Link to="/" aria-label="Telecom.bd home">
            <BrandLogo size={38} />
          </Link>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("footer.tagline")}
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">{t("footer.platform")}</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/catalog" className="hover:text-foreground">{t("nav.catalog")}</Link></li>
            <li><Link to="/guides" className="hover:text-foreground">{t("nav.guides")}</Link></li>
            <li><Link to="/blog" className="hover:text-foreground">{t("nav.blog")}</Link></li>
            <li><Link to="/about" className="hover:text-foreground">{t("nav.about")}</Link></li>
            <li><Link to="/press" className="hover:text-foreground">Press</Link></li>
            <li><Link to="/auth?mode=signup&role=buyer" className="hover:text-foreground">{t("footer.forShops")}</Link></li>
            <li><Link to="/sell" className="hover:text-foreground">{t("footer.forSuppliers")}</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">{t("footer.help")}</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {!SUPPORT_WHATSAPP_IS_PLACEHOLDER && (
              <li>
                <a
                  href={supportWaLink("Hi Telecom.bd, I need help with an order.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 hover:text-foreground"
                >
                  <MessageCircle className="h-4 w-4" /> {t("footer.whatsapp")}
                </a>
              </li>
            )}
            <li>
              <a href={`https://t.me/${SITE.supportTelegram}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-foreground">
                <Send className="h-4 w-4" /> {t("footer.telegram")}
              </a>
            </li>
            <li>
              <a href={`mailto:${SITE.supportEmail}`} className="flex items-center gap-2 hover:text-foreground">
                <Mail className="h-4 w-4" /> {SITE.supportEmail}
              </a>
            </li>
            <li><Link to="/policies/shipping" className="hover:text-foreground">{t("footer.shipping")}</Link></li>
            <li><Link to="/policies/returns" className="hover:text-foreground">{t("footer.returns")}</Link></li>
            <li><Link to="/policies/terms" className="hover:text-foreground">{t("footer.terms")}</Link></li>
            <li><Link to="/policies/privacy" className="hover:text-foreground">{t("footer.privacy")}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-sm font-semibold">{t("footer.office")}</h4>
          <address className="not-italic text-sm text-muted-foreground">
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t("footer.address")}</span>
            </div>
          </address>
        </div>

        <div>
          <h4 className="mb-3 text-sm font-semibold">{t("footer.network")}</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {NETWORK_LINKS.map((site) => (
              <li key={site.label}>
                <a href={site.href} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
                  {site.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* LEGAL STRIP — company details, verbatim as given by Sojib */}
      <div className="border-t border-border/60 bg-secondary/20">
        <div className="container py-6 text-xs leading-relaxed text-muted-foreground">
          <p>{COMPANY_LINE}</p>
        </div>
      </div>

      <div className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
        {`© ${num(new Date().getFullYear())} ${BRAND.legalName} — ${t("footer.rights")}`}
        <div className="mt-3 flex items-center justify-center gap-2"><span>Powered by</span><a href="https://replay.email" target="_blank" rel="noopener noreferrer" aria-label="Powered by Replay.Email"><img src="https://replay.email/logo.png" alt="Replay.Email" className="h-6 w-auto" loading="lazy" /></a><a href="https://replay.email/press" target="_blank" rel="noopener noreferrer" className="hover:text-foreground">Replay press</a></div>
      </div>
    </footer>
  );
}
