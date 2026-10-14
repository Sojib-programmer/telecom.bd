# Telecom.bd: forensic audit, security hardening and production verification

This runs the brief you uploaded. Every finding is re-checked against the current code and database. Past audit notes count as leads to check, not as evidence. Nothing gets published, no real money moves, and no customer records are changed.

## Phase 1: Check the current state (read-only)
- Inventory the code, migrations, RPCs, RLS and storage policies, grants, edge functions, and the names of the secrets that are configured.
- Build a findings register with these columns: severity (Critical/High/Medium/Low), whether it is confirmed now or only historical, evidence (query output, file and line), the affected objects or routes, and whether it can be tested safely.
- List settings that can only be changed in the dashboard, for example leaked-password protection and SMTP. Check these through the API where possible. Otherwise mark them UNVERIFIED.

## Phase 2: Seller onboarding and identity documents
- Trace each step: signup and confirmation, then `create_supplier_application` (role grant, slug uniqueness, admin notification), then approval, rejection and suspension, then the public shop, the dashboard, and shop editing.
- Close a known gap in the brief: onboarding uploads one NID file today. The brief asks for front and back. Add a separate NID-back upload and store its path next to the front.
- Run storage tests on the `supplier-docs` bucket using the anon key and two separate seller test accounts. Confirm that anonymous users and other sellers cannot list or download a document, that the owner and admins can, and that signed URLs are short-lived.
- Check the bucket's MIME allowlist and size limits. Add server-side limits wherever they exist only in the browser. Confirm that a document path cannot be passed off as a public shop image.

## Phase 3: Checkout, inventory and payments
- Re-read the live `checkout_cart` definition. Check the price source, the seller-approval check, product status, minimum order quantity, row locking on stock, total calculation, and commission.
- Add idempotency for duplicate submissions: the client sends a key and the server enforces it as unique per buyer, so a double-click or retry cannot create two orders.
- Check that `buyer_cancel_order` and `seller_cancel_item` restock the item and void the ledger entry.
- Payment proof: a TrxID typed by the buyer stays "pending" until an admin confirms it. A client-side success screen never marks an order paid. I'll check this in the RPC and in the payment-status triggers.
- EPS: build edge functions `eps-initiate` and `eps-verify` plus a callback route. Payment status changes only after a server-side `CheckMerchantTransactionStatus` call. The callback is replay-safe, and a reconciliation pass covers pending payments. This runs against EPS sandbox credentials stored as secrets. Live mode stays off until you supply live credentials.
- Report the wallet numbers and support contact as they are configured. Nothing gets invented or replaced.

## Phase 4: Security and access controls
- Grants audit: revoke table privileges that go beyond what each policy needs, especially anon INSERT/UPDATE, and keep existing access working.
- Review all SECURITY DEFINER functions one by one: who can execute each, `search_path`, and the `auth.uid()`/`has_role` checks inside. Revoke anon execute wherever the function is not truly public.
- Check public shop and seller RPCs for personal data leaks: phone numbers, NID paths, payout details.
- Check the client/server boundary for secrets, validation of redirects in the auth flow, rate-limit and abuse exposure on RPCs and edge functions, and the dependency scan.

## Phase 5: Operational reliability
- Seller payouts, invoices (`generate_monthly_invoices`), order status transitions, and admin workflows.
- Sweep for failed loads that show as empty screens. Also check image fallbacks, loading states, the 375px mobile layout, and page metadata.

## Phase 6: Automated verification
- Run type-check, lint, build and Vitest, and record the real output.
- Add tests for:
  - **Unit tests:** form validation, redirect sanitising, and payment-status display logic.
  - **Database tests:** price tampering, minimum order quantity, concurrent stock (parallel checkouts on 1 unit of stock), duplicate orders and callbacks, cancellation and restock, cross-seller and anon access, and private document access. These run as scripted RPC calls against isolated test accounts and test products tagged for cleanup, and the data is deleted afterwards.
- Run new Quick and Deep security scans and reconcile every finding: fixed, intentional with a stated reason, or manual.

## Final deliverable
A PASS/FAIL verdict, a findings table with evidence, the exact code and database changes, test results, the remaining scan findings and risks, manual actions, and a prioritized deployment checklist. No publishing.

## Known limits
- Signed-in browser runs depend on test accounts I can sign in with through the app's own login. This project uses its own Supabase setup, so sessions can't be injected for me. Any check I can't run will be marked UNVERIFIED.
- Leaked-password protection, SMTP and live EPS credentials are actions you take in the dashboard or with the provider. I'll document them but cannot set them.

## Technical notes
- Migrations are non-destructive only: new columns are nullable, grant revokes are scoped, there are no DROP TABLE statements, and customer rows are never deleted.
- The idempotency key goes in a new nullable `marketplace_orders.client_request_id` column with a partial unique index on `(buyer_id, client_request_id)`.
- The new NID-back field goes in a nullable `suppliers.nid_back_url` column, and it also passes through `create_supplier_application`.
