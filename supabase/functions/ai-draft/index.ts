import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Expose-Headers": "retry-after",
};

const MODEL = "google/gemini-3.6-flash";
const MAX_IMAGES = 5;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // per image, decoded-ish

function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", ...extra },
  });
}

/* ---------------- Bangla / Banglish normalisation ---------------- */

const BN_DIGITS: Record<string, string> = {
  "০": "0", "১": "1", "২": "2", "৩": "3", "৪": "4",
  "৫": "5", "৬": "6", "৭": "7", "৮": "8", "৯": "9",
};

// Banglish + Bangla spellings -> canonical English token
const ALIASES: [RegExp, string][] = [
  [/\b(ayphone|ayfon|aifon|iphon|ifone|i\s*phone)\b/g, "iphone"],
  [/আইফোন/g, "iphone"],
  [/\b(samsang|samsun|sam\s*sung|স্যামসাং|সামসাং)\b/g, "samsung"],
  [/\b(gelaxy|galaxi|galaksi|গ্যালাক্সি)\b/g, "galaxy"],
  [/\b(sheomi|shaomi|xiomi|siaomi|শাওমি|শিয়াওমি)\b/g, "xiaomi"],
  [/\b(redmee|রেডমি)\b/g, "redmi"],
  [/\b(realmi|রিয়েলমি)\b/g, "realme"],
  [/\b(vivo|ভিভো)\b/g, "vivo"],
  [/\b(oppo|অপ্পো|অপো)\b/g, "oppo"],
  [/\b(infinix|ইনফিনিক্স)\b/g, "infinix"],
  [/\b(tecno|টেকনো)\b/g, "tecno"],
  [/\b(nokia|নোকিয়া)\b/g, "nokia"],
  [/\b(walton|ওয়ালটন)\b/g, "walton"],
  [/\b(displae|dispaly|disply|ডিসপ্লে|display)\b/g, "display"],
  [/\b(sceen|scrin|screne|স্ক্রিন)\b/g, "screen"],
  [/\b(betri|battary|batery|ব্যাটারি)\b/g, "battery"],
  [/\b(charzing|charjing|চার্জিং)\b/g, "charging"],
  [/\b(port|পোর্ট)\b/g, "port"],
  [/\b(camera|ক্যামেরা)\b/g, "camera"],
  [/\b(back\s*glass|backglass|ব্যাক\s*গ্লাস)\b/g, "back glass"],
  [/\b(touch|টাচ)\b/g, "touch"],
  [/\b(pro\s*max|promax)\b/g, "pro max"],
  [/\b(plas|plush)\b/g, "plus"],
  [/\bnot\s*(\d)/g, "note $1"],
];

// Banglish counting words
const QTY_WORDS: [RegExp, number][] = [
  [/\b(ekta|ek|একটা|একটি|১টা)\b/, 1],
  [/\b(duita|dui|duta|দুইটা|দুটি|২টা)\b/, 2],
  [/\b(tinta|tin|তিনটা|তিনটি|৩টা)\b/, 3],
  [/\b(charta|char|চারটা|৪টা)\b/, 4],
  [/\b(pachta|pach|পাঁচটা|৫টা)\b/, 5],
  [/\b(doshta|dosh|দশটা|১০টা)\b/, 10],
];

function normalize(input: string): string {
  let s = input.toLowerCase();
  s = s.replace(/[০-৯]/g, (d) => BN_DIGITS[d] ?? d);
  for (const [re, to] of ALIASES) s = s.replace(re, to);
  return s.replace(/[^a-z0-9\u0980-\u09FF+ ]+/g, " ").replace(/\s+/g, " ").trim();
}

function guessQuantity(normalized: string): number | null {
  const m = normalized.match(/(\d{1,4})\s*(ta|টা|pcs|piece|pieces|pc|unit|units)\b/);
  if (m) {
    const n = parseInt(m[1], 10);
    if (n >= 1 && n <= 10000) return n;
  }
  for (const [re, n] of QTY_WORDS) if (re.test(normalized)) return n;
  return null;
}

/** token-overlap score of a catalog label against normalized user text */
function scoreLabel(label: string, textTokens: Set<string>): number {
  const lt = normalize(label).split(" ").filter(Boolean);
  if (lt.length === 0) return 0;
  let hit = 0;
  for (const t of lt) if (textTokens.has(t)) hit += t.length > 2 ? 1 : 0.5;
  return hit / lt.length;
}

function bestMatch<T extends { id: string; label: string }>(
  items: T[],
  text: string,
): { item: T; score: number } | null {
  const tokens = new Set(normalize(text).split(" ").filter(Boolean));
  if (tokens.size === 0) return null;
  let best: { item: T; score: number } | null = null;
  for (const it of items) {
    const score = scoreLabel(it.label, tokens);
    if (!best || score > best.score) best = { item: it, score };
  }
  return best && best.score >= 0.6 ? best : null;
}

/* ---------------------------------------------------------------- */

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
      admin.from("parts").select("id,name,category_id").eq("is_active", true),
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
  "field_confidence": { "<field name>": "high" | "medium" | "low" },
  "photo_reads": string[],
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
  "field_confidence": { "<field name>": "high" | "medium" | "low" },
  "photo_reads": string[],
  "raw_text": string,
  "notes_for_user": string
}`;

    const roleBrief =
      mode === "listing"
        ? "You help a Bangladeshi mobile-parts seller draft a marketplace product listing from photos and/or a short phrase."
        : "You help a Bangladeshi phone repair shop draft a part request from photos and/or a short phrase.";

    const system = `${roleBrief}
Return ONLY a JSON object with exactly this shape:
${shape}

Rules:
- Every id you return MUST be copied verbatim from the provided catalog. Never invent an id.
- If you cannot confidently match a catalog entry, return null for that id instead of guessing.
- "field_confidence": one entry per field you filled, using the exact field names from the shape above.
- "photo_reads": one short sentence per supplied photo, in order — what that specific photo shows. Empty array if no photos.
- "raw_text" = a short plain-language statement of what you understood from the whole input.
- "notes_for_user" = one short sentence (max 140 chars) telling the user what to double-check. Empty string if nothing.
- Prices are Bangladeshi Taka (BDT), whole numbers only.
- Write title and description in English, concise and factual. No marketing fluff.

Language handling (input may be Bangla script, Banglish/Romanized Bangla, or English):
- Common Banglish spellings map to: ayfon/aifon/iphon -> iPhone; samsang/samsun -> Samsung; gelaxy/galaksi -> Galaxy; sheomi/xiomi -> Xiaomi; redmee -> Redmi; realmi -> Realme.
- Bangla words: ডিসপ্লে/display, ব্যাটারি/battery, চার্জিং পোর্ট/charging port, ক্যামেরা/camera, ব্যাক গ্লাস/back glass, ভাঙা/vanga = broken, লাগবে/lagbe = needed.
- Bangla digits ০-৯ are 0-9. "2 ta", "duita", "দুইটা" all mean quantity 2; "ekta" = 1; "tinta" = 3.
- "not 10" / "not10" usually means "Note 10", not the word "not".
${mode === "listing" ? "- device_model_ids: list every model the part clearly fits. Set universal=true only when the item is not model-specific (tools, glue, cables)." : "- device_model_text: the human-readable model name even when device_model_id is null.\n- quantity defaults to 1 unless the input states a number."}

Catalog:
${JSON.stringify(catalog)}`;

    const content: any[] = [{ type: "text", text: text.trim() || "(no text provided — read the photos)" }];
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
      if (aiRes.status === 429) {
        const retryAfter = aiRes.headers.get("retry-after") ?? "20";
        return json(
          { error: "AI is busy right now.", retryable: true, retry_after_seconds: Number(retryAfter) || 20 },
          429,
          { "retry-after": String(Number(retryAfter) || 20) },
        );
      }
      if (aiRes.status === 402) {
        return json(
          { error: "AI credits exhausted. Add credits to keep using AI drafting.", retryable: false },
          402,
        );
      }
      if (aiRes.status >= 500) {
        return json({ error: "AI service hiccup — retrying.", retryable: true, retry_after_seconds: 5 }, 502);
      }
      return json({ error: "AI draft failed", retryable: false, details: detail }, 502);
    }

    const payload = await aiRes.json();
    const raw = payload?.choices?.[0]?.message?.content ?? "";
    let draft: any;
    try {
      draft = JSON.parse(raw);
    } catch {
      const m = String(raw).match(/\{[\s\S]*\}/);
      if (!m) return json({ error: "AI returned an unreadable draft. Try again.", retryable: true, retry_after_seconds: 2 }, 502);
      draft = JSON.parse(m[0]);
    }

    // Server-side validation: strip any id the model invented.
    const catIds = new Set(catalog.categories.map((c) => c.id));
    const modelIds = new Set(catalog.device_models.map((m) => m.id));
    const partIds = new Set(catalog.parts.map((p) => p.id));
    const tiers = new Set(["oem", "high_copy", "copy"]);
    const levels = ["high", "medium", "low"];

    const clean = (v: unknown, max: number) =>
      typeof v === "string" ? v.trim().slice(0, max) : "";

    if (!catIds.has(draft.category_id)) draft.category_id = null;
    if (!tiers.has(draft.quality_tier)) draft.quality_tier = null;
    draft.confidence = levels.includes(draft.confidence) ? draft.confidence : "low";
    draft.raw_text = clean(draft.raw_text, 300);
    draft.notes_for_user = clean(draft.notes_for_user, 200);
    draft.photo_reads = Array.isArray(draft.photo_reads)
      ? draft.photo_reads.filter((x: unknown) => typeof x === "string").slice(0, MAX_IMAGES).map((x: string) => x.slice(0, 200))
      : [];

    const fc: Record<string, string> = {};
    if (draft.field_confidence && typeof draft.field_confidence === "object") {
      for (const [k, v] of Object.entries(draft.field_confidence)) {
        if (typeof v === "string" && levels.includes(v)) fc[k.slice(0, 40)] = v;
      }
    }
    draft.field_confidence = fc;

    const normText = normalize(text);
    const deterministic: string[] = [];

    if (mode === "listing") {
      draft.title = clean(draft.title, 140);
      draft.description = clean(draft.description, 4000);
      draft.brand = clean(draft.brand, 60) || null;
      draft.sku = clean(draft.sku, 60) || null;
      draft.device_model_ids = Array.isArray(draft.device_model_ids)
        ? draft.device_model_ids.filter((x: unknown) => typeof x === "string" && modelIds.has(x)).slice(0, 200)
        : [];
      if (draft.device_model_ids.length === 0 && text.trim()) {
        const hit = bestMatch(catalog.device_models, text);
        if (hit) {
          draft.device_model_ids = [hit.item.id];
          deterministic.push("device_model_ids");
          fc.device_model_ids = hit.score >= 0.9 ? "high" : "medium";
        }
      }
      draft.universal = draft.universal === true || draft.device_model_ids.length === 0;
      const price = Number(draft.suggested_price_bdt);
      draft.suggested_price_bdt = Number.isFinite(price) && price > 0 ? Math.round(price) : null;
    } else {
      draft.part_description = clean(draft.part_description, 500);
      draft.device_model_text = clean(draft.device_model_text, 120);
      if (!modelIds.has(draft.device_model_id)) draft.device_model_id = null;
      if (!partIds.has(draft.part_id)) draft.part_id = null;

      // Deterministic fallbacks from the raw text — the model can miss Banglish.
      if (!draft.device_model_id) {
        const hit = bestMatch(catalog.device_models, `${text} ${draft.device_model_text}`);
        if (hit) {
          draft.device_model_id = hit.item.id;
          draft.device_model_text = hit.item.label;
          deterministic.push("device_model_id");
          fc.device_model_id = hit.score >= 0.9 ? "high" : "medium";
        }
      }
      if (!draft.part_id) {
        const hit = bestMatch(
          catalog.parts.map((p) => ({ id: p.id, label: p.name, category_id: p.category_id })),
          `${text} ${draft.part_description}`,
        );
        if (hit) {
          draft.part_id = hit.item.id;
          if (!draft.category_id) draft.category_id = (hit.item as any).category_id ?? null;
          deterministic.push("part_id");
          fc.part_id = hit.score >= 0.9 ? "high" : "medium";
        }
      }

      const qty = Number(draft.quantity);
      const textQty = guessQuantity(normText);
      const finalQty = textQty ?? (Number.isFinite(qty) ? qty : 1);
      draft.quantity = Math.min(10000, Math.max(1, Math.round(finalQty)));
      if (textQty && textQty !== Math.round(qty)) {
        deterministic.push("quantity");
        fc.quantity = "high";
      }
    }

    draft.deterministic_fields = deterministic;
    draft.field_confidence = fc;

    return json({ draft });
  } catch (err) {
    console.error("ai-draft error", err);
    return json({ error: err instanceof Error ? err.message : "Unexpected error", retryable: false }, 500);
  }
});
