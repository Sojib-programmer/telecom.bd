/**
 * Single source of truth for contact, payment and shipping configuration.
 * Everything a non-developer may need to change before or after launch lives here.
 */

export const SITE = {
  name: "Telecom.bd",
  legalName: "Telecom BD Private Limited",
  /** Digits only, international format, no + or spaces. */
  supportWhatsApp: "8801700000000",
  supportTelegram: "telecombd",
  supportEmail: "support@telecom.bd",
} as const;

/**
 * Mobile wallet numbers buyers send money to at checkout.
 * REPLACE the placeholder numbers below with your real merchant numbers before taking live orders.
 */
export const WALLETS = [
  { value: "bkash", label: "bKash", number: "01700-000000" },
  { value: "nagad", label: "Nagad", number: "01700-000000" },
  { value: "rocket", label: "Rocket", number: "017000000001" },
] as const;

/** True while any wallet number is still the shipped placeholder. */
export const WALLETS_ARE_PLACEHOLDER = WALLETS.some((w) =>
  /^01700-?0{6}|^017000000001$/.test(w.number)
);

/** True while the support WhatsApp number is still the shipped placeholder. */
export const SUPPORT_WHATSAPP_IS_PLACEHOLDER = SITE.supportWhatsApp === "8801700000000";

/**
 * Shipping rules — these must match the `checkout_cart` database function.
 * Order totals are always recalculated on the server; these values are for display only.
 */
export const SHIPPING = {
  flatFeeBdt: 80,
  freeAboveBdt: 3000,
} as const;

export function shippingFor(subtotal: number): number {
  return subtotal >= SHIPPING.freeAboveBdt ? 0 : SHIPPING.flatFeeBdt;
}

/** Launch flags — flip to true when the feature is operationally ready. */
export const FEATURES = {
  /** Online payment (bKash / card). COD-only at launch. */
  onlinePayments: false,
  /** Request-a-part / RFQ + quotes flow, hidden from public nav at launch. */
  requestForQuote: false,
} as const;

/** Build a wa.me deep link with a pre-filled message. */
export function waLink(phoneDigits: string, message: string): string {
  const digits = phoneDigits.replace(/\D/g, "").replace(/^0/, "88");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function supportWaLink(message: string): string {
  return waLink(SITE.supportWhatsApp, message);
}
