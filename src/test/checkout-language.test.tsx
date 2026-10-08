import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import Checkout from "@/pages/shop/Checkout";

const errorToast = vi.hoisted(() => vi.fn());
vi.mock("sonner", () => ({ toast: { error: errorToast, success: vi.fn() } }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ session: { user: { id: "test-buyer" } } }) }));
vi.mock("@/hooks/useCart", () => ({ useCart: () => ({ lines: [{ id: "line", qty: 1, unit_price_snapshot: 1000, product: { title: "Samsung display" } }], subtotal: 1000, refresh: vi.fn() }) }));
vi.mock("@/hooks/useShipping", () => ({ useShipping: () => ({ feeFor: () => 80 }) }));
vi.mock("@/components/PublicLayout", () => ({ PublicLayout: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("@/components/Seo", () => ({ Seo: () => null }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: vi.fn() } }));

afterEach(() => { cleanup(); localStorage.clear(); vi.clearAllMocks(); });

describe("Bangla checkout presentation", () => {
  it("shows Bangla shipping, prices, wallet instructions and validation", async () => {
    localStorage.setItem("tbd-lang", "bn");
    render(<MemoryRouter><LanguageProvider><Checkout /></LanguageProvider></MemoryRouter>);
    expect(screen.getByLabelText("পুরো নাম")).toBeInTheDocument();
    expect(screen.getByText("৳৮০")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "অর্ডার করুন" }));
    await waitFor(() => expect(errorToast).toHaveBeenCalledWith("আপনার পুরো নাম দিন (২–১০০ অক্ষর)"));
    fireEvent.click(screen.getByRole("button", { name: /বিকাশ \/ নগদ \/ রকেট/ }));
    expect(screen.getByLabelText("ট্রানজ্যাকশন আইডি")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "নগদ", exact: true })).toBeInTheDocument();
    expect(screen.getByText(/Send Money করুন/)).toBeInTheDocument();
    expect(screen.getByText("Samsung display × ১")).toBeInTheDocument();
  });
});