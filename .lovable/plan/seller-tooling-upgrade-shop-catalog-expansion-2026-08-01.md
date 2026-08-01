# Seller tooling upgrade + shop catalog expansion

Five workstreams: faster compatibility entry, product moderation lifecycle, CSV bulk import/update, seller order fulfilment dashboard, and a three-catalog shop (Smartphones / Handsets / Parts).

## 1. Device compatibility UI

Today a product links to exactly one `device_models` row via a flat dropdown of 30 models across 10 brands — slow and error-prone.

- New `product_compatibility` join table (product -> device_model, many-to-many). `products.device_model_id` stays as the "primary model" for backward compat with the shop filter.
- New compatibility picker component:
  - Brand chips (Apple, Samsung, Xiaomi, Realme, Oppo, Vivo, Tecno, Infinix, Walton, Symphony) filter the model list.
  - Searchable multi-select with checkboxes, selected models shown as removable tags.
  - "Select all <brand>" and **range select**: pick a start and end model within a brand (ordered by release year, then name) to tick everything between — e.g. iPhone 11 -> iPhone 14 Pro Max in two clicks.
  - "Universal / not model-specific" toggle that clears and disables the list.
- Shop filtering and PDP read compatibility from the join table so multi-model products surface under every model they fit.

## 2. Product moderation status

- Extend the product status enum with `pending_review` and `rejected` (existing `draft`, `active`, `archived` stay).
- New listings from a seller save as `pending_review`; only an admin transitions to `active` (approved) or `rejected` (with a reason stored on the product).
- Verified sellers (`suppliers.is_verified = true`) get auto-approval on create so trusted vendors are not blocked.
- Editing an approved product only sends it back to `pending_review` when title, category, compatibility, or images change; price and stock edits stay live.
- Seller list gets a colour-coded status column (Pending / Approved / Rejected / Deactivated / Draft) plus a filter tab bar and rejection-reason display.
- Seller "deactivate" toggle maps to `archived`; reactivating an approved product goes straight back to `active`.
- New admin page `/admin/products` — queue of pending listings with approve / reject + reason.

## 3. Bulk CSV import

New page `/seller/products/import`:

- Downloadable template CSV with headers: `sku, title, description, brand, category_slug, quality_tier, device_models, price_bdt, compare_at_price_bdt, stock_qty, min_order_qty, weight_g, status`.
- `device_models` accepts a pipe-separated list (`Apple iPhone 12|Apple iPhone 12 Pro`) and brand-range syntax (`Apple iPhone 11..iPhone 14 Pro Max`).
- Upsert keyed on `sku` within the seller: existing SKU updates, new SKU creates.
- Client-side parse and validate against the same zod rules as the single-product form, then a preview table marking each row Create / Update / Error with the exact reason, before anything is written.
- Import runs row-by-row through the existing RLS-protected `products` table with a progress bar and an end-of-run summary (created / updated / skipped) plus a downloadable error CSV.
- Hard cap 500 rows per file to keep the browser responsive.

## 4. Seller orders dashboard

New page `/seller/orders` (the current `/supplier/orders` stays — that is the legacy quote-based flow):

- Lists `marketplace_order_items` for the signed-in seller, joined to the parent order for buyer phone, shipping address, payment method and payment status.
- Filter tabs: New / Packed / Shipped / Delivered / Cancelled, plus search by order number.
- Each row shows product, qty, line total, commission and net payout, and a COD vs Online badge with the order's payment status (COD pending, Paid, Pending).
- Actions per item: mark packed, mark shipped (courier + tracking code dialog), mark delivered — wired to the existing `mark_item_shipped` and `mark_item_delivered` RPCs; a small `mark_item_packed` RPC gets added for the packed step.
- Header cards: pending items, items to ship, this month's payout, commission owed on COD.

## 5. Shop catalogs: Smartphones, Handsets, Parts

Categories are currently parts-only (screens, batteries, charging-ic, back-panels, cameras, motherboard).

- Add a `category_group` column on `categories` with values `smartphones`, `handsets`, `parts`; existing six categories map to `parts`.
- Add new categories: **Smartphones** (new + refurbished full devices, subcategories by brand tier) and **Handsets** (feature phones / button phones), each grouped accordingly.
- `/shop` gets a top-level catalog tab bar — All / Smartphones / Handsets / Parts — driving a `group` URL param, with the category dropdown filtered to the active group.
- Dedicated landing routes `/shop/smartphones`, `/shop/handsets`, `/shop/parts` with their own SEO metadata, canonical URLs and copy; added to `sitemap.xml` and `llms.txt`.
- Product form category selector becomes group-aware so sellers pick catalog first, then category.

## Technical notes

- Migrations: `product_compatibility` table with GRANTs and RLS (public read for active products, seller/admin write), enum additions on the product status type, `products.rejection_reason` and `products.moderated_at`, `categories.category_group`, `mark_item_packed` RPC, admin-only moderation policy for status transitions enforced by a trigger so sellers cannot self-approve.
- Seeding: new smartphone/handset categories, and a handful of representative device models for the new catalogs.
- CSV parsing done client-side with a small hand-rolled parser (no new dependency) since the format is simple and quoted fields are the only edge case.
- All new pages use `DashboardShell` + `SUPPLIER_NAV`, extended with Orders and Import entries.

## Order of work

1. Migration (compatibility table, statuses, category groups, packed RPC) + seed
2. Compatibility picker + product form rewire
3. Moderation status UI (seller list + admin queue)
4. Seller orders dashboard
5. CSV import
6. Shop catalog tabs + landing routes + SEO
