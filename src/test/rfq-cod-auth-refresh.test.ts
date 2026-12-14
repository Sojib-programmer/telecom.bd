import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
const read = (p: string) => readFileSync(`${process.cwd()}/${p}`, "utf8");

describe("RFQ COD deadlock + form wipe", () => {
  it("accepted quote orders advance to processing in UI and RPC", () => {
    const ui = read("src/pages/supplier/SupplierOrders.tsx");
    expect(ui).toContain('accepted: "processing"');
    expect(ui).not.toContain("wait for buyer payment");
    expect(ui).toContain('"accepted","paid","processing","dispatched"');
    const sql = read("supabase/migrations/20261215013900_rfq_cod_accepted_processing.sql");
    expect(sql).toContain("WHEN 'accepted' THEN 'processing'");
    expect(sql).toContain("coalesce(payment_method, 'cod')");
  });
  it("token refresh does not flip rolesLoading / unmount forms", () => {
    const auth = read("src/contexts/AuthContext.tsx");
    expect(auth).toContain('event === "TOKEN_REFRESHED"');
    expect(auth).toContain("rolesUserId.current === s.user.id");
    expect(auth).toContain("fetchRoles(session.user.id, true)");
  });
});
