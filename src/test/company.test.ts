import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { BRAND, COMPANY_LINE, NETWORK_LINKS } from "@/lib/company";

const read = (path: string) => readFileSync(path, "utf8");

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

describe("Telecom.bd branding", () => {
  it("keeps one brand name, legal name and colour set", () => {
    expect(BRAND.name).toBe("Telecom.bd");
    expect(BRAND.legalName).toBe("Marketsync Global Ltd.");
    expect(BRAND.colors).toEqual({
      cobalt: "#123C8C",
      cobaltLight: "#1A4EB0",
      orange: "#FF7A00",
      ink: "#0A1220",
    });
  });

  it("uses the same legal identity and honest COD claims in public metadata", () => {
    const index = read("index.html");
    const llms = read("public/llms.txt");
    const manifest = JSON.parse(read("public/manifest.webmanifest"));

    expect(index).toContain('"legalName": "Marketsync Global Ltd."');
    expect(index).toContain("https://telecom.bd/og-image.svg");
    expect(index).toContain('href="/manifest.webmanifest"');
    expect(llms).toContain("Payment is cash on delivery only");
    expect(manifest).toMatchObject({
      name: "Telecom.bd",
      short_name: "Telecom.bd",
      theme_color: BRAND.colors.cobalt,
      background_color: BRAND.colors.ink,
    });

    for (const text of [index, llms]) {
      expect(text).not.toContain("Telecom.bd Limited");
      expect(text).not.toMatch(/same-day|instant quotes|quotes in minutes/i);
      expect(text).not.toContain("gpt-engineer-file-uploads");
    }
  });

  it("offers no platform warranty — seller warranty only", () => {
    const wording =
      "Warranty, if any, is provided by the seller as stated in the listing. Telecom.bd does not provide warranty.";
    for (const path of [
      "src/lib/i18n.ts",
      "src/pages/PolicyPage.tsx",
      "src/content/blog.ts",
      "public/llms.txt",
    ]) {
      const text = read(path);
      expect(text).toContain(wording);
      expect(text).not.toMatch(/3-day|24-hour DOA|dead-on-arrival replacement/i);
    }
  });

  it("keeps the buyer order page pure COD with no TrxID payment path", () => {
    const orderDetail = read("src/pages/buyer/OrderDetail.tsx");
    expect(orderDetail).toContain("Cash on delivery");
    expect(orderDetail).not.toContain("order_record_payment");
    expect(orderDetail).not.toContain('placeholder="Transaction ID"');
    expect(orderDetail).not.toContain("Submit payment");
  });
});
