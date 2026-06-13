export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  date: string; // ISO
  readMin: number;
  tags: string[];
  /** Markdown-ish body. Rendered as paragraphs / H2 / lists. */
  body: string;
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "iphone-screen-price-bangladesh-2026",
    title: "iPhone Screen Replacement Price in Bangladesh (2026 Guide)",
    description:
      "Up-to-date wholesale and retail prices for iPhone OLED and LCD screens in Bangladesh. Original vs copy, where to source, and how to avoid getting overcharged.",
    date: "2026-06-01",
    readMin: 7,
    tags: ["iPhone", "Pricing", "Screens"],
    body: `
## Why iPhone screen prices swing so much in Dhaka

The Patuatuli wholesale strip and the Bashundhara City retail stalls quote wildly different numbers for the same part. The gap is mostly grade — Original (pulled from genuine devices), OEM hard OLED, soft OLED, and incell LCD all get called "original" by someone.

## Indicative wholesale ranges (June 2026)

- iPhone 11 incell LCD: BDT 2,800–3,400
- iPhone 12 hard OLED: BDT 6,200–7,500
- iPhone 13 soft OLED: BDT 9,500–11,500
- iPhone 14 Pro original pulled: BDT 22,000–27,000
- iPhone 15 OEM hard OLED: BDT 13,500–16,000

These are sourcing-network prices for shops buying 5+ units a week. Walk-in retail typically adds 25–40%.

## How to avoid getting burned

1. Always ask for the panel grade in writing before payment.
2. Test True Tone, brightness, and Face ID before sealing.
3. Buy from suppliers with a return window on DOA panels — Telecom.bd verified suppliers default to 24-hour DOA.

## Sourcing it through Telecom.bd

Post the exact model and grade. Verified suppliers in Patuatuli, Motijheel, and Multiplan respond with quotes and ETA, usually within 12 minutes.
    `,
  },
  {
    slug: "samsung-amoled-vs-tft-bangladesh",
    title: "Samsung AMOLED vs TFT Replacement: What Repair Shops Should Quote",
    description:
      "AMOLED, Incell, and TFT replacements for Samsung A and M series compared on price, color accuracy, durability, and what to tell customers in Bangladesh.",
    date: "2026-05-28",
    readMin: 6,
    tags: ["Samsung", "Screens", "Repair Guide"],
    body: `
## The three grades you'll actually see

Customers ask for "original Samsung display" — what's on the market is rarely that. You're really choosing between Service Pack AMOLED, aftermarket OLED, and TFT/Incell.

## Quick comparison

- **Service Pack AMOLED** — true Samsung panel + frame. Best color, supports Always-On Display. 2.5–3× the cost of TFT.
- **Aftermarket OLED** — close color match, no AOD on some models, half the price of service pack.
- **TFT/Incell** — washed-out blacks, no fingerprint sensor on under-display models, cheapest.

## What to tell the customer

Be explicit. Note on the job ticket: panel type, whether fingerprint will work, and AOD support. Refusing to write it down is how shops end up eating returns.

## Sourcing tip

Galaxy A54, A34, and M14 are the highest-volume requests on Telecom.bd. Suppliers who stock these in service pack grade quote within 8 minutes on average.
    `,
  },
  {
    slug: "phone-battery-replacement-bd-guide",
    title: "Phone Battery Replacement in Bangladesh: Grades, Pricing, and Safety",
    description:
      "How to source phone batteries in Bangladesh without selling a swelling pack to your customer. Original, OEM, and copy grades explained.",
    date: "2026-05-22",
    readMin: 6,
    tags: ["Batteries", "Safety", "Sourcing"],
    body: `
## The market is flooded with "original" batteries

Most "original" batteries sold in BD are A-grade OEM at best. True pulls from working devices exist but are rare and expensive.

## Grades, in plain language

- **Pull / Genuine** — taken from a working phone. Best cycle life. Limited supply.
- **OEM A-grade** — cells from the same fab Apple/Samsung use, assembled aftermarket. Solid choice.
- **Copy** — generic cells. Cheap, but swelling within 4–6 months is common.

## Safety checks before installing

1. Check the date code on the cell — anything older than 18 months is risky.
2. Inspect for bulging or wrinkled wrap.
3. Calibrate by full discharge → full charge cycle once installed.

## Volume sourcing

Telecom.bd suppliers stock A-grade for iPhone 11–15 and Galaxy A/M series at near-wholesale even for 5–10 unit orders.
    `,
  },
  {
    slug: "charging-ic-replacement-guide",
    title: "Charging IC Replacement: When to Reball and When to Swap the Board",
    description:
      "Diagnosing charging IC failures on iPhone and Android. Reball, replace, or board-swap — what's profitable and what to refuse.",
    date: "2026-05-15",
    readMin: 8,
    tags: ["Microsoldering", "Charging IC", "Repair Guide"],
    body: `
## Symptoms that point to the charging IC

- Phone charges only when off
- Heats up at the connector, won't pass 5%
- Detects charger but no current draw
- Tristar / Hydra error codes on iPhone

## When to reball

If the IC tests good on a programmer but solder joints look cold or oxidized — reball. About 30 minutes with a decent hot air station and you're done.

## When to swap

Tristar 1612A1 on iPhone X–11 series fails closed often. Don't waste reflow attempts — replace it. Tigris on iPhone 12+ is more forgiving; reball first.

## When to refuse

Lightning connector burned through to the board, with visible copper damage on the BTB lines. Quote board-level rework or send to a specialist.

## Sourcing ICs

Tristar, Tigris, and Hydra are all on Telecom.bd. Request "tested" grade — cheaper batches are pulled from boards with unknown failure history.
    `,
  },
  {
    slug: "xiaomi-redmi-parts-sourcing-bd",
    title: "Sourcing Xiaomi and Redmi Parts in Bangladesh: 2026 Reality Check",
    description:
      "Where Xiaomi screens, batteries, and back panels actually come from in BD, what's worth stocking, and what to source on demand.",
    date: "2026-05-08",
    readMin: 5,
    tags: ["Xiaomi", "Sourcing", "Inventory"],
    body: `
## Xiaomi is the volume play

Redmi Note 12, Note 13, and Poco X5 are the highest-volume Android repairs in Bangladesh — outpacing Samsung in many districts.

## What to stock

- Redmi Note 12/13 incell LCD — turns over weekly
- Poco X5 OLED — high margin, lower volume
- Note 12 Pro back panel — frequent drop damage

## What to source on demand

Anything Mi flagship (Mi 11 Ultra, 13 Pro) — too expensive to sit on. Post the request on Telecom.bd and quotes arrive from Patuatuli within 10 minutes.

## The clone screen problem

Cheap aftermarket Xiaomi panels often skip the gyroscope flex grounding, leading to ghost touches. Pay 10% more for the IPS variant with the metal back plate.
    `,
  },
  {
    slug: "back-panel-glass-replacement-bd",
    title: "Back Panel Glass Replacement: Heat, Pry, or Laser?",
    description:
      "Three methods to remove cracked back glass on iPhone and Samsung. Time, cost, and customer pricing for repair shops in Bangladesh.",
    date: "2026-04-30",
    readMin: 6,
    tags: ["Back Panels", "Repair Technique"],
    body: `
## Method 1: Heat gun + pry

Cheapest, slowest. 45–90 minutes per device. High risk of cracking the camera lens on iPhone 11+.

## Method 2: Laser machine

15 minutes per device. Clean cut, no heat damage. BDT 350,000–500,000 capital cost, profitable only above 30 jobs/week.

## Method 3: Pre-installed frame + back

For Samsung and Xiaomi, buy the back already adhered to a new mid-frame. Swap the whole assembly. Faster than heat-pry, no laser needed.

## Customer pricing in Dhaka

- iPhone 11–13 back glass: BDT 2,500–4,000 retail
- iPhone 14–15 back glass: BDT 5,500–9,000 retail
- Samsung S series: BDT 2,800–5,500

## Sourcing back glass

Telecom.bd lists OEM cut glass by model with adhesive included. Same-day in Dhaka for the common models.
    `,
  },
  {
    slug: "camera-module-repair-bd",
    title: "Phone Camera Module Repair: What Actually Fails and What to Replace",
    description:
      "Diagnosing rear and front camera failures on iPhone and Samsung. When to replace the module, when it's the flex, and when it's software.",
    date: "2026-04-22",
    readMin: 6,
    tags: ["Cameras", "Diagnostics"],
    body: `
## Most "camera failures" are not the sensor

Before quoting a module swap, rule out:

1. **Software** — restart, clear cache, check for permissions.
2. **Lens damage** — cracked outer lens scatters light. Replace the lens, not the module.
3. **Flex cable** — bent or torn flex from a previous repair.

## Common module failures

- iPhone 13 Pro wide camera: jitter, ultrawide stuck at 1×. Module swap fixes it.
- Samsung S22 main: pink tint on edges. Always module.
- Front camera on most devices fails closed (black image). Usually flex, sometimes module.

## OIS calibration

iPhone 12 Pro+ needs OIS recalibration after module swap or pictures look soft. Free tools exist; budget 15 minutes per device.

## Sourcing

Telecom.bd suppliers carry tested modules with serial number stickers — important for True Tone preservation on iPhone.
    `,
  },
  {
    slug: "motherboard-repair-vs-replace-bd",
    title: "Motherboard Repair vs Replace: Decision Framework for BD Shops",
    description:
      "When to attempt board-level repair, when to swap the logic board, and when to send the customer to a specialist.",
    date: "2026-04-15",
    readMin: 7,
    tags: ["Motherboards", "Microsoldering", "Business"],
    body: `
## The 30-minute rule

If diagnosis takes longer than 30 minutes without a clear next step, you're losing money. Send it to a specialist and take a referral cut.

## What's worth attempting in-shop

- Charging IC, USB IC swaps
- Audio IC (Apple's notorious 338S00105)
- Backlight circuit
- Display IC reballing

## What to refuse without a microscope and reflow station

- CPU reballing
- NAND swaps with data preservation
- Liquid-damaged boards with corrosion under shields

## The economics

Specialist board work in Dhaka: BDT 3,500–15,000 per job. As a referrer you typically get 10–15%. Worth more than chasing it yourself unless you do 20+ board jobs a month.

## Parts you'll need

Telecom.bd lists Tristar, Tigris, audio ICs, and backlight diodes in tested grades. Add a programmer (Easy JTAG / Octoplus) and you cover 80% of in-shop board work.
    `,
  },
  {
    slug: "bkash-nagad-for-repair-shops",
    title: "Accepting bKash and Nagad for Repair Shops: Fees, Limits, and Best Practices",
    description:
      "How to accept mobile money for parts and repairs in Bangladesh. Personal vs merchant accounts, settlement, and dispute handling.",
    date: "2026-04-08",
    readMin: 5,
    tags: ["Payments", "Business"],
    body: `
## Personal account is costing you

Many shops still accept payment to a personal bKash number. Cash-out fee (1.85%) eats your margin and BKB / NBR scrutiny is rising.

## Switch to merchant

- bKash Merchant: 1.4% fee, instant settlement, proper invoice trail.
- Nagad Uddokta: 1.5% fee, similar terms.
- Rocket: lower volume, skip unless your customers ask.

## Daily limits to plan around

Personal: BDT 30,000 receive / day. Merchant: effectively unlimited for verified accounts.

## Dispute handling

Always send the parts request screenshot from Telecom.bd as a receipt. Reduces chargeback disputes — customers know what they paid for.

## Cash on delivery

Still the default for parts above BDT 8,000. Telecom.bd suppliers default to COD for first-time buyers; bKash advance for repeat orders.
    `,
  },
  {
    slug: "telecombd-vs-patuatuli-comparison",
    title: "Telecom.bd vs Sourcing Directly from Patuatuli: An Honest Comparison",
    description:
      "Why repair shops still go to Patuatuli, what they lose to fuel and time, and where an on-demand sourcing network actually wins.",
    date: "2026-04-01",
    readMin: 6,
    tags: ["Business", "Sourcing", "Platform"],
    body: `
## What Patuatuli gives you

- Bargaining power if you buy 50+ units
- Same-day pickup, no delivery wait
- Relationships built over years

## What it costs

- 2–4 hours per trip including traffic
- BDT 400–800 fuel + parking + lunch
- Opportunity cost: 3–5 repair jobs you didn't bill

## What Telecom.bd changes

For 1–10 unit orders, on-demand sourcing wins on total cost. Quote in 12 minutes, delivered to your shop in 2–4 hours for Dhaka, next-day outside.

## When to still go in person

- Bulk orders 50+ units
- Negotiating a new supplier relationship
- Inspecting a rare flagship part before paying

## The hybrid play

Most efficient shops use Telecom.bd for daily fulfillment and a monthly Patuatuli trip for bulk staples. Don't burn a day a week on errands.
    `,
  },
];
