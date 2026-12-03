/**
 * Company registration details, verbatim as given by Sojib (27 Nov 2026).
 * Legal text — rendered exactly as written, never translated or reformatted.
 */
export const BRAND = {
  name: "Telecom.bd",
  wordmark: "telecom.bd",
  legalName: "Marketsync Global Ltd.",
  tagline: "Mobile phone repair parts, cash on delivery",
  colors: {
    cobalt: "#123C8C",
    cobaltLight: "#1A4EB0",
    orange: "#FF7A00",
    ink: "#0A1220",
  },
} as const;

export const COMPANY_LINE =
  "Marketsync Global Ltd. · Reg. No RAJC-2483/2025 · TIN 317774303960 · Trade Licence 01/13-2665 · Kashidanga City Gate, Rajpara, Rajshahi-6201, Bangladesh · Incorporated under the Companies Act, 1994 (Act XVIII of 1994).";

/** Sister sites in the MarketSync network — outbound links only. */
export const NETWORK_LINKS = [
  { label: "resale.bd", href: "https://resale.bd" },
  { label: "dropshop.bd", href: "https://dropshop.bd" },
  { label: "1shop.bd", href: "https://1shop.bd" },
] as const;
