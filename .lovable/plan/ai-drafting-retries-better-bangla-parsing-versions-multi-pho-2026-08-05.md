# AI drafting: retries, better Bangla parsing, versions, multi-photo review, confidence

Five upgrades to the existing `ai-draft` flow (edge function + `AiDraftPanel` + the seller/buyer forms). No database schema changes.

## 1. Retry on rate limit, with a real countdown

429 (AI busy) and 5xx (transient upstream) are retryable. **402 is not** — credits exhausted means the workspace is out of credits, and re-sending returns the same error. So:

- 429/5xx: retry automatically up to 3 times with backoff, honoring the gateway's `Retry-After` header when present. The panel shows a live countdown ("AI busy — retrying in 12s… attempt 2 of 3") and a Cancel button.
- 402: no retry. A distinct card telling you credits are exhausted and where to top up, with a manual Retry button once you have.
- The confirm/publish button stays enabled the whole time — a failed draft never blocks manual entry.

## 2. Better Bangla / Banglish parsing

The catalog currently holds only **30 device models** (7 Apple, 6 Samsung, 6 Xiaomi, the rest thin), so a lot of real requests have nothing correct to match against. Two parts:

- **Prompt + matching**: give the model an explicit Banglish transliteration brief (`ekta`/`duita`/`3 ta` quantities, `vanga`/`nosto` = broken, `display`/`screen`/`LCD` as one part, `er`/`r` as possessive noise), plus common model aliases (`a12` → Galaxy A12, `note 10` ambiguity between Redmi Note 10 and Galaxy Note 10 → return null and flag it). Bangla numerals (১২ ৩) are normalized before matching.
- **Deterministic fallback**: after the model replies, the server re-checks the raw text against catalog labels with a fuzzy match (normalized, alias-aware). If the AI returned null but the text clearly names a catalog model, fill it; if the AI's id disagrees with a strong text match, keep null and flag ambiguity rather than guessing.
- When nothing matches, `device_model_text` is always filled so the manual fallback field is prefilled instead of empty.

Note: matching accuracy is capped by catalog coverage. Expanding `device_models` beyond 30 rows is the bigger lever — say the word and I'll seed the common BD models as a follow-up.

## 3. Draft version history

Every analyze run is kept **in page state only** (nothing written until you confirm):

- A "Versions" strip above the form: v1, v2, v3… with timestamp, the inputs used (photo count + text), and confidence.
- Clicking a version shows a **diff view** — field-by-field, old value struck through next to the new one, only changed fields listed.
- "Restore this version" re-applies it to the form; your own manual edits since the last apply are preserved as a separate "your edits" entry so restoring never silently eats typing.
- History clears on navigation away; it is a compare-before-publish aid, not stored data.

## 4. Multiple photos, combined review

Multi-photo upload already exists (up to 3). What's missing is the combined read-out:

- Raise the limit to 5, with per-photo thumbnails and a role hint (front / back / label / damage).
- The AI is instructed to reconcile across all images — the label photo supplies model and SKU text, the damage photo supplies condition — and returns a per-photo `read` line.
- The review card lists what each photo contributed and calls out contradictions between photos explicitly rather than silently picking one.
- Photos already carry through to the actual upload on confirm; that stays.

## 5. Per-field confidence and double-check highlighting

The function already returns one overall `confidence`. Extend it to per-field:

- Each field returns `high` / `medium` / `low`. The form shows the existing AI tag colored by confidence — low fields get an amber outline on the input plus a "check this" hint.
- A summary bar above the confirm button: "3 fields need checking: category, compatible models, price."
- The confirm dialog lists the low-confidence fields by name, so nothing low-confidence gets published without you having seen it named.
- Nothing is blocked — it is a warning surface, not a gate.

## Technical notes

- `supabase/functions/ai-draft/index.ts`: retry loop with backoff + `Retry-After` passthrough; 402 returned as terminal with a `retryable: false` flag; expanded system prompt (Banglish brief, aliases, Bangla numeral normalization, multi-image reconciliation); post-response fuzzy matcher against the catalog; response shape gains `field_confidence`, `per_image_reads`, and keeps every id validated against real catalog rows.
- `src/components/AiDraftPanel.tsx`: retry countdown state, 402 vs 429 error branches, 5-photo cap, per-photo read-out, version list + diff view, restore.
- `src/pages/seller/SellerProductForm.tsx` and `src/pages/buyer/NewRequest.tsx`: consume `field_confidence` for input styling, add the "needs checking" summary, and list low-confidence fields in the existing confirm dialogs.
- Nothing writes to the database until you press confirm — unchanged.

## Order of work

1. Edge function: retry/backoff + 402 terminal handling + per-field confidence
2. Banglish prompt brief + deterministic fuzzy fallback matcher
3. Panel: countdown UI, 5-photo cap, per-photo reads
4. Version history + diff/restore
5. Confidence styling and confirm-dialog checklist on both forms
