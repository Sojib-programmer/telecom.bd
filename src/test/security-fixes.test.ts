import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string) => readFileSync(path, "utf8");

describe("security audit fixes", () => {
  it("product/shop images use public URLs, no 5-year signed URLs", () => {
    for (const f of [
      "src/pages/seller/SellerProductForm.tsx",
      "src/pages/supplier/SupplierOnboarding.tsx",
      "src/pages/supplier/SupplierProfile.tsx",
    ]) {
      const src = read(f);
      expect(src).not.toContain("365 * 5");
      expect(src).toContain("getPublicUrl(path)");
    }
  });
});
