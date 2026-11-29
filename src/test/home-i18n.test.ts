import { describe, it, expect } from "vitest";
import { dictionaries } from "@/lib/i18n";

describe("homepage language", () => {
  it("provides Bangla for every homepage phrase", () => {
    for (const key of Object.keys(dictionaries.en).filter((key) => key.startsWith("home."))) {
      expect(dictionaries.bn[key as keyof typeof dictionaries.en], key).toBeTruthy();
    }
  });
});
