import {
  LayoutDashboard, ShoppingBag, ListChecks, Heart, MapPin, User as UserIcon, Bell,
  Package, Percent, Users, BarChart3, Settings, Inbox, FilePlus2, ClipboardList, Tags, Wallet, PackageX,
  type LucideIcon,
} from "lucide-react";
import type { AppRole } from "@/contexts/AuthContext";
import { FEATURES } from "@/config/site";

export interface NavEntry {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Key into the dashboard summary object used to render a count badge. */
  badgeKey?: string;
  section: "Shop" | "Selling" | "Admin" | "Account";
}

/**
 * One menu for the whole signed-in area. Sections are shown only when the
 * account can actually use them, so buyers never see seller or admin items.
 */
export function buildNav(roles: AppRole[]): NavEntry[] {
  const isSeller = roles.includes("supplier");
  const isAdmin = roles.includes("admin");

  const entries: NavEntry[] = [
    { to: "/buyer", label: "Home", icon: LayoutDashboard, section: "Shop" },
    { to: "/shop", label: "Browse shop", icon: ShoppingBag, section: "Shop" },
    { to: "/account/orders", label: "My orders", icon: ListChecks, badgeKey: "active_orders", section: "Shop" },
    { to: "/account/saved", label: "Saved items", icon: Heart, badgeKey: "saved_count", section: "Shop" },
  ];

  if (FEATURES.requestForQuote) {
    entries.push(
      { to: "/request/new", label: "New request", icon: FilePlus2, section: "Shop" },
      { to: "/buyer/requests", label: "My requests", icon: ClipboardList, section: "Shop" },
    );
  }

  if (isSeller) {
    entries.push(
      { to: "/supplier", label: "Seller home", icon: LayoutDashboard, section: "Selling" },
      { to: "/seller/products", label: "My listings", icon: Package, badgeKey: "pending_review", section: "Selling" },
      { to: "/seller/orders", label: "Orders to fulfil", icon: ListChecks, badgeKey: "to_pack", section: "Selling" },
      { to: "/seller/stock", label: "Stock alerts", icon: PackageX, section: "Selling" },
      { to: "/seller/payouts", label: "Payouts & commission", icon: Wallet, section: "Selling" },
      ...(FEATURES.requestForQuote
        ? [
            { to: "/supplier/requests", label: "Open requests", icon: Inbox, section: "Selling" as const },
            { to: "/supplier/orders", label: "Request orders", icon: ClipboardList, section: "Selling" as const },
          ]
        : []),
      { to: "/shop/sellers", label: "Shop directory", icon: ShoppingBag, section: "Selling" },
      { to: "/supplier/profile", label: "Shop settings", icon: Settings, section: "Selling" },
    );
  }

  if (isAdmin) {
    entries.push(
      { to: "/admin", label: "Admin home", icon: LayoutDashboard, section: "Admin" },
      { to: "/admin/moderation", label: "Moderation", icon: Package, badgeKey: "pending_suppliers", section: "Admin" },
      { to: "/admin/suppliers", label: "Sellers", icon: Users, badgeKey: "pending_suppliers", section: "Admin" },
      { to: "/admin/products", label: "Listings", icon: Package, badgeKey: "pending_products", section: "Admin" },
      { to: "/admin/categories", label: "Categories", icon: Tags, section: "Admin" },
      { to: "/admin/orders", label: "All orders", icon: ListChecks, section: "Admin" },
      { to: "/admin/commission", label: "Commission", icon: Percent, section: "Admin" },
      { to: "/admin/analytics", label: "Analytics", icon: BarChart3, section: "Admin" },
    );
  }

  entries.push(
    { to: "/account/profile", label: "Profile", icon: UserIcon, section: "Account" },
    { to: "/account/addresses", label: "Addresses", icon: MapPin, section: "Account" },
    { to: "/account/notifications", label: "Notifications", icon: Bell, badgeKey: "unread_notifications", section: "Account" },
  );

  return entries;
}
