import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
const read = (p: string) => readFileSync(p, "utf8");
describe("press page", () => {
  it("route footer sitemap replay links honest", () => {
    expect(read("src/App.tsx")).toContain('path="/press"');
    expect(read("src/pages/Press.tsx")).toContain("Email partner");
    expect(read("src/pages/Press.tsx")).toContain("https://replay.email/logo.png");
    expect(read("src/pages/Press.tsx")).toContain("https://replay.email/press");
    expect(read("src/pages/Press.tsx")).toContain("Sample catalogue labelled");
    expect(read("src/pages/Press.tsx")).not.toContain("Powered by Replay");
    expect(read("src/components/SiteFooter.tsx")).toContain('to="/press"');
    expect(read("src/components/SiteFooter.tsx")).not.toContain("replay.email");
    expect(read("src/components/SiteFooter.tsx")).not.toContain("Powered by");
    expect(read("public/sitemap.xml")).toContain("https://telecom.bd/press");
  });
});
