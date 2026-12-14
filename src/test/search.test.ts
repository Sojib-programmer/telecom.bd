import { describe, it, expect } from "vitest";
import { matchesSearch, matchesModel } from "@/lib/search";
import { cleanTitle, displayModelName, hasRealRating, isPublicShop } from "@/lib/display";

describe("search matching", () => {
  it("finds a display listing from the word screen", () => {
    expect(matchesSearch("iPhone 11 screen", "iPhone 11 LCD Display Assembly")).toBe(true);
    expect(matchesSearch("screen", "Samsung Galaxy A54 OLED Display")).toBe(true);
    expect(matchesSearch("display", "iPhone 13 Screen Assembly")).toBe(true);
  });

  it("matches partial words", () => {
    expect(matchesSearch("iphon 11", "iPhone 11 LCD Display Assembly")).toBe(true);
    expect(matchesSearch("galaxy a5", "Samsung Galaxy A54 Battery")).toBe(true);
    expect(matchesSearch("iphone11", "iPhone 11 LCD Display Assembly")).toBe(true);
  });

  it("requires every token to match", () => {
    expect(matchesSearch("iPhone 12 screen", "iPhone 11 LCD Display Assembly")).toBe(false);
    expect(matchesSearch("battery iPhone", "iPhone 11 LCD Display Assembly")).toBe(false);
  });

  it("matches synonyms for common part words", () => {
    expect(matchesSearch("battery", "iPhone 11 Cell Pack")).toBe(true);
    expect(matchesSearch("charger", "20W USB-C Adapter")).toBe(true);
    expect(matchesSearch("back cover", "iPhone XR Back Panel Housing")).toBe(true);
    expect(matchesSearch("camera lens", "Samsung A52 Rear Camera Module")).toBe(true);
  });

  it("matches an empty query and ignores case", () => {
    expect(matchesSearch("", "anything")).toBe(true);
    expect(matchesSearch("IPHONE", "iphone 11 screen")).toBe(true);
  });

  it("matches device models with brand de-duplication", () => {
    expect(matchesModel("oppo a78", "Oppo", "Oppo A78")).toBe(true);
    expect(matchesModel("iphone 11", "Apple", "AppleiPhone 11")).toBe(true);
    expect(matchesModel("vivo v27", "Vivo", "Vivo V27")).toBe(true);
  });
});

describe("display helpers", () => {
  it("strips For Sale: prefixes from listing titles", () => {
    expect(cleanTitle("For Sale: Original Apple iPhone 14 Pro Max Full Body Housing (Deep Purple)")).toBe(
      "Original Apple iPhone 14 Pro Max Full Body Housing (Deep Purple)",
    );
    expect(cleanTitle("for sale: iPhone 11 Screen")).toBe("iPhone 11 Screen");
    expect(cleanTitle("iPhone 11 Screen")).toBe("iPhone 11 Screen");
  });

  it("builds one correct device name", () => {
    expect(displayModelName("Oppo", "Oppo A78")).toBe("Oppo A78");
    expect(displayModelName("Vivo", "Vivo V27")).toBe("Vivo V27");
    expect(displayModelName("Apple", "AppleiPhone 11")).toBe("Apple iPhone 11");
    expect(displayModelName("Samsung", "Galaxy A54")).toBe("Samsung Galaxy A54");
    expect(displayModelName("Apple", "iPhone 11")).toBe("Apple iPhone 11");
  });

  it("treats ratings below 1.0 as fake", () => {
    expect(hasRealRating(0.9)).toBe(false);
    expect(hasRealRating(0)).toBe(false);
    expect(hasRealRating(null)).toBe(false);
    expect(hasRealRating(undefined)).toBe(false);
    expect(hasRealRating(1.0)).toBe(true);
    expect(hasRealRating(4.5)).toBe(true);
  });

  it("hides placeholder shops from public pages", () => {
    expect(isPublicShop({ business_name: "Ps", is_verified: false })).toBe(false);
    expect(isPublicShop({ business_name: "Ps", is_verified: true })).toBe(false);
    expect(isPublicShop({ business_name: "Dhaka Mobile Parts", is_verified: false })).toBe(true); // sample shop, labelled not verified
    expect(isPublicShop({ business_name: "Dhaka Mobile Parts", is_verified: true })).toBe(true);
  });
});
