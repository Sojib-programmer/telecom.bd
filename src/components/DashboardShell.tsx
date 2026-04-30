import { Link, useLocation } from "react-router-dom";
import { TopNav } from "@/components/TopNav";
import { LucideIcon } from "lucide-react";

interface NavItem { to: string; label: string; icon: LucideIcon; }

export function DashboardShell({
  navItems, title, children,
}: {
  navItems: NavItem[];
  title: string;
  children: React.ReactNode;
}) {
  const loc = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <TopNav />
      <div className="container flex-1 py-6">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold md:text-3xl">{title}</h1>
        </div>

        <div className="grid gap-6 md:grid-cols-[220px_1fr]">
          <nav className="md:sticky md:top-20 md:self-start">
            <ul className="flex gap-1 overflow-x-auto md:flex-col md:gap-0.5">
              {navItems.map((it) => {
                const active = loc.pathname === it.to || loc.pathname.startsWith(it.to + "/");
                return (
                  <li key={it.to}>
                    <Link
                      to={it.to}
                      className={`flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                      }`}
                    >
                      <it.icon className="h-4 w-4" />
                      {it.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </div>
  );
}
