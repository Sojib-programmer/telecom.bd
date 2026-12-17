import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
const nav = readFileSync("src/components/TopNav.tsx", "utf8");
const logo = readFileSync("src/components/BrandLogo.tsx", "utf8");
describe("mobile header 390px", () => {
  it("get started and language collapse into menu below sm", () => {
    expect(nav).toContain("hidden bg-gradient-primary");
    expect(nav).toContain("sm:inline-flex");
    expect(nav).toContain('nav("/auth?mode=signup")');
    expect(nav).toContain('setLang("bn")');
  });
  it("sign in stays visible compact, logo shrinks on mobile", () => {
    expect(nav).toContain("whitespace-nowrap px-2");
    expect(logo).toContain("text-[1.05rem]");
    expect(nav).toContain("min-w-0");
  });
});
