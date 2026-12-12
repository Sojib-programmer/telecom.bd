import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { rankBySearch, searchScore } from "@/lib/search";
import { BD_DISTRICTS } from "@/lib/types";

const read = (p: string) => readFileSync(`${process.cwd()}/${p}`, "utf8");

describe("buyer walkthrough fixes", () => {
  it("ranks real displays above housing and tempered glass for screen search", () => {
    const titles = [
      "iPhone 13 Pro Max Rear Housing",
      "iPhone 13 Tempered Glass Protector",
      "iPhone 11 LCD Display Assembly",
      "iPhone 13 OLED Display",
    ];
    const ranked = rankBySearch("iPhone screen", titles, (t) => t);
    expect(ranked[0]).toContain("Display");
    expect(ranked[1]).toContain("Display");
    expect(searchScore("iPhone screen", "iPhone 11 LCD Display Assembly"))
      .toBeGreaterThan(searchScore("iPhone screen", "iPhone 13 Pro Max Rear Housing"));
  });

  it("has all 64 districts for checkout dropdown", () => {
    expect(BD_DISTRICTS).toHaveLength(64);
    expect(new Set(BD_DISTRICTS).size).toBe(64);
    expect(BD_DISTRICTS).toContain("Dhaka");
  });

  it("wires guest request-part route and links, no dead end", () => {
    expect(read("src/App.tsx")).toContain('path="/request-part"');
    expect(read("src/pages/RequestPart.tsx")).toContain("A free account is needed to post a request");
    expect(read("src/pages/Index.tsx")).toContain('to: "/request-part"');
    expect(read("src/pages/BlogPost.tsx")).toContain('to="/request-part"');
    expect(read("src/pages/shop/Shop.tsx")).toContain("/request-part");
  });

  it("shop filters compose with search and offer condition/brand/sort", () => {
    const shop = read("src/pages/shop/Shop.tsx");
    expect(shop).toContain("pillParams");
    expect(shop).toContain('update("cond"');
    expect(shop).toContain('update("brand"');
    expect(shop).toContain("price-asc");
    expect(shop).toContain("displayed.length");
  });

  it("product explains High Copy, For-brand, COD/returns; auth buyer-friendly", () => {
    const pd = read("src/pages/shop/ProductDetail.tsx");
    expect(pd).toContain("High Copy grade");
    expect(pd).toContain("For {brand}");
    expect(pd).toContain("Cash on delivery — inspect");
    const auth = read("src/pages/Auth.tsx");
    expect(auth).not.toContain("Verified suppliers only");
    expect(auth).toContain("Buyer & repair shop access");
  });

  it("checkout district dropdown + optional email; cart COD/progress; footer spacing; placeholder label", () => {
    const co = read("src/pages/shop/Checkout.tsx");
    expect(co).toContain("BD_DISTRICTS.map");
    expect(co).toContain("Email (optional");
    expect(co).toContain("notesWithEmail");
    const cart = read("src/pages/shop/Cart.tsx");
    expect(cart).toContain("free delivery");
    expect(cart).toContain("Cash on delivery — pay when");
    expect(read("src/components/SiteFooter.tsx")).toContain("© ${num");
    expect(read("src/components/ProductImage.tsx")).toContain("Photo coming from seller");
  });
});
