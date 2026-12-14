import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import Checkout from "@/pages/shop/Checkout";
import { supabase } from "@/integrations/supabase/client";
import { FEATURES, SITE, WALLETS } from "@/config/site";

const errorToast = vi.hoisted(() => vi.fn());
vi.mock("sonner", () => ({ toast: { error: errorToast, success: vi.fn() } }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ session: { user: { id: "test-buyer" } } }) }));
vi.mock("@/hooks/useCart", () => ({ useCart: () => ({ lines: [{ id: "line", qty: 1, unit_price_snapshot: 1000, product: { title: "Samsung display", seller_id: "verified-seller" } }], subtotal: 1000, refresh: vi.fn() }) }));
vi.mock("@/hooks/useVerifiedSellers", async (importOriginal) => ({ ...(await importOriginal<any>()), useVerifiedSellerIds: () => new Set(["verified-seller"]) }));
vi.mock("@/hooks/useShipping", () => ({ useShipping: () => ({ feeFor: () => 80 }) }));
vi.mock("@/components/PublicLayout", () => ({ PublicLayout: ({ children }: { children: React.ReactNode }) => <>{children}</> }));
vi.mock("@/components/Seo", () => ({ Seo: () => null }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: vi.fn() } }));

afterEach(() => { cleanup(); localStorage.clear(); vi.clearAllMocks(); });

describe("Bangla checkout presentation", () => {
  it("validates the Bangla shipping form before creating an order", async () => {
    localStorage.setItem("tbd-lang", "bn");
    render(<MemoryRouter><LanguageProvider><Checkout /></LanguageProvider></MemoryRouter>);
    expect(screen.getByLabelText("পুরো নাম")).toBeInTheDocument();
    expect(screen.getByText("৳৮০")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "অর্ডার করুন" }));
    await waitFor(() => expect(errorToast).toHaveBeenCalledWith("আপনার পুরো নাম দিন (২–১০০ অক্ষর)"));
    expect(supabase.rpc).not.toHaveBeenCalled();
  });
});

describe("COD-only checkout policy", () => {
  it.each(["en", "bn"])("submits only COD with no payment channel or reference in %s", async (lang) => {
    localStorage.setItem("tbd-lang", lang);
    vi.mocked(supabase.rpc).mockResolvedValue({ data: "cod-order", error: null } as any);
    render(<MemoryRouter><LanguageProvider><Checkout /></LanguageProvider></MemoryRouter>);
    const fields = lang === "bn"
      ? ["পুরো নাম", "ফোন নম্বর", "ঠিকানা"]
      : ["Full name", "Phone", "Address"];
    fields.forEach((label, i) => fireEvent.change(screen.getByLabelText(label), {
      target: { value: ["COD Test Buyer", "01711223344", "COD test delivery address"][i] },
    }));
    // District is a 64-district dropdown now.
    fireEvent.change(screen.getByLabelText(lang === "bn" ? "জেলা" : "District"), { target: { value: "Rajshahi" } });
    fireEvent.click(screen.getByRole("button", { name: lang === "bn" ? "অর্ডার করুন" : "Place order" }));
    await waitFor(() => expect(supabase.rpc).toHaveBeenCalledExactlyOnceWith("checkout_cart", {
      _payment_method: "cod",
      _buyer_phone: "01711223344",
      _shipping_address: { full_name: "COD Test Buyer", district: "Rajshahi", address: "COD test delivery address" },
      _notes: null,
      _payment_channel: null,
      _payment_reference: null,
    }));
  });

  it("keeps online payments disabled", () => {
    expect(FEATURES.onlinePayments).toBe(false);
  });

  it("preserves the owner's support placeholder", () => {
    expect(SITE.supportWhatsApp).toBe("8801700000000");
  });

  it("preserves all owner-managed wallet placeholders", () => {
    expect(WALLETS.map(({ value, number }) => ({ value, number }))).toEqual([
      { value: "bkash", number: "01700-000000" },
      { value: "nagad", number: "01700-000000" },
      { value: "rocket", number: "017000000001" },
    ]);
  });
});