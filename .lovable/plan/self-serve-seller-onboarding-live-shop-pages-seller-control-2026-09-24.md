# Self-serve seller onboarding + live shop pages + seller control panel

Today a seller application form exists (`/supplier/onboarding`) but it has three real gaps: it never creates a shop web address or seller role, shops have no public page at all (slugs exist in the database, nothing renders them), and the seller's home screen is still the old quote-request view rather than stock and orders. Product, order, import and payout screens for sellers already exist and stay as they are.

## 1. Seller signup that finishes itself

Rewrite `/supplier/onboarding` as a three-step flow:

1. **Shop details** — shop name, shop web address (auto-suggested from the name, editable, checked for duplicates live), phone, WhatsApp, district, address, short shop description.
2. **What you sell** — category picker loaded from the real categories table grouped by Smartphones / Handsets / Parts, instead of the current hardcoded six parts slugs.
3. **Identity documents** — NID front/back and optional trade licence, plus shop logo and cover image. Documents go to the private `supplier-docs` bucket; logo and cover go to public listing images so the shop page can show them.

On submit the application saves with status `pending`, the seller role is granted, and the admin gets a notification. The seller lands on their dashboard with a clear "under review" banner showing what is still missing.

Existing sellers get an "Edit shop" version of the same form at `/supplier/profile`, which is currently read-only apart from one toggle.

## 2. Live public shop page

New route `/shop/seller/:slug`:

- Cover image, logo, shop name, district, verified badge, reliability rating, number of live listings, member-since.
- Grid of that seller's active listings with the same card and filters used on the shop page.
- Shop description and shipping/return note.
- Full SEO treatment: title, description, canonical URL, Store JSON-LD, and shop pages added to the sitemap.

The seller name on every product page and order becomes a link to this page. A `/shop/sellers` directory lists all approved shops with live stock.

Shops only become publicly visible once approved and holding at least one live listing.

## 3. Seller home rebuilt around stock and orders

Replace the current quote-focused `/supplier` overview with an operations view:

- Cards: items to pack, items to ship, out-of-stock, low-stock, this month's sales and payout, commission owed.
- **Needs attention** list: out-of-stock and low-stock listings with inline quantity editing so stock is fixed without opening each product.
- **Pending orders** list: newest unfulfilled items with one-tap pack/ship actions.
- Listings awaiting admin approval and rejected listings with their reason.
- Approval, verification and payout-details completeness shown as a checklist.
- Link to the public shop page and a copy-link button.

Navigation gets Shop page, Payouts and Settings entries; the quote-request entries stay hidden while that feature is off.

## Technical notes

- Migration: unique index on `suppliers.slug`; `suppliers.description`; a `SECURITY DEFINER` function returning a public shop profile plus listing count for approved shops only (`suppliers` stays closed to anonymous reads); a `create_supplier_application` RPC that inserts the supplier row, grants the `supplier` role, and notifies admins in one transaction; a slug-availability check function.
- Logo/cover upload reuses the existing public listing-photos bucket; NID and licence keep the private `supplier-docs` path and admin-only read policy.
- Stock quick-edit writes only `stock_qty`, which the moderation trigger already allows without re-review.
- New pages: `src/pages/shop/SellerShop.tsx`, `src/pages/shop/SellerDirectory.tsx`; rewrites of `SupplierOnboarding.tsx`, `SupplierProfile.tsx`, `SupplierHome.tsx`; sitemap and `llms.txt` updated.

## Order of work

1. Migration (slug uniqueness, description, public shop RPC, application RPC)
2. Onboarding rewrite + editable shop profile
3. Public shop page + directory + SEO + links from product pages
4. Seller home rebuild with stock and pending-order actions
