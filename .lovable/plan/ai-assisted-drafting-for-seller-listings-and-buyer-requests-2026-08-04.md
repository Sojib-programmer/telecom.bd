# AI-assisted drafting for seller listings and buyer requests

Goal: stop making people fill long forms. They drop a photo (or type a few words), AI reads it, fills the form as a **draft**, they edit or confirm, then it publishes/submits.

## Flow (same shape on both sides)

```text
photo / short text  ->  AI analyze  ->  prefilled draft form  ->  edit or confirm  ->  publish / submit
```

Nothing is written to the database until the user confirms. AI output is always a suggestion on an editable form, never a silent write.

## 1. Seller: "Scan to list"

On `/seller/products/new`, a new top panel above the existing form:

- Upload one or more product photos (reuse the existing `product-images` upload) and/or type a rough name like "iPhone 12 OLED screen high copy".
- AI returns a structured draft: title, description, brand, category (matched to a real category id), quality tier (OEM / high copy / copy), compatible device models (matched to real `device_models` rows via the compatibility picker), suggested price range in BDT, and a suggested SKU.
- Each AI-filled field is visually marked as "AI suggested" with a confidence hint; anything AI could not match confidently is left blank and flagged instead of guessed.
- The seller edits whatever is wrong, then hits the normal Publish / Save draft. Existing moderation rules are untouched — unverified sellers still go to `pending_review`.

## 2. Buyer: "Show us the part"

On `/request/new`, the same panel above the existing structured picker:

- Upload a photo of the broken part / device, or type "samsung a12 er display vanga" (Bangla or English).
- AI returns: device brand + model (matched to `device_models`, manual text fallback if no match), part category and part, quality tier, quantity, and a cleaned-up part description.
- Buyer reviews the prefilled form, edits, confirms — then the existing submit path runs, including the photo upload to `request-photos` and the `match-suppliers` call.

## 3. Confirm step

A compact review card before the final action on both sides:

- Summary of what will be published/submitted, in plain language.
- Two buttons: **Edit** (scrolls back into the form, nothing is written) and **Confirm & publish** / **Confirm & send request**.
- Bangla + English labels on the buyer side, since that is where non-technical users land.

## Technical notes

- One new edge function `ai-draft` with two modes (`listing`, `request`). It receives the image (as a signed URL or base64) plus optional free text, and the current catalog context — category list, part list, and the device-model list — so the model matches against real IDs rather than inventing names.
- Uses Lovable AI with a vision-capable model and structured output; the schema stays flat (ids + strings + numbers) with the matching rules written in the prompt, not as schema constraints. Unmatched values come back as `null` plus a `raw_text` field so the UI can show what the model saw.
- Server-side: auth required, image size and count limits, and validation that every returned id actually exists in the catalog before it reaches the client. Gateway 429 / 402 surfaced as explicit UI errors, not a silent empty draft.
- No schema changes needed. Optional small addition: an `ai_drafted` boolean on `products` and `requests` so we can later measure how well the assist performs — include it only if you want the telemetry.
- The existing forms stay fully usable without AI; the panel is skippable.

## Order of work

1. `ai-draft` edge function (both modes) + catalog context loader
2. Shared `AiDraftPanel` component (upload, analyze, status, error states)
3. Wire into seller product form, map results into existing state incl. compatibility picker
4. Wire into buyer request form, incl. Bangla input handling and manual-model fallback
5. Confirm-and-publish review card on both sides
