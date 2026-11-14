import { describe, expect, it } from "vitest";
import { getPostAuthDestination, getSignupConfirmationPath } from "@/lib/authFlow";

describe("signup completion routing", () => {
  it("sends sellers to supplier onboarding after email confirmation", () => {
    expect(getPostAuthDestination(null, true)).toBe("/supplier/onboarding");
  });

  it("keeps sellers on the onboarding path even when another destination was requested", () => {
    expect(getPostAuthDestination("/shop", true)).toBe("/supplier/onboarding");
  });

  it("sends buyers to the shop after email confirmation", () => {
    expect(getPostAuthDestination(null, false)).toBe("/shop");
  });

  it("preserves a buyer's original protected destination", () => {
    expect(getPostAuthDestination("/checkout", false)).toBe("/checkout");
  });

  it("round-trips seller intent through the confirmation link", () => {
    expect(getSignupConfirmationPath(true)).toBe("/auth?mode=signup&role=supplier");
  });

  it("marks buyer confirmation links as signup completions", () => {
    expect(getSignupConfirmationPath(false)).toBe("/auth?mode=signup");
  });
});
