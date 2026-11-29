import { describe, it, expect } from "vitest";
import { COMPANY_LINE, NETWORK_LINKS } from "@/lib/company";

describe("company details in the footer", () => {
  it("uses Sojib's exact company line, verbatim", () => {
    expect(COMPANY_LINE).toBe(
      "Marketsync Global Ltd. · Reg. No RAJC-2483/2025 · TIN 317774303960 · Trade Licence 01/13-2665 · Kashidanga City Gate, Rajpara, Rajshahi-6201, Bangladesh · Incorporated under the Companies Act, 1994 (Act XVIII of 1994).",
    );
  });

  it("links the three sister sites", () => {
    expect(NETWORK_LINKS.map((l) => l.href)).toEqual([
      "https://resale.bd",
      "https://dropshop.bd",
      "https://1shop.bd",
    ]);
  });
});
