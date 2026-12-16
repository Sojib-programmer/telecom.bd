import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
const css = readFileSync("src/index.css", "utf8");
const cart = readFileSync("src/pages/shop/Cart.tsx", "utf8");
const button = readFileSync("src/components/ui/button.tsx", "utf8");
describe("visual easiness", () => {
  it("contrast tokens raised", () => { expect(css).toContain("--muted-foreground: 216 25% 84%"); expect(css).toContain("::placeholder"); });
  it("44px targets", () => { expect(button).toContain("min-h-[44px]"); expect(cart).toContain("h-11 w-11"); });
  it("sample cart checkout disabled with request CTA", () => { expect(cart).toContain("hasSample ?"); expect(cart).toContain("disabled aria-disabled"); expect(cart).toContain('to="/request-part"'); });
});
