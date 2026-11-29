# In progress
- Enable leaked-password protection in Supabase Auth settings (user action)

# Done
- Finalized COD-only checkout; deleted EPS sources/deployments (both endpoints return 404); automatic build and all 18 tests pass; signed-in browser checkout unavailable on externally managed Auth
- Finished four-step signup: address submission creates the account, sends confirmation email, then routes sellers to onboarding and buyers to the shop
- Translated and verified shop, product, cart, checkout and sign-in in Bangla
- Walked and fixed seller signup, shop creation, NID/trade-licence upload, storefront and dashboard
- Rebuilt the telecom database inside bigmarket5 (schema, security rules, server functions, storage buckets)
- Seeded 15 categories, 30 device models, 3 approved seller shops, 54 live products with images and BDT pricing
- Verified shop, category filters and product pages render for visitors
- Admin role granted to lucadan777@gmail.com; test buyer accounts created
- Fixed broken sign-in on the seeded accounts (blank auth fields caused a server error)
- Full admin panel: add/edit/remove products, sellers, categories; confirm payments; pack/ship/deliver
- Checkout accepts Cash on Delivery only; no wallet selector or transaction reference
- End-to-end verified: signup, sign-in, browse, add to cart, order, payment confirm, packed
