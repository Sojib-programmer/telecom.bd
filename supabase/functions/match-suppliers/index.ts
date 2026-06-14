// Match suppliers to a request and insert into request_matches.
// Invoked from the client immediately after a request is inserted.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Unauthorized" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify caller
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace("Bearer ", "");
    const { data: claims, error: claimsErr } = await userClient.auth.getClaims(token);
    if (claimsErr || !claims?.claims) return json({ error: "Unauthorized" }, 401);
    const userId = claims.claims.sub;

    const body = await req.json().catch(() => ({}));
    const requestId = body?.request_id as string | undefined;
    if (!requestId) return json({ error: "request_id required" }, 400);

    // Service-role client for cross-table reads + insert into request_matches
    const admin = createClient(supabaseUrl, serviceKey);

    const { data: request, error: rErr } = await admin
      .from("requests")
      .select("id, buyer_id, category_id, district, urgency")
      .eq("id", requestId)
      .maybeSingle();

    if (rErr || !request) return json({ error: "Request not found" }, 404);
    if (request.buyer_id !== userId) return json({ error: "Forbidden" }, 403);

    // Resolve category slug to filter against suppliers.categories_supplied (text[])
    let categorySlug: string | null = null;
    if (request.category_id) {
      const { data: cat } = await admin
        .from("categories").select("slug").eq("id", request.category_id).maybeSingle();
      categorySlug = cat?.slug ?? null;
    }

    // Pull eligible suppliers
    let q = admin
      .from("suppliers")
      .select("id, district, reliability_score, avg_response_time_minutes, categories_supplied")
      .eq("approval_status", "approved")
      .eq("availability_active", true);

    if (categorySlug) {
      q = q.contains("categories_supplied", [categorySlug]);
    }

    const { data: suppliers, error: sErr } = await q;
    if (sErr) return json({ error: sErr.message }, 500);

    if (!suppliers || suppliers.length === 0) {
      return json({ matched: 0 });
    }

    // Score
    const maxResp = Math.max(...suppliers.map((s) => s.avg_response_time_minutes ?? 60), 60);
    const ranked = suppliers
      .map((s) => {
        const rel = Number(s.reliability_score ?? 0) / 5; // 0..1 assuming 5-pt scale
        const respNorm = 1 - (Number(s.avg_response_time_minutes ?? 60) / maxResp);
        const districtMatch = request.district && s.district === request.district ? 1 : 0;
        const score = 0.4 * rel + 0.3 * respNorm + 0.2 * districtMatch + 0.1 * 0.5;
        return { supplier_id: s.id, match_score: Number(score.toFixed(3)) };
      })
      .sort((a, b) => b.match_score - a.match_score)
      .slice(0, 8);

    const now = new Date().toISOString();
    const rows = ranked.map((r) => ({
      request_id: requestId,
      supplier_id: r.supplier_id,
      match_score: r.match_score,
      notified_at: now,
    }));

    const { error: insErr } = await admin
      .from("request_matches")
      .upsert(rows, { onConflict: "request_id,supplier_id" });

    if (insErr) return json({ error: insErr.message }, 500);

    // TODO (Milestone B): chain-call notify-suppliers

    return json({ matched: rows.length });
  } catch (e) {
    console.error("match-suppliers error", e);
    return json({ error: String(e) }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
