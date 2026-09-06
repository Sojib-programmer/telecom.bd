# Make the signed-in area actually useful

Right now signing in drops you into thin pages: buyer, seller and admin each have their own separate menus that overlap, the first screen shows little you can act on, and everyday actions (reorder, save an item, cancel, see what needs your attention) don't exist. This plan fixes all three roles.

## 1. One home screen that's worth landing on

Replace the current per-role overview pages with a real home that answers "what needs me right now".

**Buyer / repair shop**
- Cards that are correct: orders in progress, delivered, total spent. (Today "Completed" counts orders marked *paid*, not delivered — so cash-on-delivery orders never count. Fixed.)
- "Needs your attention" strip: unpaid orders, items shipped and awaiting you, an abandoned cart.
- Continue where you left off: cart contents, last viewed items.
- Reorder row: your most-bought parts with a one-tap add to cart.

**Seller**
- Money first: sales this month, commission owed on cash-on-delivery, next invoice due date.
- Orders to pack today, with a count badge.
- Low stock and out-of-stock alerts, listings waiting for approval, listings rejected with a reason.

**Admin**
- Sellers waiting for approval, listings waiting for moderation, orders stuck (paid but not shipped for 48h+), sales this month.
- Approve/reject inline, as today, plus a moderation queue count in the menu.

## 2. One menu instead of four

Today there are `Buyer`, `Supplier`, `Seller`, `Admin` and `Account` sections with overlapping items — two different "orders" pages for buyers and two for sellers.

- Merge them into a single sidebar that shows only what your account can do, with counts on the items that need action.
- Buyers get one **Orders** page covering both shop purchases and quote-based orders, filtered by tab.
- Sellers get one **Orders** page the same way; "Products", "Payouts & commission", "Business profile" stay.
- Move Profile, addresses and account settings under one **Account** item.
- Keep every current web address working so nothing breaks or drops out of search.

## 3. Everyday actions that are missing

- **Reorder** — one tap from any past order or order line puts everything back in the cart (skipping anything unavailable, with a note).
- **Save for later / favourites** — heart on any listing, a Saved page, plus a "back in stock" flag when stock returns.
- **Cancel an order** — buyers can cancel while nothing has shipped; sellers can decline a line with a reason. Both are recorded.
- **Delivery addresses** — save several, pick one at checkout instead of retyping.
- **Notifications** — a bell with unread count: order shipped, listing approved or rejected, low stock, new invoice. Marked read on open.
- **Contact the seller** — WhatsApp link on an order line, using the seller's business number.

## 4. Pages that look finished

- Search, filter and sort inside Orders, Products and the admin queues.
- Real empty states with a next action everywhere (not a bare "No orders yet").
- Loading skeletons instead of blank space; visible error messages instead of silent empty lists.
- Counts on menu items and tabs.
- Everything checked at phone width — the sidebar becomes a scrollable strip, tables become cards.

## Suggested order of work

1. Merged menu + role-aware home screens (biggest visible change).
2. Reorder, cancel, saved items, saved addresses.
3. Notifications.
4. Search/filter/empty-state/mobile polish pass.

Say the word and I'll start at step 1, or tell me to reorder.

## Technical notes

- New tables: `saved_items` (buyer_id, product_id), `addresses` (buyer_id, label, recipient, phone, district, area, street, is_default), `notifications` (user_id, type, title, body, link, read_at). All with row-level security scoped to `auth.uid()` and explicit grants; addresses referenced by `checkout_cart` as an optional address id that resolves server-side.
- Cancellation goes through new SECURITY DEFINER RPCs (`buyer_cancel_order`, `seller_cancel_item`) that check the caller and current fulfilment state, then write to the existing status/event trail — no direct table writes, consistent with the lockdown just applied to orders and order items.
- Notifications written by database triggers on `marketplace_order_items.fulfilment_status`, `products.status` moderation changes, and `seller_invoices` insert.
- Reorder reuses the existing `add_to_cart` RPC per line, reporting skipped lines.
- Home-screen counts come from a single `dashboard_summary()` RPC per role rather than several client round-trips.
- `DashboardShell` gains badge support on nav items; `BuyerHome`/`SupplierHome`/`AdminHome` keep their routes and are recomposed from shared stat/queue components.
- Buyer "completed" metric switches from `payment_status = 'paid'` to all items `fulfilment_status = 'delivered'`.
