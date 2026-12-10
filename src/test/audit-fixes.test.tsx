import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Routes, Route, Link } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import Blog from "@/pages/Blog";
import BlogPost from "@/pages/BlogPost";
import { dictionaries } from "@/lib/i18n";
import { BLOG_POSTS } from "@/content/blog";

vi.mock("@/components/PublicLayout", () => ({
  PublicLayout: ({ children }: any) => <div>{children}</div>,
}));
vi.mock("@/components/Seo", () => ({ Seo: () => null }));

describe("audit fixes", () => {
  it("blog list renders and All posts navigation target renders", async () => {
    const slug = BLOG_POSTS[0].slug;
    render(
      <LanguageProvider>
        <MemoryRouter initialEntries={[`/blog/${slug}`]}>
          <Routes>
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
          </Routes>
        </MemoryRouter>
      </LanguageProvider>,
    );
    expect(screen.getByText("All posts")).toBeInTheDocument();
  });

  it("blog list renders posts", () => {
    render(
      <LanguageProvider>
        <MemoryRouter initialEntries={["/blog"]}>
          <Blog />
        </MemoryRouter>
      </LanguageProvider>,
    );
    expect(screen.getByText(/Sourcing, pricing/)).toBeInTheDocument();
  });

  it("catalog grammar and about Bangla keys exist", () => {
    expect(dictionaries.en["catalog.model"]).toBe("{count} model");
    for (const k of Object.keys(dictionaries.en).filter((x) => x.startsWith("about."))) {
      expect(dictionaries.bn[k as keyof typeof dictionaries.en], k).toBeTruthy();
    }
  });

  it("no stale live-price or minutes-quote claims in guides/blog copy", () => {
    expect(dictionaries.en["guides.subtitle"]).not.toMatch(/live price/i);
    const body = BLOG_POSTS.map((p) => p.body + p.description).join("\n");
    expect(body).not.toMatch(/within (8|10|12) minutes|usually within minutes|Same-day in Dhaka/);
  });
});
