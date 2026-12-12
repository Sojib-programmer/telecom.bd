import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
const seller = readFileSync("src/pages/seller/SellerProductForm.tsx", "utf8");
const admin = readFileSync("src/pages/admin/AdminProducts.tsx", "utf8");
describe("photos phase 1", () => {
  it("seller publish requires a photo, draft does not", () => {
    expect(seller).toContain("!asDraft && !removedByAdmin && images.length === 0");
    expect(seller).toContain("অন্তত একটি আসল পণ্যের ছবি");
  });
  it("admin live listing requires a photo and no-photo queue exists", () => {
    expect(admin).toContain('form.status === "active" && !form.image.trim()');
    expect(admin).toContain('"no_photo"');
    expect(admin).toContain("No photo");
  });
});
