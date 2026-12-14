import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { MODEL_PAGES } from "@/lib/modelPages";

const read = (p: string) => readFileSync(p, "utf8");

describe("model SEO pages", () => {
  it("only iPhone/Samsung/Xiaomi display/battery/charging combos, unique slugs", () => {
    expect(MODEL_PAGES).toHaveLength(10);
    expect(new Set(MODEL_PAGES.map((p) => p.slug)).size).toBe(10);
    for (const p of MODEL_PAGES) {
      expect(["Apple", "Samsung", "Xiaomi"]).toContain(p.brand);
      expect(["Display", "Battery", "Charging port"]).toContain(p.component);
      expect(p.productSlug.length).toBeGreaterThan(0);
    }
  });
  it("route wired and every page in sitemap, counted", () => {
    expect(read("src/App.tsx")).toContain('path="/parts/:slug"');
    const sitemap = read("public/sitemap.xml");
    for (const p of MODEL_PAGES) expect(sitemap).toContain(`https://telecom.bd/parts/${p.slug}`);
    expect((sitemap.match(/<loc>/g) ?? []).length).toBe(32);
  });
  it("sample-labelled, no fake stock or order claim", () => {
    const page = read("src/pages/ModelPartPage.tsx");
    expect(page).toContain("SAMPLE");
    expect(page).toContain("not live stock and cannot be ordered");
    expect(page).not.toContain("In stock");
    expect(page).not.toContain("Add to cart");
  });
});
