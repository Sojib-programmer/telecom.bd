import { Link } from "react-router-dom";
import { MessageCircle, Send, MapPin, Mail } from "lucide-react";
import { SITE, supportWaLink } from "@/config/site";
import logoIcon from "@/assets/logo-icon.png";


export function SiteFooter() {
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
            Bangladesh's verified on-demand sourcing network for mobile phone
            repair parts. Verified suppliers. Transparent pricing. No middlemen.
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Platform</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/catalog" className="hover:text-foreground">Catalog</Link></li>
            <li><Link to="/blog" className="hover:text-foreground">Blog</Link></li>
            <li><Link to="/about" className="hover:text-foreground">About</Link></li>
            <li><Link to="/auth?mode=signup&role=buyer" className="hover:text-foreground">For repair shops</Link></li>
            <li><Link to="/auth?mode=signup&role=supplier" className="hover:text-foreground">For suppliers</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Help & Policies</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <a
                href={supportWaLink("Hi Telecom.bd, I need help with an order.")}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 hover:text-foreground"
              >
                <MessageCircle className="h-4 w-4" /> WhatsApp support
              </a>
            </li>
            <li>
              <a href={`https://t.me/${SITE.supportTelegram}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-foreground">
                <Send className="h-4 w-4" /> Telegram Network
              </a>
            </li>
            <li>
              <a href={`mailto:${SITE.supportEmail}`} className="flex items-center gap-2 hover:text-foreground">
                <Mail className="h-4 w-4" /> {SITE.supportEmail}
              </a>
            </li>
            <li><Link to="/policies/shipping" className="hover:text-foreground">Shipping & Delivery</Link></li>
            <li><Link to="/policies/returns" className="hover:text-foreground">Return & Refund</Link></li>
            <li><Link to="/policies/terms" className="hover:text-foreground">Terms of Service</Link></li>
            <li><Link to="/policies/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-sm font-semibold">Registered Office</h4>
          <address className="not-italic text-sm text-muted-foreground">
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Kashidanga City Gate,<br />
                Rajpara, Rajshahi-6201,<br />
                Bangladesh
              </span>
            </div>
          </address>
        </div>
      </div>

      {/* LEGAL STRIP */}
      <div className="border-t border-border/60 bg-secondary/20">
        <div className="container py-6 text-xs text-muted-foreground">
          <p className="leading-relaxed">
            <strong className="text-foreground">Telecom.bd Limited</strong> — A private limited
            company incorporated under the Companies Act, 1994 (Act XVIII of 1994).
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono">
            <span>Reg. No: <span className="text-foreground">RAJC-2483/2025</span></span>
            <span className="hidden md:inline">|</span>
            <span>TIN: <span className="text-foreground">317774303960</span></span>
            <span className="hidden md:inline">|</span>
            <span>Trade Licence: <span className="text-foreground">01/13-2665</span></span>
          </p>
        </div>
      </div>

      <div className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Telecom.bd Limited — All rights reserved.
      </div>
    </footer>
  );
}
