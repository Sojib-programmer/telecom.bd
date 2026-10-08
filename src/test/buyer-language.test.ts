import { describe, it, expect } from "vitest";
import { buyerError, buyerLabel, dictionaries } from "@/lib/i18n";

describe("buyer language", () => {
  it("provides Bangla for every buyer phrase", () => {
    for (const key of Object.keys(dictionaries.en).filter((key) => key.startsWith("buyer."))) {
      expect(dictionaries.bn[key as keyof typeof dictionaries.en], key).toBeTruthy();
    }
  });

  it("localizes known categories and tiers without changing product names", () => {
    expect(buyerLabel("Displays", "bn")).toBe("ডিসপ্লে");
    expect(buyerLabel("high_copy", "bn")).toBe("হাই কপি");
    expect(buyerLabel("Samsung Galaxy A55", "bn")).toBe("Samsung Galaxy A55");
    expect(buyerLabel("Displays", "en")).toBe("Displays");
  });

  it("localizes authentication errors and uses a safe Bangla fallback", () => {
    expect(buyerError("Invalid login credentials", "bn")).toBe("ইমেইল বা পাসওয়ার্ড সঠিক নয়");
    expect(buyerError("Internal server error", "bn")).toBe("সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    expect(buyerError("Internal server error", "en")).toBe("Internal server error");
  });
});