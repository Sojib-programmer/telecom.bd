import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const MODEL = "google/gemini-3.6-flash";
const MAX_IMAGES = 3;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // per image, decoded-ish

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) return json({ error: "AI is not configured" }, 500);

    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return json({ error: "Not authenticated" }, 401);

    const anon = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userRes } = await anon.auth.getUser();
    if (!userRes?.user) return json({ error: "Not authenticated" }, 401);

    const body = await req.json().catch(() => null);
    const mode = body?.mode;
    if (mode !== "listing" && mode !== "request") return json({ error: "Invalid mode" }, 400);

    const text: string = typeof body?.text === "string" ? body.text.slice(0, 1000) : "";
    const rawImages: unknown = body?.images;
    const images: string[] = Array.isArray(rawImages)
      ? rawImages
          .filter((i): i is string => typeof i === "string" && i.startsWith("data:image/"))
          .slice(0, MAX_IMAGES)
      : [];
    if (images.some((i) => i.length > MAX_IMAGE_BYTES * 1.4)) {
      return json({ error: "Image too large — keep each photo under 4MB" }, 400);
    }
    if (!text.trim() && images.length === 0) {
      return json({ error: "Add a photo or a short description first" }, 400);
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const [cats, models, parts] = await Promise.all([
      admin.from("categories").select("id,name,slug,category_group").order("display_order"),
      admin.from("device_models").select("id,brand,model_name,release_year").order("brand"),
      mode === "request"
        ? admin.from("parts").select("id,name,category_id").eq("is_active", true)
        : Promise.resolve({ data: [] as any[] }),
    ]);

    const catalog = {
      categories: (cats.data ?? []).map((c: any) => ({ id: c.id, name: c.name, group: c.category_group })),
      device_models: (models.data ?? []).map((m: any) => ({
        id: m.id,
        label: `${m.brand} ${m.model_name}`,
      })),
      parts: (parts.data ?? []).map((p: any) => ({ id: p.id, name: p.name, category_id: p.category_id })),
    };

    const shape =
      mode === "listing"
        ? `{
  "title": string,
  "description": string,
  "brand": string | null,
  "category_id": string | null,
  "quality_tier": "oem" | "high_copy" | "copy" | null,
  "device_model_ids": string[],
  "universal": boolean,
  "suggested_price_bdt": number | null,
  "sku": string | null,
  "confidence": "high" | "medium" | "low",
  "raw_text": string,
  "notes_for_user": string
}`
        : `{
  "part_description": string,
  "device_model_id": string | null,
  "device_model_text": string,
  "category_id": string | null,
  "part_id": string | null,
  "preferred_quality": "oem" | "high_copy" | "copy" | null,
  "quantity": number,
  "confidence": "high" | "medium" | "low",
  "raw_text": string,
  "notes_for_user": string
}`;

    const roleBrief =
      mode === "listing"
        ? "You help a Bangladeshi mobile-parts seller draft a marketplace product listing from a photo and/or a short phrase."
        : "You help a Bangladeshi phone repair shop draft a part request from a photo and/or a short phrase. Input may be Bangla, Banglish (Bangla in Latin letters) or English.";

    const system = `${roleBrief}
Return ONLY a JSON object with exactly this shape:
${shape}

Rules:
- Every id you return MUST be copied verbatim from the provided catalog. Never invent an id.
- If you cannot confidently match a catalog entry, return null for that id instead of guessing.
- "raw_text" = a short plain-language statement of what you actually saw/read in the input.
- "notes_for_user" = one short sentence (max 140 chars) telling the user what to double-check. Empty string if nothing.
- Prices are Bangladeshi Taka (BDT), whole numbers only.
- Write title and description in English, concise and factual. No marketing fluff.
${mode === "listing" ? "- device_model_ids: list every model the part clearly fits. Set universal=true only when the item is not model-specific (tools, glue, cables)." : "- device_model_text: the human-readable model name even when device_model_id is null.\n- quantity defaults to 1 unless the input states a number."}

Catalog:
${JSON.stringify(catalog)}`;

    const content: any[] = [{ type: "text", text: text.trim() || "(no text provided — read the photo)" }];
    for (const img of images) content.push({ type: "image_url", image_url: { url: img } });

    const aiRes = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": LOVABLE_API_KEY,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: "system", content: system },
          { role: "user", content },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!aiRes.ok) {
      const detail = await aiRes.text();
      console.error(`AI gateway ${aiRes.status}: ${detail}`);
      if (aiRes.status === 429) return json({ error: "AI is busy right now — try again in a moment." }, 429);
      if (aiRes.status === 402) return json({ error: "AI credits exhausted. Add credits to keep using AI drafting." }, 402);
      return json({ error: "AI draft failed", details: detail }, 502);
    }

    const payload = await aiRes.json();
    const raw = payload?.choices?.[0]?.message?.content ?? "";
    let draft: any;
    try {
      draft = JSON.parse(raw);
    } catch {
      const m = String(raw).match(/\{[\s\S]*\}/);
      if (!m) return json({ error: "AI returned an unreadable draft. Try again." }, 502);
      draft = JSON.parse(m[0]);
    }

    // Server-side validation: strip any id the model invented.
    const catIds = new Set(catalog.categories.map((c) => c.id));
    const modelIds = new Set(catalog.device_models.map((m) => m.id));
    const partIds = new Set(catalog.parts.map((p) => p.id));
    const tiers = new Set(["oem", "high_copy", "copy"]);

    const clean = (v: unknown, max: number) =>
      typeof v === "string" ? v.trim().slice(0, max) : "";

    if (!catIds.has(draft.category_id)) draft.category_id = null;
    if (!tiers.has(draft.quality_tier)) draft.quality_tier = null;
    draft.confidence = ["high", "medium", "low"].includes(draft.confidence) ? draft.confidence : "low";
    draft.raw_text = clean(draft.raw_text, 300);
    draft.notes_for_user = clean(draft.notes_for_user, 200);

    if (mode === "listing") {
      draft.title = clean(draft.title, 140);
      draft.description = clean(draft.description, 4000);
      draft.brand = clean(draft.brand, 60) || null;
      draft.sku = clean(draft.sku, 60) || null;
      draft.device_model_ids = Array.isArray(draft.device_model_ids)
        ? draft.device_model_ids.filter((x: unknown) => typeof x === "string" && modelIds.has(x)).slice(0, 200)
        : [];
      draft.universal = draft.universal === true || draft.device_model_ids.length === 0;
      const price = Number(draft.suggested_price_bdt);
      draft.suggested_price_bdt = Number.isFinite(price) && price > 0 ? Math.round(price) : null;
    } else {
      draft.part_description = clean(draft.part_description, 500);
      draft.device_model_text = clean(draft.device_model_text, 120);
      if (!modelIds.has(draft.device_model_id)) draft.device_model_id = null;
      if (!partIds.has(draft.part_id)) draft.part_id = null;
      const qty = Number(draft.quantity);
      draft.quantity = Number.isFinite(qty) ? Math.min(10000, Math.max(1, Math.round(qty))) : 1;
    }

    return json({ draft });
  } catch (err) {
    console.error("ai-draft error", err);
    return json({ error: err instanceof Error ? err.message : "Unexpected error" }, 500);
  }
});
