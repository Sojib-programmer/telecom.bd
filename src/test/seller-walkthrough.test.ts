import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { dictionaries } from "@/lib/i18n";
const read = (p: string) => readFileSync(`${process.cwd()}/${p}`, "utf8");

describe("seller walkthrough fixes", () => {
  it("wires /sell landing and seller links to it", () => {
    expect(read("src/App.tsx")).toContain('path="/sell"');
    expect(read("src/pages/shop/SellerDirectory.tsx")).toContain('to="/sell">Open a shop');
    expect(read("public/sitemap.xml")).toContain("https://telecom.bd/sell");
  });
  it("publishes exact commission 10/15/20 with Bangla", () => {
    const sell = read("src/pages/Sell.tsx");
    for (const r of ["10%", "15%", "20%"]) expect(sell).toContain(r);
    expect(dictionaries.en["sell.commissionNormal"]).toBeTruthy();
    expect(dictionaries.bn["sell.commissionNormal"]).toBeTruthy();
    expect(dictionaries.bn["sell.title"]).toBeTruthy();
  });
  it("shipping policy matches code truth 80 / free 3000 / 1-2 / 2-4", () => {
    const policy = read("src/pages/PolicyPage.tsx");
    expect(policy).toContain("flat ৳80");
    expect(policy).toContain("Inside Dhaka: 1–2");
    expect(policy).toContain("Outside Dhaka: 2–4");
    expect(policy).not.toContain("৳60");
  });
  it("supplier signup preview and seller terminology", () => {
    const auth = read("src/pages/Auth.tsx");
    expect(auth).toContain("sell.previewBody");
    expect(auth).toContain("sell.subtitle");
    expect(auth).not.toContain("Supplier onboarding");
    expect(read("src/components/ProtectedRoute.tsx")).toContain("redirect=");
  });
});
