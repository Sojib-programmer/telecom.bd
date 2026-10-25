import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { epsHash, safeOrigin } from "../_shared/eps.ts";

Deno.test("EPS hash is base64 HMAC-SHA512 (RFC 4231 case 2)", async () => {
  // key "Jefe", data "what do ya want for nothing?"
  const h = await epsHash("what do ya want for nothing?", "Jefe");
  assertEquals(
    h,
    "Fkt6e/z4GeLjlfvnO1bgo4e9ZCIugx/WECcM1+olBVSXWL917YF5vKQSIhOGHHPkh2sGvEr5mrkzg1ehwJdTNw==",
  );
});

Deno.test("return origin is restricted to our own sites", () => {
  assertEquals(safeOrigin("https://telecom.bd"), "https://telecom.bd");
  assertEquals(safeOrigin("https://evil.example"), "https://telecom.bd");
  assertEquals(safeOrigin("https://telecom.bd.evil.com"), "https://telecom.bd");
});
