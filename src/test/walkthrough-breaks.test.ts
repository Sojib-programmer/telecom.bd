import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { dictionaries } from "@/lib/i18n";
const read = (p: string) => readFileSync(`${process.cwd()}/${p}`, "utf8");

describe("walkthrough breaks (local, pre-deploy)", () => {
  it("sample Add/Buy disabled on product and saved", () => {
    const pd = read("src/pages/shop/ProductDetail.tsx");
    expect(pd).toContain("const isSample = !seller?.is_verified");
    expect(pd).toContain("const canAdd = !isSample");
    expect(pd).toContain("Sample — cannot order yet");
    const saved = read("src/pages/account/Saved.tsx");
    expect(saved).toContain("disabled={sample}");
    expect(saved).toContain("isSampleSeller(p.seller_id, verifiedIds)");
  });
  it("sellers directory does not contradict sample state", () => {
    const d = read("src/pages/shop/SellerDirectory.tsx");
    expect(d).toContain("Sample shops are not live sellers and cannot take orders");
    expect(d).not.toContain("Buy direct");
    expect(d).toContain("No verified shops are live yet");
  });
  it("onboarding previews buyer and seller", () => {
    const auth = read("src/pages/Auth.tsx");
    expect(auth).toContain("Buyer preview body");
    expect(auth).toContain("sell.previewBody");
    expect(auth).toContain("role=buyer");
    expect(dictionaries.bn["buyer.Buyer preview body"]).toBeTruthy();
  });
  it("COD courier/refusal/remittance copy honest", () => {
    const en = dictionaries.en;
    expect(en["sell.codFlow"]).toContain("pending Pathao store approval");
    expect(en["sell.codFlow"]).toContain("Pathao InstaPay remits to Telecom.bd");
    expect(en["sell.ruleReturns"]).toContain("not decided yet");
    expect(en["sell.ruleReturns"]).toContain("confirmed before dispatch");
    expect(dictionaries.bn["sell.codFlow"]).toContain("Pathao");
    const policy = read("src/pages/PolicyPage.tsx");
    expect(policy).toContain("subject to Telecom.bd store approval");
    expect(policy).toContain("Who bears return courier cost is not decided yet");
    expect(policy).not.toContain("Steadfast, Pathao and RedX");
  });
  it("price contrast uses primary-glow", () => {
    for (const f of ["src/pages/shop/ProductDetail.tsx","src/pages/shop/Shop.tsx","src/pages/shop/SellerShop.tsx","src/pages/account/Saved.tsx"])
      expect(read(f)).toContain("text-primary-glow");
  });
});
