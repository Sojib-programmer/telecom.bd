# Architecture rules

- Buyer localization uses the existing LanguageContext and typed i18n dictionaries, including validation and cart notifications, so the selected language stays consistent across the journey.
- Localize display prices and quantities only; keep product data, payment identifiers and checkout payloads unchanged to preserve transaction integrity.