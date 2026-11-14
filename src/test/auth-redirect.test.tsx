import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import Auth from "@/pages/Auth";

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ session: { user: { id: "confirmed-user" } } }),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { signInWithPassword: vi.fn(), signUp: vi.fn(), resetPasswordForEmail: vi.fn() } },
}));
vi.mock("@/integrations/lovable", () => ({
  lovable: { auth: { signInWithOAuth: vi.fn() } },
}));
vi.mock("@/components/Seo", () => ({ Seo: () => null }));

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function renderConfirmedAuth(entry: string) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <LanguageProvider>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route path="/shop" element={<div>Buyer shop destination</div>} />
          <Route path="/supplier/onboarding" element={<div>Seller onboarding destination</div>} />
        </Routes>
      </LanguageProvider>
    </MemoryRouter>,
  );
}

describe("confirmed signup redirects", () => {
  it("opens the shop for a confirmed buyer", async () => {
    renderConfirmedAuth("/auth?mode=signup");
    expect(await screen.findByText("Buyer shop destination")).toBeInTheDocument();
  });

  it("opens supplier onboarding for a confirmed seller", async () => {
    renderConfirmedAuth("/auth?mode=signup&role=supplier");
    expect(await screen.findByText("Seller onboarding destination")).toBeInTheDocument();
  });
});
