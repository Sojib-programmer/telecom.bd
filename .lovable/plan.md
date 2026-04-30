
# Telecom.bd — B2B Repair Parts Marketplace

On-demand sourcing platform connecting Bangladesh repair shops & technicians with verified wholesale suppliers. No inventory — pure demand matching.

## Brand & UX

- **Tone**: Fast, technical, direct. English + Bangla-friendly copy.
- **Look**: Mobile-first, clean marketplace UI. Dark accent on primary actions, high-contrast status badges. Designed for one-handed use on a repair-bench phone.
- **Landing hero**: "Find any phone part in minutes." Search bar (device model + part type) → CTA "Request Part". Trust strip: verified suppliers, average quote time, parts sourced.

## User Roles

1. **Buyer** — Repair shops & technicians (self sign-up).
2. **Supplier** — Wholesale vendors (sign up, then admin-approved before going live).
3. **Admin** — Platform owner (seeded; manages everything).

Auth: Email/password + Google sign-in. Roles stored in a separate `user_roles` table (never on profile) to prevent privilege escalation.

## Core Workflow

```text
Buyer Request → Auto-Match → Supplier Quotes → Buyer Picks Quote
   → Offline Payment (bKash/Nagad/Cash) → Supplier Dispatch → Delivered
```

Status pipeline: `requested → quoted → accepted → paid → processing → dispatched → delivered` (plus `cancelled`).

## Feature Breakdown

### 1. Product Catalog
- Categories: Screens (LCD/OLED), Batteries, Charging IC, Back panels, Cameras, Motherboard components.
- Each part: device-compatibility list, quality tier (OEM / High-copy / Copy), typical price range, availability flag.
- Browse + search; catalog is reference data — buyers don't "buy" from it, they request against it.

### 2. Buyer Flow
- **Submit Request**: device model, part, quality preference, urgency (Normal / Urgent / Emergency), delivery area, optional photo, notes.
- **Quote Inbox**: see incoming supplier quotes with price, ETA, quality tier, supplier rating. Compare side-by-side. Accept one.
- **Order Tracking**: live status timeline. Upload payment trxID (bKash/Nagad) once admin marks order ready for payment.
- **History**: past requests, saved devices (frequently repaired models), price-trend chart per part.
- **Channels**: "Send Request via WhatsApp" (deep link to business number) and "Join Telegram Channel" CTA.

### 3. Supplier Flow
- **Onboarding**: business name, location, categories supplied, NID/trade-license upload → admin approval.
- **Inbound Requests**: feed of matched requests; can submit a quote (price, ETA, quality tier, notes) or skip.
- **Order Pipeline**: confirm → mark dispatched → mark delivered. Add courier/tracking note.
- **Stock Panel**: lightweight availability toggles per category (no SKU-level inventory — platform stays inventory-free).
- **Performance**: own reliability score, response-time stats, completion rate.

### 4. Admin Flow
- **Suppliers**: approve/reject, verify, suspend, set "Verified" badge.
- **Order Board**: every order in one Kanban-style view; can intervene, reassign, or cancel.
- **Margin Control**: set platform commission per category (5–20%) and urgency surcharge for "Emergency" requests. Buyer-facing price = supplier price + margin.
- **Catalog**: add/edit parts, models, quality tiers.
- **Analytics**: top requested parts, demand by district, supplier leaderboard, fulfillment time, conversion funnel.
- **Pricing Intelligence**: average market price per part across last N quotes; flag outliers.

### 5. Auto-Matching Engine
For each new request, rank suppliers by:
- Category coverage (hard filter)
- Availability flag
- Reliability score (completion rate × on-time rate)
- Average response time
- Location proximity to buyer (when provided)
- Historical price competitiveness

Top N suppliers get notified (in-app + Telegram + WhatsApp template). Engine runs server-side via an edge function triggered on request insert.

### 6. Trust System
- Buyer rates supplier 1–5 + comment after delivery.
- Supplier reliability score auto-computed from rating + on-time + completion rate.
- "Verified" badge granted by admin.

### 7. Messaging Layer

**Telegram (fully wired via Telegram connector + bot)**
- Channel for broadcast updates (new urgent requests, market price drops).
- Bot DMs buyers/suppliers with order status changes.
- Two-way: suppliers can reply with quotes via bot ("/quote ORDER123 1500 2h"), bot parses and posts quote to platform.
- Polling architecture (pg_cron + edge function long-polling `getUpdates`).

**WhatsApp Business API (scaffolded)**
- Outbound: order status templates sent to buyer/supplier on state change.
- Inbound: webhook edge function receives messages; messages posted to a request thread visible to admin.
- "Send via WhatsApp" deep links work immediately even before WA Business API credentials are added.
- *Requires you to provide a Meta Business account, verified WA number, and approved templates. The integration code will be ready; we'll wire credentials when you have them.*

### 8. Revenue Mechanics
- Per-order commission (admin-configurable per category).
- Urgency surcharge added to buyer price on Urgent/Emergency.
- Subscription tier ("VIP shop") — toggle on user profile that unlocks lower margins; admin-managed for now.
- Supplier listing fees deferred to phase 2.

## Technical Notes

- **Stack**: React + Vite + Tailwind + shadcn/ui (existing), Lovable Cloud (Postgres + Auth + Edge Functions + Storage).
- **DB tables**: `profiles`, `user_roles`, `suppliers`, `categories`, `parts`, `device_models`, `part_compatibility`, `requests`, `quotes`, `orders`, `order_status_events`, `ratings`, `commission_rules`, `messages` (for WA/TG thread log), `telegram_bot_state`, `telegram_messages`.
- **RLS**: strict per-role policies. Buyers see own requests/orders. Suppliers see only matched requests + own quotes/orders. Admin sees all (via `has_role` security-definer function).
- **Edge functions**:
  - `match-suppliers` (on request insert)
  - `notify-suppliers` (Telegram + WA templates)
  - `telegram-poll` (long-polling getUpdates, scheduled by pg_cron)
  - `telegram-webhook-parse` (parses `/quote` commands)
  - `whatsapp-webhook` (inbound from Meta)
  - `recompute-supplier-score` (nightly)
- **Storage buckets**: `request-photos` (private to buyer + matched suppliers + admin), `supplier-docs` (private to supplier + admin).
- **Input validation**: Zod schemas on all forms client-side and inside every edge function.
- **Files NOT to add now**: Stripe/Paddle (payments are offline). HIBP password protection enabled.

## Build Order (single iteration, all roles)

1. Design system tokens (Telecom.bd palette, typography), landing page, auth (email + Google).
2. Database schema + RLS + roles + admin seed.
3. Catalog (parts, models, compatibility) + admin catalog editor.
4. Buyer: request submission + quote inbox + order tracking + history.
5. Supplier: onboarding + approval gate + request feed + quote submission + order pipeline.
6. Admin: supplier approval, order board, margin control, analytics.
7. Auto-matching engine + reliability scoring.
8. Rating & trust system.
9. Telegram bot (poll + parse + status push) via connector.
10. WhatsApp deep links + Business API scaffolding (webhook + template senders, behind env vars).
11. Polish, empty states, mobile QA at 737px viewport.

## Out of Scope (v1)
- Online card payments
- Supplier listing fees
- Native mobile app
- In-app chat (handled via WA/Telegram)

