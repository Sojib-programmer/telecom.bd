import { Link } from "react-router-dom";
import { MessageCircle, Send, MapPin, Mail } from "lucide-react";
import { SITE, supportWaLink } from "@/config/site";
import logoIcon from "@/assets/logo-icon.png";
import { useTranslation } from "@/contexts/LanguageContext";


export function SiteFooter() {
  const { t, num } = useTranslation();
  return (
    <footer className="mt-24 border-t border-border/60 bg-background/40">
      <div className="container grid gap-8 py-12 md:grid-cols-4">
        <div>
          <Link to="/" className="flex items-center gap-2">
            <img src={logoIcon} alt="Telecom.bd logo" className="h-10 w-10 rounded-lg" width={40} height={40} loading="lazy" />
            <span className="font-display text-lg font-bold">
              Telecom<span className="text-primary">.bd</span>
            </span>
          </Link>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("footer.tagline")}
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">{t("footer.platform")}</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/catalog" className="hover:text-foreground">{t("nav.catalog")}</Link></li>
            <li><Link to="/blog" className="hover:text-foreground">{t("nav.blog")}</Link></li>
            <li><Link to="/about" className="hover:text-foreground">{t("nav.about")}</Link></li>
            <li><Link to="/auth?mode=signup&role=buyer" className="hover:text-foreground">{t("footer.forShops")}</Link></li>
            <li><Link to="/auth?mode=signup&role=supplier" className="hover:text-foreground">{t("footer.forSuppliers")}</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">{t("footer.help")}</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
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
      </div>

      {/* LEGAL STRIP */}
      <div className="border-t border-border/60 bg-secondary/20">
        <div className="container py-6 text-xs text-muted-foreground">
          <p className="leading-relaxed">
            <strong className="text-foreground">Telecom.bd Limited</strong> — {t("footer.company")}
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono">
            <span>{t("footer.regNo")}: <span className="text-foreground">RAJC-2483/2025</span></span>
            <span className="hidden md:inline">|</span>
            <span>TIN: <span className="text-foreground">317774303960</span></span>
            <span className="hidden md:inline">|</span>
            <span>{t("footer.tradeLicence")}: <span className="text-foreground">01/13-2665</span></span>
          </p>
        </div>
      </div>

      <div className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
        © {num(new Date().getFullYear())} Telecom.bd Limited — {t("footer.rights")}
      </div>
    </footer>
  );
}
