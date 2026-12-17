import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth, hasRole } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { LogOut, LayoutDashboard, User as UserIcon, ShoppingCart, Heart, MapPin, ListChecks, Menu } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { NotificationBell } from "@/components/NotificationBell";
import { BrandLogo } from "@/components/BrandLogo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useTranslation } from "@/contexts/LanguageContext";

export function TopNav() {
  const { session, user, roles, signOut } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const { count: cartCount } = useCart();
  const { t, lang, setLang } = useTranslation();
  const initials = (user?.email ?? "?").slice(0, 2).toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="container flex h-16 min-w-0 items-center justify-between gap-2 sm:gap-4">
        <Link to="/" aria-label="Telecom.bd home" className="shrink-0">
          <BrandLogo size={30} />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <NavItem to="/shop" active={loc.pathname.startsWith("/shop") && !loc.pathname.startsWith("/shop/seller")}>{t("nav.shop")}</NavItem>
          <NavItem to="/shop/sellers" active={loc.pathname.startsWith("/shop/seller")}>{t("nav.sellers")}</NavItem>
          <NavItem to="/catalog" active={loc.pathname.startsWith("/catalog")}>{t("nav.catalog")}</NavItem>
          <NavItem to="/guides" active={loc.pathname.startsWith("/guides")}>{t("nav.guides")}</NavItem>
          <NavItem to="/blog" active={loc.pathname.startsWith("/blog")}>{t("nav.blog")}</NavItem>
          <NavItem to="/about" active={loc.pathname.startsWith("/about")}>{t("nav.about")}</NavItem>
          {session && <NavItem to="/dashboard" active={loc.pathname.startsWith("/dashboard")}>{t("nav.dashboard")}</NavItem>}
          {session && hasRole(roles, "admin") && (
            <NavItem to="/admin" active={loc.pathname.startsWith("/admin")}>{t("nav.admin")}</NavItem>
          )}
        </nav>

        <div className="flex min-w-0 shrink-0 items-center gap-0.5 sm:gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Menu">
                <Menu className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem onClick={() => nav("/shop")}>{t("nav.shop")}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => nav("/shop/sellers")}>{t("nav.sellers")}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => nav("/catalog")}>{t("nav.catalog")}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => nav("/guides")}>{t("nav.guides")}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => nav("/blog")}>{t("nav.blog")}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => nav("/about")}>{t("nav.about")}</DropdownMenuItem>
              {session && <DropdownMenuItem onClick={() => nav("/dashboard")}>{t("nav.dashboard")}</DropdownMenuItem>}
              {session && hasRole(roles, "admin") && (
                <DropdownMenuItem onClick={() => nav("/admin")}>{t("nav.admin")}</DropdownMenuItem>
              )}
              {!session && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => nav("/auth")}>{t("nav.signIn")}</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => nav("/auth?mode=signup")}>{t("nav.getStarted")}</DropdownMenuItem>
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setLang("en")} aria-pressed={lang === "en"}>EN{lang === "en" ? " ✓" : ""}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setLang("bn")} aria-pressed={lang === "bn"}>বাং{lang === "bn" ? " ✓" : ""}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <span className="hidden sm:inline-flex">
            <LanguageSwitcher />
          </span>
          {session && <NotificationBell />}
          <Button variant="ghost" size="icon" className="relative" onClick={() => nav("/cart")} aria-label={t("nav.cart")}>
            <ShoppingCart className="h-4 w-4" />
            {cartCount > 0 && (
              <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                {cartCount}
              </span>
            )}
          </Button>
          {!session ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => nav("/auth")} className="whitespace-nowrap px-2 sm:px-3">{t("nav.signIn")}</Button>
              <Button size="sm" onClick={() => nav("/auth?mode=signup")} className="hidden bg-gradient-primary shadow-glow hover:opacity-90 sm:inline-flex">
                {t("nav.getStarted")}
              </Button>
            </>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-11 min-h-[44px] gap-2 px-2">
                  <Avatar className="h-7 w-7">
                    <AvatarFallback className="bg-secondary text-xs">{initials}</AvatarFallback>
                  </Avatar>
                  <div className="hidden flex-col items-start sm:flex">
                    <span className="text-xs font-medium leading-none">{user?.email?.split("@")[0]}</span>
                    <div className="mt-0.5 flex gap-1">
                      {roles.map((r) => (
                        <Badge key={r} variant="secondary" className="h-4 px-1 text-[9px] uppercase">{r}</Badge>
                      ))}
                    </div>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="text-xs">{user?.email}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => nav("/dashboard")}>
                  <LayoutDashboard className="mr-2 h-4 w-4" /> {t("nav.dashboard")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => nav("/account/profile")}>
                  <UserIcon className="mr-2 h-4 w-4" /> {t("nav.profile")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => nav("/account/orders")}>
                  <ListChecks className="mr-2 h-4 w-4" /> {t("nav.myOrders")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => nav("/account/saved")}>
                  <Heart className="mr-2 h-4 w-4" /> {t("nav.saved")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => nav("/account/addresses")}>
                  <MapPin className="mr-2 h-4 w-4" /> {t("nav.addresses")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={async () => { await signOut(); nav("/"); }}>
                  <LogOut className="mr-2 h-4 w-4" /> {t("nav.signOut")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
}

function NavItem({ to, active, children }: { to: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
        active ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </Link>
  );
}
