# Architecture rules

- Buyer localization uses the existing LanguageContext and typed i18n dictionaries, including validation and cart notifications, so the selected language stays consistent across the journey.
- Localize display prices and quantities only; keep product data, payment identifiers and checkout payloads unchanged to preserve transaction integrity.
- Checkout submits a fixed COD method with null payment channel/reference; EPS Edge Function sources and deployments are removed so feature flags cannot expose unused gateway endpoints.
- Shop approval and listing publication are decided in database triggers/functions (new shops start pending; only approved + verified shops auto-publish listings), never by client-supplied status, so the UI must read back the stored status after a save.
- Order item fulfilment changes go only through the mark_item_* / cancel RPCs; clients have no direct UPDATE on marketplace_order_items.
