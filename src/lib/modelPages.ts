export interface ModelPage {
  slug: string; brand: string; model: string; component: string;
  grade: "OEM" | "High Copy" | "Copy"; productSlug: string;
}
/** Only brand→model→component→grade combos that exist in the live
 * catalogue (checked 15 Dec 2026, 55 listings, all sample sellers).
 * No page is created for a combo with no listing. */
export const MODEL_PAGES: ModelPage[] = [
  { slug: "apple-iphone-11-display-high-copy", brand: "Apple", model: "iPhone 11", component: "Display", grade: "High Copy", productSlug: "iphone-11-lcd-display-assembly" },
  { slug: "apple-iphone-11-charging-port-high-copy", brand: "Apple", model: "iPhone 11", component: "Charging port", grade: "High Copy", productSlug: "iphone-11-charging-port-flex" },
  { slug: "apple-iphone-13-display-oem", brand: "Apple", model: "iPhone 13", component: "Display", grade: "OEM", productSlug: "iphone-13-oled-display-assembly" },
  { slug: "apple-iphone-13-battery-oem", brand: "Apple", model: "iPhone 13", component: "Battery", grade: "OEM", productSlug: "iphone-13-battery-3240mah" },
  { slug: "samsung-galaxy-a54-display-oem", brand: "Samsung", model: "Galaxy A54", component: "Display", grade: "OEM", productSlug: "galaxy-a54-super-amoled-display" },
  { slug: "samsung-galaxy-a54-battery-oem", brand: "Samsung", model: "Galaxy A54", component: "Battery", grade: "OEM", productSlug: "galaxy-a54-battery-5000mah" },
  { slug: "samsung-galaxy-a12-display-copy", brand: "Samsung", model: "Galaxy A12", component: "Display", grade: "Copy", productSlug: "galaxy-a12-lcd-display" },
  { slug: "xiaomi-redmi-note-10-display-high-copy", brand: "Xiaomi", model: "Redmi Note 10", component: "Display", grade: "High Copy", productSlug: "redmi-note-10-amoled-display" },
  { slug: "xiaomi-redmi-note-10-battery-high-copy", brand: "Xiaomi", model: "Redmi Note 10", component: "Battery", grade: "High Copy", productSlug: "redmi-note-10-battery-5000mah" },
  { slug: "xiaomi-redmi-note-13-charging-port-high-copy", brand: "Xiaomi", model: "Redmi Note 13", component: "Charging port", grade: "High Copy", productSlug: "type-c-charging-port-board-redmi-note-13" },
];
export const GRADE_NOTE: Record<ModelPage["grade"], string> = {
  OEM: "OEM grade as stated by the seller — not an unrestricted authenticity guarantee; evidence is checked per listing.",
  "High Copy": "High Copy is an aftermarket alternative, not an original manufacturer part.",
  Copy: "Copy is a non-original aftermarket alternative, not an original manufacturer part.",
};
