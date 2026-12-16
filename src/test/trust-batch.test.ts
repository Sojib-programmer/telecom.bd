import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
const i18n = readFileSync("src/lib/i18n.ts", "utf8");
const indexHtml = readFileSync("index.html", "utf8");
const policy = readFileSync("src/pages/PolicyPage.tsx", "utf8");
describe("audit trust batch", () => {
  it("no Authentic hero claim", () => { expect(i18n).not.toContain("Authentic phone parts"); expect(i18n).toContain("Clearly graded phone parts"); });
  it("grade definitions present", () => { for (const s of ["Original:", "OEM:", "High Copy:", "Copy:"]) expect(i18n + policy).toContain(s); });
  it("verification labels separate", () => { expect(policy).toContain("physical inventory inspected"); expect(i18n).toContain("Identity checked"); });
  it("dispute + settlement + whole-cart shipping", () => { expect(policy).toContain("Dispute framework"); expect(policy).toContain("whole cart total"); expect(i18n).toContain("confirmed in writing before first dispatch"); });
  it("meta honest + pending shop", () => { expect(indexHtml).not.toContain("verified sellers"); expect(i18n).toContain("starts pending review"); });
});
