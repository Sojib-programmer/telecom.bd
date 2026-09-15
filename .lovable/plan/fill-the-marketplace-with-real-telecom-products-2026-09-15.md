# Fill the marketplace with real telecom products

## The blocker

Your request is "add products". Right now there is nowhere to put them. The backend currently connected (`bigmarket5`) contains a **different app's** tables — classifieds-style listings, escrow, reviews, NID verification. The telecom app's tables (products, sellers, device models, categories, carts, orders) do not exist there at all. Every page of the app is currently querying tables that aren't in this database.

So this job is two parts: rebuild the telecom database inside `bigmarket5`, then seed it with real products.

## Part 1 — Rebuild the telecom database (destructive)

The project's saved setup files contain the complete telecom schema. I replay them into `bigmarket5`.

Before that, the unrelated app's objects have to be removed, because they collide by name (`profiles`, `user_roles`, `saved_items`, the role type, the signup trigger):

Dropped: `listings`, `escrow_transactions`, `messages`, `nid_verifications`, `reports`, `reviews`, `saved_items`, `seller_profiles`, `profiles`, `user_roles`, `contact_submissions`, plus their functions and the signup trigger.

**This permanently deletes all data in those tables.** You told me those records were noted before removal — confirm that still holds before approving.

Then created, in order:
1. Roles, profiles, signup trigger, suppliers/sellers, categories, device models, parts, compatibility
2. Requests, quotes, matching, orders, ratings, commission rules
3. Marketplace commerce: products, product compatibility, carts, cart items, marketplace orders and order items, commission ledger, seller invoices
4. Account features: saved items, addresses, notifications
5. All access rules and the server-side functions the app calls (cart, checkout, dashboards, seller card, cancellations, ratings)

Storage buckets (`product-images`, `request-photos`, `supplier-docs`) get recreated too, private, with upload rules.

## Part 2 — Seed real content

- 13 telecom categories: phones, chargers, batteries, displays, cables, OTG, protectors, spare parts, accessories, tools
- 30 device models (Samsung, Xiaomi, Realme, Vivo, Oppo, Infinix, Tecno, Symphony, Walton, Apple)
- 4 approved seller shops with Rajshahi/Dhaka details, phone, WhatsApp, verified status, ratings
- ~46 active products with Bangladeshi retail pricing in BDT, stock, quality tier, device compatibility, and seller attribution
- Product images generated and uploaded so no tile is blank

## Part 3 — Verify

Load `/shop` as a guest and confirm the catalog renders; sign in and check product detail, cart, checkout, orders, saved items, addresses, notifications; confirm seller pages list the seeded products.

## Note on accounts

Rebuilding the schema does **not** delete your auth users — those 85+ accounts stay. But their profile rows are rebuilt empty, and nobody holds the admin role until I grant it. Tell me which email should be admin and I'll set it in the same pass.
