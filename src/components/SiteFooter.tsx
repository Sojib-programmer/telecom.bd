import { Link } from "react-router-dom";
import { MessageCircle, Send } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border/60 bg-background/40">
      <div className="container grid gap-8 py-12 md:grid-cols-4">
        <div>
          <div className="font-display text-lg font-bold">
            Telecom<span className="text-primary">.bd</span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            On-demand sourcing of mobile phone parts across Bangladesh.
            Verified suppliers. No middlemen.
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Platform</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/catalog" className="hover:text-foreground">Catalog</Link></li>
            <li><Link to="/blog" className="hover:text-foreground">Blog</Link></li>
            <li><Link to="/auth?mode=signup&role=buyer" className="hover:text-foreground">For repair shops</Link></li>
            <li><Link to="/auth?mode=signup&role=supplier" className="hover:text-foreground">For suppliers</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Channels</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li className="flex items-center gap-2"><MessageCircle className="h-4 w-4" /> WhatsApp Order Line</li>
            <li className="flex items-center gap-2"><Send className="h-4 w-4" /> Telegram Network</li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">About</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>Dhaka, Bangladesh</li>
            <li>support@telecom.bd</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Telecom.bd — On-demand repair supply network.
      </div>
    </footer>
  );
}
