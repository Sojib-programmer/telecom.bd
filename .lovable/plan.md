# Restore the telecom app on its original backend

## Situation
- The telecom marketplace app (shop, sellers, orders, device models) expects its original database, which still holds all the data: 46 products, 30 device models, categories, suppliers, users.
- The project is currently connected to `bigmarket5` (a different Supabase project). Its database has a different structure (listings/escrow tables) that this app cannot use — that is why the app is broken right now.
- Only the project owner can switch a backend connection (it is an OAuth step in the browser). This cannot be done from chat.

## Step 1 — You: switch the backend connection back (in the Lovable UI)
1. Open **Project Settings → Connectors → Supabase** (or the Cloud view).
2. Disconnect the `bigmarket5` connection.
3. Re-select / re-enable the project's original Lovable Cloud backend (the one that shows the telecom tables: products, device_models, marketplace orders, suppliers).
4. This refreshes the app's backend settings automatically.

## Step 2 — Me: verify the app is fully restored
Once you have switched back, I will:
1. Confirm the app's backend settings point at the original project again.
2. Load the shop in the preview and confirm the 46-product catalog renders for guests.
3. Mint a signed-in test session and verify the signed-in pages (orders, saved items, addresses, notifications, profile) — including the notifications crash fix from earlier.
4. Confirm Google sign-in still works (provider + redirect URLs on the original backend).
5. Report anything still broken and fix it.

## Fallback (only if the original backend cannot be reconnected)
If switching back is not possible, the alternative is rebuilding the telecom database inside `bigmarket5` and migrating the data (schema from the project's migration files, then products/device-model/users data). This is slower and needs export access to the old database, so it is plan B only.

## What stays untouched
- No app source changes are needed for the restore itself.
- The `bigmarket5` project and its data are left as-is.
