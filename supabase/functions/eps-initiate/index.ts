import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { epsConfig, epsInitialize, safeOrigin } from "../_shared/eps.ts";

const Body = z.object({ order_id: z.string().uuid(), origin: z.string().max(200).optional() });

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const eps = epsConfig();
  if (eps.missing.length) return json({ error: "Online payment is not configured yet" }, 503);

  const url = Deno.env.get("SUPABASE_URL")!;
  const authHeader = req.headers.get("Authorization") ?? "";
  const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData.user) return json({ error: "Sign in required" }, 401);
  const user = userData.user;

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  const { order_id } = parsed.data;
  const origin = safeOrigin(parsed.data.origin ?? req.headers.get("origin"));

  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: order, error: oErr } = await admin
    .from("marketplace_orders")
    .select("id, order_number, buyer_id, total_bdt, payment_method, payment_status, payment_channel, buyer_phone, shipping_address")
    .eq("id", order_id)
    .maybeSingle();
  if (oErr || !order) return json({ error: "Order not found" }, 404);
  if (order.buyer_id !== user.id) return json({ error: "Not your order" }, 403);
  if (order.payment_method !== "online" || order.payment_channel !== "eps") return json({ error: "Order is not an online order" }, 409);
  if (order.payment_status !== "pending") return json({ error: "Order is not awaiting payment" }, 409);

  const { data: items } = await admin
    .from("marketplace_order_items")
    .select("title_snapshot, qty")
    .eq("order_id", order_id);

  // Amount comes from the server-computed order total, never from the client.
  const amount = Number(order.total_bdt);
  const mtx = `TBD${Date.now()}${crypto.getRandomValues(new Uint32Array(1))[0] % 1000}`.slice(0, 30);
  const { error: insErr } = await admin.from("eps_payments").insert({
    order_id, buyer_id: user.id, merchant_txn_id: mtx, amount_bdt: amount,
    gateway_payload: { return_origin: origin },
  });
  if (insErr) return json({ error: "Could not start payment" }, 500);

  const cb = `${url}/functions/v1/eps-callback?mtx=${encodeURIComponent(mtx)}`;
  const addr = (order.shipping_address ?? {}) as Record<string, string>;
  try {
    const { redirectUrl, epsTxnId } = await epsInitialize(eps, {
      customerOrderId: order.order_number ?? order.id,
      merchantTransactionId: mtx,
      totalAmount: amount,
      successUrl: `${cb}&r=success`,
      failUrl: `${cb}&r=fail`,
      cancelUrl: `${cb}&r=cancel`,
      customerName: addr.full_name || "Customer",
      customerPhone: order.buyer_phone,
      customerEmail: user.email ?? "customer@telecom.bd",
      customerAddress: addr.address || "Bangladesh",
      customerCity: addr.district || "Dhaka",
      productName: (items ?? []).map((i) => i.title_snapshot).join(", ") || "Telecom.bd order",
      noOfItem: (items ?? []).reduce((s, i) => s + Number(i.qty), 0) || 1,
    });
    if (epsTxnId) await admin.from("eps_payments").update({ gateway_status: "redirected" }).eq("merchant_txn_id", mtx);
    return json({ redirect_url: redirectUrl });
  } catch (e) {
    console.error("eps-initiate", (e as Error).message);
    await admin.from("eps_payments").update({ status: "failed", gateway_status: "init_error" }).eq("merchant_txn_id", mtx);
    return json({ error: "Payment gateway unavailable, try again" }, 502);
  }
});
