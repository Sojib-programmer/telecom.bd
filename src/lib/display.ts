/**
 * Display-time helpers. They clean up seeded / junk data at render time only —
 * stored rows are never changed, so admin moderation still sees the originals.
 */

/** Strip seller-written listing prefixes such as "For Sale:" at display time. */
export function cleanTitle(title: string): string {
  return (title ?? "").replace(/^(for sale|sale|selling)\s*:?\s*/i, "").trim();
}

/**
 * Build one correct device name from a brand + model.
 * "Oppo Oppo A78" -> "Oppo A78"; "AppleiPhone 11" -> "Apple iPhone 11".
 */
export function displayModelName(brand: string, modelName: string): string {
  const b = (brand ?? "").trim();
  const m = (modelName ?? "").trim();
  if (!b) return m;
  if (!m) return b;
  const lowerM = m.toLowerCase();
  const lowerB = b.toLowerCase();
  if (lowerM === lowerB) return b;
  if (lowerM.startsWith(lowerB + " ")) return `${b} ${m.slice(b.length).trimStart()}`;
  if (lowerM.startsWith(lowerB)) {
    const rest = m.slice(b.length);
    if (rest && rest[0] !== " ") return `${b} ${rest}`;
  }
  return `${b} ${m}`;
}

/**
 * A 1–5 star average below 1.0 is impossible from real ratings, so it is
 * seeded / placeholder data. Such sellers show as "New seller" instead.
 */
export function hasRealRating(score: number | null | undefined): boolean {
  return typeof score === "number" && Number.isFinite(score) && score >= 1;
}

/**
 * Public pages show approved shops with a real name and live stock.
 * Verification is shown separately: only is_verified shops get the badge;
 * unverified shops are labelled sample listings, never presented verified.
 * Short / placeholder names (e.g. "Ps") stay admin-only.
 */
export function isPublicShop(shop: {
  business_name?: string | null;
  is_verified?: boolean | null;
  live_listings?: number | null;
}): boolean {
  return (
    typeof shop.business_name === "string" &&
    shop.business_name.trim().length >= 3 &&
    (shop.live_listings == null || shop.live_listings > 0)
  );
}

/** Unverified seller = sample catalogue until real onboarding completes. */
export function isSampleSeller(shop: { is_verified?: boolean | null }): boolean {
  return shop.is_verified !== true;
}
