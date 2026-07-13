# Multi-vendor Marketplace Pivot

Convert the current request/quote flow into a product-first marketplace. Sellers list SKUs, buyers add to cart and check out. Existing "packages" (bundle/tier) UI is removed; only individual products remain.

## Scope decisions (locked from your answers)
- Vendor model: **multi-vendor** — sellers onboard, list, ship their own products.
- Onboarding: **open signup + manual admin approval** (reuse existing supplier→seller table, rename semantics).
- Payments: **hybrid** — online (Stripe/SSLCommerz split at capture) + COD (seller collects, platform bills monthly commission).
- Packages: **dropped**. Catalog is a flat list of individual products.

## Data model (new / changed)

New tables in `public`:
- `sellers` — repurpose/rename of `suppliers`. Fields: business_name, slug, logo_url, banner_url, district, address, contact_phone, whatsapp, approval_status, is_verified, reliability_score, payout_method (bkash/bank), payout_details (jsonb), cod_enabled, online_enabled, commission_percent_override.
- `products` — seller_id, category_id, device_model_id (nullable), title, slug, description, brand, quality_tier, sku, price_bdt, compare_at_price_bdt, stock_qty, min_order_qty, weight_g, images (text[]), status (draft|active|archived), created_at.
- `product_variants` (optional v1) — skip; keep single-SKU products for launch.
- `carts` + `cart_items` — buyer_id, product_id, qty, unit_price_snapshot.
- `marketplace_orders` — buyer_id, subtotal, shipping_fee, total, payment_method (online|cod), payment_status, shipping_address (jsonb), buyer_phone, placed_at.
- `marketplace_order_items` — order_id, seller_id, product_id, title_snapshot, unit_price, qty, line_total, commission_percent, commission_amount, seller_payout_amount, fulfilment_status (pending|packed|shipped|delivered|cancelled|returned), tracking_code, courier.
- `seller_commission_ledger` — seller_id, order_item_id, type (online_split|cod_owed), amount, status (accrued|invoiced|paid), period_month.
- `seller_invoices` — seller_id, period_month, total_owed, status (open|paid|overdue), due_date, paid_at.

Reuse: `categories`, `device_models`, `part_compatibility`, `profiles`, `user_roles`.

Deprecate (keep tables, hide UI): `requests`, `quotes`, `orders` (old RFQ), `request_matches`, `commission_rules` (replaced by per-seller + per-category default).

Enums: `product_status`, `payment_method`, `payment_status`, `fulfilment_status`, `ledger_entry_type`, `ledger_status`, `invoice_status`.

RLS invariants:
- Products: `active` products readable by anon+authenticated; sellers manage their own; admins full.
- Carts/items: owner only.
- Marketplace orders: buyer sees own; seller sees only their order_items via join; admin full.
- Ledger/invoices: seller sees own; admin full.
- All new public tables get `GRANT` blocks per Lovable Cloud rules.

Server-side RPCs (SECURITY DEFINER):
- `add_to_cart(product_id, qty)` — validates stock, snapshots price.
- `checkout_cart(payment_method, shipping_address)` — splits by seller, decrements stock atomically, creates order + items + accrual rows, returns order id + (for online) payment session hint.
- `mark_item_shipped(order_item_id, courier, tracking)` — seller only, transitions fulfilment_status.
- `mark_item_delivered(order_item_id)` — seller/admin; for COD writes `cod_owed` ledger entry with commission_amount.
- `generate_monthly_invoices(period_month)` — admin cron; aggregates unpaid `cod_owed` per seller into `seller_invoices`.

## Frontend

Routes (new):
- `/shop` — public catalog grid with category / district / quality / price filters.
- `/shop/:categorySlug` and `/shop/product/:productSlug` — PDP with add-to-cart, seller card, stock, delivery estimate.
- `/cart` and `/checkout` — cart review, address form, payment method toggle (online/COD), place order.
- `/account/orders` and `/account/orders/:id` — buyer order history + per-item tracking.
- `/seller/products` (list), `/seller/products/new`, `/seller/products/:id/edit`.
- `/seller/orders` — incoming order items, mark packed/shipped/delivered, print label stub.
- `/seller/payouts` — online payouts history + COD amount owed + invoices.
- `/admin/products` — moderation (approve first listing per seller, flag/unpublish).
- `/admin/invoices` — issue/mark paid COD invoices.

Routes (removed from nav, kept as legacy):
- `/buyer/requests`, `/buyer/requests/new`, `/supplier/requests`. Redirect their nav entries to `/shop` and `/seller/products`. Do not delete files this pass; unlink from nav + App.tsx routes stay but are unreachable from UI.

Nav updates:
- Public TopNav: Shop, Categories, About, Blog, Contact.
- Buyer dashboard: Orders, Addresses, Wishlist (stub).
- Seller dashboard: Products, Orders, Payouts, Profile.

Cart state: lightweight `useCart` hook backed by `carts`/`cart_items` when logged in, `localStorage` when guest, merged on login.

## Payments

Online path:
- Use existing Lovable payments provider (Stripe) with `managed_payments` or standard `automatic_tax` depending on eligibility. Split logic runs in edge function `marketplace-checkout`: creates one Stripe session for the buyer's cart total; after webhook `payment_intent.succeeded`, edge function `marketplace-payment-webhook` writes `online_split` ledger rows per seller (net = line_total − commission_amount) and marks `payment_status='paid'`.
- Payouts to sellers: manual first (admin marks payouts as sent via `/admin/invoices`), auto-payout deferred.

COD path:
- Order placed with `payment_status='cod_pending'`, seller ships and collects cash on delivery, marks delivered.
- On delivery mark, `commission_amount` is written to `seller_commission_ledger` as `cod_owed`.
- Monthly cron (or admin-triggered) aggregates into `seller_invoices`; seller pays platform via bKash/bank; admin marks invoice paid.

Commission source of truth: `sellers.commission_percent_override` if set, else `commission_rules` default per category.

## Migration path for existing data

- Migrate `suppliers` rows into `sellers` (keep `suppliers` table; `sellers` starts empty; sellers re-onboard OR run a one-time SQL copy). Recommend: copy rows in a migration to preserve approval status.
- No product data exists yet → seed 20 sample products from `parts` catalog scoped to admin-created "Telecom.bd Official" seller so the shop is not empty on launch.
- Keep RFQ tables untouched for historical read; hide from UI.

## Implementation order (three commits)

1. **DB + RLS** — new tables, enums, RPCs, GRANTs, seed sample seller + 20 products. One migration.
2. **Buyer surface** — `/shop`, PDP, cart, checkout (COD only first, then wire online).
3. **Seller surface + admin** — product CRUD, order fulfilment, moderation, invoices; Stripe webhook edge function.

## Out of scope this pass

- Variants, coupons, wishlist persistence, seller storefront pages, returns workflow, chat between buyer/seller, mobile app, real courier API integration (Pathao/RedX), auto-payouts, tax invoice PDFs.

## Technical notes

- Reuse `has_role` for admin checks; add `seller` role alias to existing `supplier` role rather than introducing a new enum value (avoids enum migration + trigger churn). UI copy switches to "seller".
- Stock decrement inside `checkout_cart` uses `FOR UPDATE` row locks to prevent oversell.
- Slugs generated by trigger from title on insert.
- Product images uploaded to a new public `product-images` bucket; seller-scoped write path `${seller_id}/…`.
- Search: Postgres `ilike` on title + description for v1; upgrade to `pg_trgm` later.

Reply **go** to start with commit 1 (DB + seeds), or call out edits first.
