import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { TopNav } from "@/components/TopNav";
import { LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { buildNav, type NavEntry } from "@/lib/nav";

interface LegacyNavItem { to: string; label: string; icon: LucideIcon; }

const SECTION_ORDER: NavEntry["section"][] = ["Shop", "Selling", "Admin", "Account"];

/** Counts used for the badges next to menu items. */
function useNavBadges() {
  const { user, roles } = useAuth();
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!user) {
      setCounts({});
      return;
    }
    let cancelled = false;
    const calls: Promise<any>[] = [Promise.resolve(supabase.rpc("buyer_dashboard" as any) as any)];
    if (roles.includes("supplier")) calls.push(Promise.resolve(supabase.rpc("seller_dashboard" as any) as any));
    if (roles.includes("admin")) calls.push(Promise.resolve(supabase.rpc("admin_dashboard" as any) as any));
    Promise.all(calls).then((results) => {
      if (cancelled) return;
      const merged: Record<string, number> = {};
      for (const r of results) {
        const obj = (r?.data as Record<string, any>) ?? {};
        for (const [k, v] of Object.entries(obj)) {
          const n = Number(v);
          if (!Number.isNaN(n)) merged[k] = n;
        }
      }
      setCounts(merged);
    });
    return () => {
      cancelled = true;
    };
  }, [user, roles.join(",")]);

  return counts;
}

export function DashboardShell({
  title,
  subtitle,
  actions,
  children,
}: {
  /** @deprecated the menu is now built from the account's roles */
  navItems?: LegacyNavItem[];
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const loc = useLocation();
  const { roles } = useAuth();
  const counts = useNavBadges();
  const entries = buildNav(roles);

  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <div className="container flex-1 py-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold md:text-3xl">{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
          </div>
          {actions}
        </div>

        <div className="grid gap-6 md:grid-cols-[230px_1fr]">
          <nav aria-label="Account menu" className="md:sticky md:top-20 md:self-start">
            {/* Mobile: one scrollable strip. Desktop: grouped sections. */}
            <ul className="flex gap-1 overflow-x-auto pb-1 md:hidden">
              {entries.map((it) => (
                <li key={it.to}>
                  <NavLinkItem entry={it} count={it.badgeKey ? counts[it.badgeKey] : undefined} pathname={loc.pathname} />
                </li>
              ))}
            </ul>

            <div className="hidden md:block">
              {SECTION_ORDER.map((section) => {
                const items = entries.filter((e) => e.section === section);
                if (items.length === 0) return null;
                return (
                  <div key={section} className="mb-4">
                    <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {section}
                    </div>
                    <ul className="space-y-0.5">
                      {items.map((it) => (
                        <li key={it.to}>
                          <NavLinkItem entry={it} count={it.badgeKey ? counts[it.badgeKey] : undefined} pathname={loc.pathname} />
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </nav>

          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </div>
  );
}

function NavLinkItem({
  entry,
  count,
  pathname,
}: {
  entry: NavEntry;
  count?: number;
  pathname: string;
}) {
  const active = pathname === entry.to || pathname.startsWith(entry.to + "/");
  return (
    <Link
      to={entry.to}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors ${
        active ? "bg-primary/10 text-primary-glow" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
      }`}
    >
      <entry.icon className="h-4 w-4 shrink-0" />
      <span className="flex-1">{entry.label}</span>
      {count ? (
        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}
