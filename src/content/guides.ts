import type { TKey } from "@/lib/i18n";

/**
 * Per-issue repair guides. Photos are generic category images from
 * public/products/ (never a specific model's photo). "fromPriceBdt" is the
 * lowest live listing price in that part category on 29 Nov 2026 — the
 * pages label it as a snapshot and link to the live shop for today's price.
 * Article slugs are existing posts in src/content/blog.ts.
 */
export interface GuideIssue {
  id: string;
  photo: string;
  photoAltKey: TKey;
  shopQuery: string;
  articleSlug: string;
  /** Lowest live listing price (BDT) in the matching category, 29 Nov 2026. */
  fromPriceBdt: number;
  titleKey: TKey;
  descKey: TKey;
  symptomsKey: TKey;
  partKey: TKey;
}

export const GUIDE_ISSUES: GuideIssue[] = [
  {
    id: "screen",
    photo: "/products/display.jpg",
    photoAltKey: "guides.screenTitle",
    shopQuery: "Display",
    articleSlug: "samsung-display-price-bangladesh",
    fromPriceBdt: 2200,
    titleKey: "guides.screenTitle",
    descKey: "guides.screenDesc",
    symptomsKey: "guides.screenSymptoms",
    partKey: "guides.screenPart",
  },
  {
    id: "battery",
    photo: "/products/battery.jpg",
    photoAltKey: "guides.batteryTitle",
    shopQuery: "Battery",
    articleSlug: "phone-battery-replacement-bd-guide",
    fromPriceBdt: 1200,
    titleKey: "guides.batteryTitle",
    descKey: "guides.batteryDesc",
    symptomsKey: "guides.batterySymptoms",
    partKey: "guides.batteryPart",
  },
  {
    id: "charging",
    photo: "/products/chargingic.jpg",
    photoAltKey: "guides.chargingTitle",
    shopQuery: "Charging",
    articleSlug: "charging-ic-replacement-guide",
    fromPriceBdt: 650,
    titleKey: "guides.chargingTitle",
    descKey: "guides.chargingDesc",
    symptomsKey: "guides.chargingSymptoms",
    partKey: "guides.chargingPart",
  },
  {
    id: "camera",
    photo: "/products/camera-module.jpg",
    photoAltKey: "guides.cameraTitle",
    shopQuery: "Camera",
    articleSlug: "camera-module-repair-bd",
    fromPriceBdt: 1200,
    titleKey: "guides.cameraTitle",
    descKey: "guides.cameraDesc",
    symptomsKey: "guides.cameraSymptoms",
    partKey: "guides.cameraPart",
  },
  {
    id: "back",
    photo: "/products/back-panel.jpg",
    photoAltKey: "guides.backTitle",
    shopQuery: "Back",
    articleSlug: "back-panel-glass-replacement-bd",
    fromPriceBdt: 900,
    titleKey: "guides.backTitle",
    descKey: "guides.backDesc",
    symptomsKey: "guides.backSymptoms",
    partKey: "guides.backPart",
  },
];

/** The 10 brands with device models in the live catalog (29 Nov 2026). */
export const CATALOG_BRANDS = [
  "Apple",
  "Samsung",
  "Xiaomi",
  "Oppo",
  "Realme",
  "Vivo",
  "Infinix",
  "Symphony",
  "Tecno",
  "Walton",
] as const;
