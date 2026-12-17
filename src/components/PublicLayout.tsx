import { TopNav } from "@/components/TopNav";
import { SiteFooter } from "@/components/SiteFooter";

export function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip">
      <TopNav />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
