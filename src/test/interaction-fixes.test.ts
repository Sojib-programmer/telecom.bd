import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

describe("interaction audit fixes", () => {
  it("shop metadata is COD only, no online payment promise", () => {
    const shop = read("src/pages/shop/Shop.tsx");
    expect(shop).not.toMatch(/online payment/i);
    expect(shop).toContain("Cash on delivery only");
  });

  it("Google sign-in uses Supabase directly, not Lovable", () => {
    const auth = read("src/pages/Auth.tsx");
    expect(auth).toContain('supabase.auth.signInWithOAuth');
    expect(auth).toContain('provider: "google"');
    expect(auth).not.toContain("integrations/lovable");
  });

  it("mobile nav menu exists", () => {
    const nav = read("src/components/TopNav.tsx");
    expect(nav).toContain('aria-label="Menu"');
    expect(nav).toContain("md:hidden");
  });

  it("checkout is a form so Enter submits", () => {
    const checkout = read("src/pages/shop/Checkout.tsx");
    expect(checkout).toContain("onSubmit={(e) => {");
    expect(checkout).toContain('type="submit"');
  });

  it("product page can save items and starts at minimum qty", () => {
    const detail = read("src/pages/shop/ProductDetail.tsx");
    expect(detail).toContain("toggleSaved(product.id)");
    expect(detail).toContain("setQty(data.min_order_qty)");
  });
});
