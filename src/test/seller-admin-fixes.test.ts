import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getPostAuthDestination } from "@/lib/authFlow";
import { buildNav } from "@/lib/nav";

const read = (path: string) => readFileSync(path, "utf8");

describe("seller/admin defect fixes", () => {
  it("post-auth destination waits on roles: admin and supplier land on their dashboards", () => {
    expect(getPostAuthDestination(null, false, ["admin"])).toBe("/admin");
    expect(getPostAuthDestination(null, false, ["supplier"])).toBe("/supplier");
    expect(getPostAuthDestination(null, false, ["buyer"])).toBe("/shop");
    expect(getPostAuthDestination("/cart", false, ["admin"])).toBe("/cart");
    expect(getPostAuthDestination(null, true, [])).toBe("/supplier/onboarding");
    const auth = read("src/pages/Auth.tsx");
    expect(auth).toContain("session && !rolesLoading");
    expect(read("src/pages/DashboardRouter.tsx")).toContain("rolesLoading");
  });

  it("supplier nav links the RFQ orders page", () => {
    const tos = buildNav(["supplier"]).map((e) => e.to);
    expect(tos).toContain("/supplier/orders");
    expect(tos).toContain("/seller/orders");
    expect(read("src/pages/supplier/SupplierHome.tsx")).toContain('"/supplier/orders"');
  });

  it("admin-removed listings cannot be republished from form, list, or import", () => {
    const form = read("src/pages/seller/SellerProductForm.tsx");
    expect(form).toContain("removedByAdmin");
    expect(form).toContain("status: removedByAdmin ? status");
    expect(form).not.toContain("Confirm & submit");
    const list = read("src/pages/seller/SellerProducts.tsx");
    expect(list).toContain("p.rejection_reason");
    const imp = read("src/pages/seller/SellerImport.tsx");
    expect(imp).toContain("import cannot republish it");
    expect(imp).not.toMatch(/pending approval/i);
  });

  it("partial saves surface errors instead of false success", () => {
    expect(read("src/pages/seller/SellerProductForm.tsx")).toContain("device compatibility could not be updated");
    expect(read("src/pages/seller/SellerImport.tsx")).toContain("compatibility could not be updated");
    expect(read("src/pages/supplier/SupplierOnboarding.tsx")).toContain("Shop not created — these uploads failed");
  });

  it("onboarding Enter advances the step, only the final step submits", () => {
    const onboarding = read("src/pages/supplier/SupplierOnboarding.tsx");
    expect(onboarding).toContain("if (step < 3) { e.preventDefault(); next(); }");
  });

  it("admin Activate grants the supplier role", () => {
    const suppliers = read("src/pages/admin/AdminSuppliers.tsx");
    expect(suppliers).toContain('admin_set_role');
    expect(suppliers).toContain('_role: "supplier", _grant: true');
  });

  it("admin listing edit preserves photos beyond the first", () => {
    const products = read("src/pages/admin/AdminProducts.tsx");
    expect(products).toContain("extraImages");
    expect(products).toContain("...form.extraImages");
  });

  it("admin shipped requires an entered courier, no hardcoded default", () => {
    const orders = read("src/pages/admin/AdminOrders.tsx");
    expect(orders).not.toContain('_courier: "Steadfast"');
    expect(orders).toContain("_courier: courier.trim()");
    expect(orders).toContain("Enter the courier used for this shipment");
  });

  it("addresses copy does not promise a checkout picker", () => {
    const addresses = read("src/pages/account/Addresses.tsx");
    expect(addresses).not.toContain("Pick one at checkout");
    expect(addresses).toContain("checkout still asks for the delivery address");
  });

  it("accepting a quote asks for confirmation first", () => {
    const detail = read("src/pages/buyer/RequestDetail.tsx");
    expect(detail).toContain("setConfirmQuote(q)");
    expect(detail).toContain("Accept this quote?");
    expect(detail).not.toContain("onClick={() => accept(q.id)}");
  });
});
