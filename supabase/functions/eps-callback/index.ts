// EPS redirects the buyer's browser here after payment (success, fail or cancel).
// We never trust the redirect itself: the result is re-checked with EPS server-to-server,
// then settled in the database (amount check + idempotency) and the buyer is sent back.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { epsConfig, epsVerify, safeOrigin } from "../_shared/eps.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const u = new URL(req.url);
  const mtx = (u.searchParams.get("mtx") ?? "").slice(0, 40);
  const outcome = u.searchParams.get("r") ?? "";

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: pay } = await admin.from("eps_payments").select("order_id, gateway_payload").eq("merchant_txn_id", mtx).maybeSingle();
  const origin = safeOrigin((pay?.gateway_payload as Record<string, unknown> | null)?.return_origin);
  const back = (status: string) =>
    new Response(null, {
      status: 302,
      headers: { ...corsHeaders, Location: `${origin}/payment/result?order=${pay?.order_id ?? ""}&status=${status}` },
    });

  if (!pay) return back("unknown");

  const eps = epsConfig();
  if (eps.missing.length) return back("pending");

  try {
    const v = await epsVerify(eps, mtx);
    const { data, error } = await admin.rpc("eps_settle_payment", {
      _merchant_txn: mtx,
      _eps_txn: v.epsTxnId ?? "",
      _gateway_amount: v.amount,
      _success: v.success,
      _gateway_status: v.status || outcome,
      _financial_entity: v.financialEntity,
      _payload: v.raw,
    });
    if (error) throw error;
    const status = (data as { status?: string })?.status ?? "pending";
    if (status === "failed" && outcome === "cancel") return back("cancelled");
    return back(status);
  } catch (e) {
    console.error("eps-callback", (e as Error).message);
    return back("pending");
  }
});
