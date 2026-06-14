
# Finish v1: A → B → C in execution order

Database is empty (0 categories, 0 parts, 0 suppliers). The app technically runs but a buyer hitting "Submit request" has no category dropdown, no supplier to match, and no quote will ever come back. Fix the loop first, then the notification layer, then the launch polish.

## Milestone A — Make it work end-to-end

### A1. Storage buckets
- Create `request-photos` (private) and `supplier-docs` (private) via storage tool.
- RLS on `storage.objects`:
  - `request-photos`: insert/select by buyer who owns the request; select by suppliers matched to the request via `request_matches`; select by admin.
  - `supplier-docs`: insert/select by owning supplier user; select by admin only.
- Wire `NewRequest.tsx` photo upload (currently `photo_url` field exists in schema, no UI), and `SupplierOnboarding.tsx` NID + trade-license uploads (replace any stub).

### A2. Catalog seed (insert tool — data, not schema)
- 6 categories: Screens, Batteries, Charging IC, Back Panels, Cameras, Motherboard Components.
- ~25 device models across iPhone (XR, 11, 11 Pro, 12, 13, 14, 15), Samsung (A12, A52, A54, M32, S22), Xiaomi/Redmi (Note 10/11/12/13, Redmi 12C), Realme/Vivo/Oppo top 3 BD sellers, Infinix Hot 30.
- ~40 parts spanning the 6 categories with quality tiers (OEM / high_copy / copy) and BDT price ranges drawn from Patuatuli reference data already in the blog content.
- `part_compatibility` rows linking each part to applicable models.
- `commission_rules`: default 10% per category × `normal`; +5pp for `urgent`; +10pp for `emergency`.

### A3. `match-suppliers` edge function
- Trigger: invoked from client immediately after `requests` insert (no DB trigger — keeps logic in TS, easier to iterate). Eventually move to a pg trigger calling `net.http_post` if needed.
- Algorithm (rank, take top 8):
  1. Hard filter: `approval_status='approved'`, `availability_active=true`, request's category in `categories_supplied`.
  2. Score = `0.4*reliability_score + 0.3*(1 - normalize(avg_response_time_minutes)) + 0.2*district_match + 0.1*recency_of_last_quote`.
  3. Insert rows into `request_matches` with `match_score`, set `notified_at=now()` (notification arrives in milestone B).
- Returns `{ matched: N }` to the client; toast updates from "Submitted" → "Notified N suppliers".

### A4. Rating UI
- After order status flips to `delivered`, buyer's `OrderDetail.tsx` shows a 5-star + comment form (only if no rating yet for that order_id).
- On submit: insert into `ratings`; trigger already validates 1–5.
- Update supplier aggregates inline: `update suppliers set reliability_score = (existing weighted avg)` — or defer to milestone C's nightly recompute. Inline keeps the loop self-contained.
- Show supplier's running avg rating on quote cards in buyer quote inbox.

**Exit criteria for A:** sign up as buyer → submit request → second account (supplier, admin-approved) sees it in feed → submits quote → buyer accepts → marks paid → supplier dispatches → delivered → buyer rates → score visible on next quote.

---

## Milestone B — Make suppliers respond fast

### B1. Telegram connector + bot wiring
- Use the `Telegram` standard connector (gateway-backed). Confirm connection, then deploy edge functions.
- `telegram-webhook` edge function: receives all bot updates, verifies `X-Telegram-Bot-Api-Secret-Token`, inserts into existing `telegram_messages` table.
- Suppliers link their Telegram by DMing the bot `/link <code>`; bot stores `telegram_chat_id` on the `suppliers` row. UI in `SupplierProfile.tsx` shows the code + bot deep link.

### B2. `notify-suppliers` edge function
- Called by `match-suppliers` (chained) for every row in `request_matches`.
- For each matched supplier with `telegram_chat_id`: send formatted message with request summary + a deep link to `/supplier/requests/:id` + inline quote command hint.
- Also sends WhatsApp deep link as plain text fallback (no Business API yet).
- Records send result on the `request_matches` row (extend with `notify_status` column in migration).

### B3. `telegram-webhook-parse` (folded into B1's webhook)
- Parse `/quote ORDER123 1500 2h oem` syntax: validates supplier owns Telegram chat → resolves request by short code → inserts into `quotes` with supplier price (margin auto-computed from `commission_rules`).
- Bot replies with success/failure and a link to the request page.
- Short request code: add `short_code` column (8-char base32) to `requests` for human-typeable IDs.

### B4. WhatsApp deep links (no Business API)
- "Send via WhatsApp" button on buyer request page → `wa.me/<biz_number>?text=<encoded summary>`.
- Supplier profile shows "WhatsApp me" button → opens chat to buyer's `whatsapp_number` (collected at signup or in profile).
- Business number stored as env var `VITE_WHATSAPP_BUSINESS_NUMBER`.

**Exit criteria for B:** new request triggers Telegram DMs to top-8 matched suppliers within 5s; a supplier replies `/quote ABC12345 1500 2h oem` in Telegram and the quote appears on the buyer's screen without opening the web app.

---

## Milestone C — Launch readiness

### C1. Admin bootstrap
- Migration: function `public.promote_to_admin(email text)` (security definer, callable only with service role). One-time SQL the owner runs to grant themselves admin role. README snippet added.

### C2. Empty states
- Every dashboard list (`BuyerRequests`, `BuyerOrders`, `SupplierRequests`, `SupplierOrders`, `AdminSuppliers`, `AdminOrders`) gets a proper empty state with an icon, one-line explanation, and a primary CTA (e.g., "Submit your first request").

### C3. Price-trend chart
- `BuyerHome` / new history page: line chart of accepted quote prices per part over last 90 days, grouped by part_id (or device+part text). Uses `recharts` (already in stack via shadcn chart wrapper).

### C4. Mobile QA pass at 737px
- Audit: TopNav collapse, request form spacing, quote cards stacking, admin tables → cards on small screens.
- Fix anything that breaks; current viewport is 576px so this needs explicit testing.

### C5. Bangla copy on buyer hot path
- Landing hero, request form labels, urgency labels, order status timeline get Bangla strings underneath/aside English. Simple inline pairs — no i18n framework.

### C6. `recompute-supplier-score` edge function + pg_cron
- Nightly job: recomputes `reliability_score`, `avg_response_time_minutes`, `completed_orders`, `on_time_orders` from `orders` + `ratings`.
- Replaces the inline update from A4 (more accurate, less write contention).

---

## Technical Notes

**Order of execution within a milestone matters:**
- A1 (buckets) before A2 (seed) — some parts reference image URLs.
- A2 (seed) before A3 (matching) — matcher needs categories to filter on.
- A3 before A4 — quote inbox needs quotes which need matches.
- B1 before B2 — can't notify before the bot is wired.
- C1 first in C — owner needs admin access to test everything else.

**Migrations vs inserts:**
- Schema additions (`requests.short_code`, `request_matches.notify_status`) → migration tool.
- Catalog data, commission rules, admin promotion → insert tool.
- Storage buckets → storage_create_bucket tool.

**Edge functions to deploy:** `match-suppliers`, `notify-suppliers`, `telegram-webhook`, `recompute-supplier-score`. All use CORS headers via `npm:@supabase/supabase-js@2/cors`. `telegram-webhook` gets `verify_jwt = false`.

**Connectors needed:** Telegram (you'll be prompted to link mid-milestone-B).

**Out of scope (still v2):** WhatsApp Business API, Stripe/Paddle, in-app chat, push notifications, supplier listing fees, native app.

**Estimated turns:** A ≈ 4-5 turns, B ≈ 4-5 turns, C ≈ 3-4 turns. I'll pause for your review at each milestone boundary so you can test the exit criteria before I move on.

Reply **start** to begin Milestone A, or tell me to reorder/skip anything.
