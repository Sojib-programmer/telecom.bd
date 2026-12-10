import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import ProductDetail from "@/pages/shop/ProductDetail";

// One product reachable at two URLs: the slug URL (canonical) and the id URL
// (via the id fallback lookup). The page must collapse the id URL to the
// slug URL instead of serving identical content at both.
const { PRODUCT, queryFor } = vi.hoisted(() => {
  const PRODUCT = {
    id: "9d43b38e-4aec-42f1-99ac-ee5c7abfe700",
    slug: "samsung-galaxy-s22-8-128gb-refurbished",
    title: "Samsung Galaxy S22 8/128GB — Refurbished",
    status: "active",
    price_bdt: 48000,
    stock_qty: 5,
    min_order_qty: 1,
    images: [],
    description: "Refurbished Galaxy S22.",
    brand: "Samsung",
    seller_id: "seller-1",
    category: { name: "Smartphones", slug: "smartphones" },
  };
  function queryFor(table: string) {
    const filters: Array<[string, unknown]> = [];
    const q: any = {
      eq: (col: string, val: unknown) => {
        filters.push([col, val]);
        return q;
      },
      in: () => q,
      maybeSingle: () => {
        if (table === "products") {
          const slugEq = filters.find(([c]) => c === "slug");
          const idEq = filters.find(([c]) => c === "id");
          if (slugEq && slugEq[1] === PRODUCT.slug) return Promise.resolve({ data: PRODUCT, error: null });
          if (idEq && idEq[1] === PRODUCT.id) return Promise.resolve({ data: PRODUCT, error: null });
          return Promise.resolve({ data: null, error: null });
        }
        return Promise.resolve({ data: null, error: null });
      },
      then: (resolve: any) =>
        resolve({ data: table === "product_compatibility" ? [] : null, error: null }),
    };
    return q;
  }
  return { PRODUCT, queryFor };
});

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ session: null, user: null, roles: [], signOut: vi.fn() }),
  hasRole: () => false,
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => ({ select: () => queryFor(table) }),
    rpc: () => Promise.resolve({ data: null, error: null }),
  },
}));
vi.mock("@/components/Seo", () => ({ Seo: () => null }));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function LocationProbe() {
  return <div data-testid="location">{useLocation().pathname}</div>;
}

function renderDetail(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <LanguageProvider>
        <Routes>
          <Route path="/shop/product/:slug" element={<ProductDetail />} />
        </Routes>
        <LocationProbe />
      </LanguageProvider>
    </MemoryRouter>,
  );
}

describe("product canonical URL", () => {
  it("redirects the id URL to the slug URL", async () => {
    renderDetail(`/shop/product/${PRODUCT.id}`);
    expect(await screen.findByText(PRODUCT.title)).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByTestId("location")).toHaveTextContent(
        `/shop/product/${PRODUCT.slug}`,
      ),
    );
  });

  it("keeps the slug URL as-is", async () => {
    renderDetail(`/shop/product/${PRODUCT.slug}`);
    expect(await screen.findByText(PRODUCT.title)).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent(
      `/shop/product/${PRODUCT.slug}`,
    );
  });
});
