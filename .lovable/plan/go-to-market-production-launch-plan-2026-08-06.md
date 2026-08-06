# Go-to-market: production launch plan

Launch scope you picked: **marketplace shop + COD orders**, **no online payment**, **email + WhatsApp + Telegram alerts**. Request-a-part, quotes and AI drafting stay in the codebase but are hidden from day-one navigation so they can't produce broken journeys while unattended.

## Phase 1 — Remove the half-built paths (blocking)

Confirmed in the code today: `Checkout.tsx` offers an "online" radio option, and on submit it fires `toast.info("Online payment isn't wired yet — order placed as pending.")`. That cannot ship.

- Remove the online payment option from checkout entirely. COD becomes the only method, presented as "Cash on Delivery" with a short trust line, not a radio group of one.
- The `payment_method` column and `checkout_cart` RPC stay as-is (they already accept `cod`), so a gateway can be added later without a migration.
- Audit every other "coming soon" / stub toast across shop, cart, order detail and seller pages and either finish it or hide it.
- Hide from the public nav: Request-a-part, quotes, and the AI draft panels. Routes remain reachable by URL for internal testing.

## Phase 2 — Notifications (the actual launch gap)

There is no email or messaging function in the project today — only `ai-draft` and `match-suppliers`. Three channels:

**Email (system of record)** — needs your sender domain verified first. Templates:
- Buyer: order placed, order dispatched, order delivered.
- Seller: new order received (with item + payout line), daily unfulfilled-order nudge.
- Admin: new seller signup awaiting approval, order stuck >48h.

**WhatsApp (deep links, zero cost)** — pre-filled `wa.me` links, no Business API:
- Buyer order page: "Chat with seller about this order" carrying the order number.
- Seller order row: "Message buyer" carrying buyer name and order number.
- Site-wide support button to your support number.

**Telegram (seller push)** — a bot connected through the built-in Telegram connector:
- Sellers link their Telegram once from the seller profile (a short code they send the bot).
- The bot pushes new orders instantly with order number, item, quantity and district.
- `/orders` command returns the seller's open orders.

All three fire from one `notify` edge function so a channel can be turned off without touching business logic.

## Phase 3 — Operations readiness

- **Admin bootstrap**: a documented first-admin path, plus admin ability to approve sellers, reject with a reason, and suspend.
- **Order state guards**: prevent invalid transitions (delivered → processing), require a dispatch note before marking shipped, and record who changed the status.
- **COD reconciliation**: seller-facing view of "COD collected this month" against `commission_ledger`, with the monthly invoice the admin already generates.
- **Refunds / cancellations**: a buyer-initiated cancel while the order is still `accepted`, and an admin-forced cancel that restocks inventory. Right now there is no cancel path a buyer can use.
- **Empty states and error states** on shop, cart, orders, seller products — every list currently assumes data exists.

## Phase 4 — Content and trust (required for BD e-commerce)

- Policy pages, linked in the footer: Return & Refund, Shipping & Delivery, Terms of Service, Privacy Policy, Contact (with the registered address already in the footer).
- Seed the shop with real inventory. An empty catalog kills a marketplace launch harder than any missing feature — target 50+ live SKUs across Smartphones, Handsets and Parts before you drive traffic.
- Product page trust block: warranty terms, quality-tier explainer, seller rating.

## Phase 5 — Pre-launch QA

- Full COD journey on a real phone at 360px: browse → cart → checkout → order → seller dispatch → delivered → all three notifications received.
- Seller journey: signup → approval → list product → receive order → fulfil.
- Security scan re-run and dependency scan before publish.
- Load a few hundred rows into products/orders and check the shop and admin lists don't degrade.
- Sitemap regenerated with the live product URLs, then Search Console submission.

## Open items I need from you

1. **Domain** — you didn't answer. `telecom.bd` is listed as a custom domain but I have not verified DNS is live. If it isn't pointed yet, launch runs on the `.lovable.app` URL and all canonical tags, sitemap and email links must use that instead. Tell me which.
2. **Support numbers** — one WhatsApp number for site-wide support, and whether seller WhatsApp numbers may be shown to buyers.
3. **Sender domain** — email needs a domain you own, verified. Likely a subdomain of telecom.bd, which depends on item 1.

## Technical notes

- `Checkout.tsx`: drop the `method` state and radio group; call `checkout_cart` with `_payment_method: 'cod'` fixed.
- New edge function `notify`: takes `{ event, order_id }`, resolves recipients server-side with the service role, fans out to email queue + Telegram, and logs each attempt. Called from order-status RPCs, never from the client.
- Telegram uses the connector gateway (`connector-gateway.lovable.dev/telegram`) with a webhook edge function at `verify_jwt = false`; new table `seller_telegram_links` (seller_id, chat_id, linked_at) with RLS scoped to the owning seller plus service-role access.
- WhatsApp is pure frontend — `https://wa.me/<digits>?text=<encoded>` — no backend, no cost.
- Email requires `setup_email_infra` then transactional templates; it cannot be built until the sender domain is verified.

## Order of work

1. Phase 1 (checkout + stub removal) — ships immediately, unblocks everything.
2. Phase 2 WhatsApp + Telegram (no domain dependency).
3. Phase 3 operations.
4. Phase 2 email once the domain is verified.
5. Phase 4 content, Phase 5 QA, publish.
