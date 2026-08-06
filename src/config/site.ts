/**
 * Single source of truth for contact + launch configuration.
 * Update SUPPORT_WHATSAPP / SUPPORT_TELEGRAM with the real accounts before launch.
 */

export const SITE = {
  name: "Telecom.bd",
  legalName: "Telecom BD Private Limited",
  /** Digits only, international format, no + or spaces. */
  supportWhatsApp: "8801700000000",
  supportTelegram: "telecombd",
  supportEmail: "support@telecom.bd",
} as const;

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
