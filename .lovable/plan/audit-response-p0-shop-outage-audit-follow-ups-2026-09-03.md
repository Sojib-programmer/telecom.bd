# Audit response: P0 shop outage + audit follow-ups

## Root cause of the logged-in shop outage (confirmed)

Reproduced against the live API with a real buyer session:

- Anonymous request to the products endpoint: `200`, products returned.
- Same request with a signed-in buyer token: `500` — `42P17: infinite recursion detected in policy for relation "suppliers"`.

The cycle: the authenticated read policy on `products` checks `suppliers` → the `suppliers` read policy checks `quotes` and `orders` → the read policies on `quotes` and `orders` check `suppliers` again. Postgres aborts the whole query, so every authenticated read that touches `products` or `suppliers` fails — shop grid, product detail, cart adds. Anonymous visitors use a separate, simple policy and are unaffected.

Second, smaller defect found in the same area: `suppliers.slug` was never granted to authenticated users when sensitive columns were locked down, so the product-detail seller card and order-detail seller links would still fail even after the recursion fix.

## Fix plan

### 1. P0 — break the RLS recursion (database migration)
- Add `SECURITY DEFINER` helper functions that read `suppliers` outside RLS: one for "is this supplier mine", one for "has this buyer transacted with this supplier".
- Rewrite the read policies on `suppliers`, `products`, `orders`, `quotes`, and `requests` to call those helpers instead of inline subqueries on `suppliers`.
- Grant `select` on `suppliers.slug`, `logo_url`, `banner_url` to authenticated (public storefront fields; PII columns stay revoked).
- Re-verify with the same authenticated API calls, then run the security linter.

### 2. P0 verification — full authenticated funnel
Drive the live app with a signed-in buyer: shop grid → product detail → add to cart → cart → checkout (COD) → order confirmation → order history. Report anything else that breaks.

### 3. Profile menu item goes nowhere
Add a real `/account/profile` page (display name, phone, WhatsApp, district, delivery address defaults) backed by the existing `profiles` table, and wire the dropdown item to it.

### 4. Guest cart
Keep an anonymous cart in local storage, allow add-to-cart without sign-in, and merge it into the server cart on login. Auth is required only at checkout.

### 5. Bundle size
Route-level code splitting with `React.lazy` + `Suspense` so the shop renders without downloading the admin/seller/AI-drafting code. Target: main bundle well under half the current ~925 KB.

## What the audit flags that this plan does not "fix" in code

- **Soft 404s and server-rendered per-page meta tags** — this is a client-rendered Vite SPA on Lovable hosting; the server cannot emit per-route status codes or pre-rendered `<title>`/OG tags. Real fixes are a pre-render/SSR step or edge middleware, which is a hosting-level change, not a code edit. Say the word and I will scope it separately.
- **CSP / X-Frame-Options / Permissions-Policy** — response headers are set by the hosting layer, not by anything in this repo.
- **`~flock.js`** — that is Lovable's preview/analytics tooling, not a dependency of this app.
- **Canonical tags** — already implemented; `Seo.tsx` injects `<link rel="canonical">` per route (client-side, same caveat as above).

## Technical notes

- All policy changes go through one migration; helper functions use `security definer` + `set search_path = public`, matching the existing `has_role` pattern.
- No change to who can see what: the intent of every rewritten policy is preserved exactly, only the evaluation path changes to avoid recursion.
- `Shop.tsx` currently swallows query errors (`data ?? []`), which is why the outage rendered as a friendly empty state instead of an error. Surface fetch errors in the shop and product-detail views so this class of failure is visible next time.
