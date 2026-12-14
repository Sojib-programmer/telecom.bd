import { describe, expect, it } from "vitest";
import { isSampleSeller } from "@/hooks/useVerifiedSellers";

describe("isSampleSeller", () => {
  it("missing seller is sample", () => {
    expect(isSampleSeller(null, new Set(["a"]))).toBe(true);
    expect(isSampleSeller(undefined, new Set())).toBe(true);
  });
  it("unverified seller is sample, verified is live", () => {
    expect(isSampleSeller("seeded", new Set(["real"]))).toBe(true);
    expect(isSampleSeller("real", new Set(["real"]))).toBe(false);
  });
});
