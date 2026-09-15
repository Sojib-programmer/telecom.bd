# Forensic audit + production-grade plan

I audited the live database, the security scanners, and every screen of the app. The money logic in the backend is genuinely sound — stock is locked during checkout, cancellations restock and void commission, order totals and commission are computed server-side and can't be edited by buyers or sellers. Access rules are on for all 28 tables.

What stops this being production-grade is the layer around it: recovery paths, placeholder contact and payment details, failures that show as blank screens, and payouts that have no screen at all.

## What I found

**Blockers — a real customer hits these on day one**

1. Placeholder payment numbers. The checkout tells buyers to send money to "01700-000000". Real money would go nowhere.
2. Placeholder support WhatsApp (8801700000000) in the footer and all help links.
3. No password recovery. A customer who forgets their password is locked out permanently — no "forgot password" link, no reset page.
4. New signups need to click a confirmation email, but no email service is configured, so the message rarely arrives. Registration is effectively broken for the public.
5. Signing in from checkout dumps the buyer on the dashboard instead of back to their cart.
6. Any unexpected error blanks the whole site — there's no friendly "something went wrong" screen.
7. Leaked-password protection is off, so customers can register with known-breached passwords.

**High — silent failures and missing operations**

8. Thirteen screens ignore failed data loads: buyer orders, buyer requests, supplier home and profile, admin suppliers, admin commission, order details. A failure looks identical to "you have nothing here".
9. The cart page hides its own error the same way — a failed load looks like an empty cart.
10. Broken product photos show as blank boxes, with no fallback image anywhere.
11. Adding a product as admin requires typing an image path by hand; sellers get a proper uploader. Admin-added products break silently.
12. Seller payouts and monthly commission invoices exist in the database but have no screen — nobody can see what a seller is owed or bill them for cash-on-delivery commission.
13. The old "request a part" quote flow is switched off in the menus but still reachable by URL, and looks alive.

**Medium**

14. Two categories (Audio, Motherboard Components) have no products and show as dead ends.
15. The 404 page keeps the previous page's title.
16. Some pages flash blank instead of showing a loading state.
17. Testing is a placeholder — nothing real is covered.
18. Database tables carry broader default permissions than they need. Access rules currently block misuse, but there is no second line of defence.

## The plan

**Phase 1 — Launch blockers**
- Replace every placeholder with your real bKash/Nagad/Rocket numbers and support WhatsApp; move them into one settings file so you can change them without me.
- Add "Forgot password" plus a reset page, and connect a real email sender so confirmation and reset mails actually arrive.
- Send people back where they came from after signing in.
- Add a friendly error screen so a crash never blanks the site.
- Turn on leaked-password protection.

**Phase 2 — Trustworthy operations**
- Show a clear, retryable error on every screen that currently fails silently, including the cart.
- Add a fallback image everywhere photos appear, and give admins the same photo uploader sellers have.
- Build the seller payouts and monthly commission-invoice screens: what each seller is owed, generate the month's invoices, mark them paid.
- Flag duplicate or reused payment transaction IDs to the admin before payment is confirmed.
- Hide the switched-off request-a-part flow completely, or finish it — your call.

**Phase 3 — Hardening and polish**
- Tighten database permissions to exactly what each role needs, then rescan.
- Fill or hide the two empty categories.
- Proper loading states, a real 404 title, and a mobile pass at 375px across shop, cart, checkout and admin.
- Automated tests for the paths that carry money: add to cart, checkout, payment confirmation, cancellation and restock.
- A launch checklist: clear the test orders and test accounts, confirm sitemap and search-console status.

## Decisions I need from you

1. Your real bKash, Nagad and Rocket receiving numbers, and your real support WhatsApp number and email.
2. Email delivery — I recommend connecting Resend so confirmations and password resets are reliable. Alternatively I can switch confirmation off so signups sign in instantly (weaker, but no email needed).
3. The request-a-part quote flow: remove it, or finish it as a second product line?

## Technical notes

- Database: 28 tables, RLS enabled on all; write policies reviewed and sound. `checkout_cart` locks product rows (`FOR UPDATE`), validates status and stock, computes commission server-side; `buyer_cancel_order` / `seller_cancel_item` restock and void ledger entries correctly.
- Price integrity gap: checkout bills `cart_items.unit_price_snapshot` taken at add-to-cart time, and `min_order_qty` is not re-checked at checkout. Phase 2 re-validates both against the live product row.
- Shipping (৳80 under ৳3,000) is hardcoded in both `checkout_cart` and `Checkout.tsx` — Phase 3 makes the database the single source and the UI read it.
- Grants: `anon` currently holds INSERT on nearly every public table; only RLS blocks it. Phase 3 revokes down to the policy surface and rescans.
- Scanners: 3 warnings. Leaked-password protection (fixable), plus the SECURITY DEFINER execute warnings already reviewed and marked intentional — the app's RPCs depend on them.
- Frontend: no ErrorBoundary, no `onError` on any `<img>`, `useCart` exposes `error` that `Cart.tsx` never renders, `Auth.tsx` ignores `location.state.from` and `?redirect=`.
- Test orders TB-260915-49444C and TB-260915-817EAE plus the journey/e2e test accounts get cleared in the Phase 3 checklist.
