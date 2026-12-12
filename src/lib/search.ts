import { displayModelName } from "./display";

/**
 * Synonym-aware, partial-word search for the shop, the seller shop and the
 * catalog. Every query token must match (AND); a token matches when it or
 * one of its synonyms appears as a partial word in the text (OR).
 *
 * "iPhone 11 screen" therefore finds "iPhone 11 LCD Display Assembly":
 * iphone + 11 match literally, screen matches via the display synonym group.
 */

const SYNONYM_GROUPS: string[][] = [
  ["screen", "display", "lcd", "oled", "panel", "glass", "touch"],
  ["battery", "cell"],
  ["charger", "adapter"],
  ["charging", "charge", "port"],
  ["cable", "wire", "cord", "flex", "ribbon"],
  ["back", "backpanel", "cover", "housing", "frame", "body"],
  ["camera", "lens"],
  ["board", "motherboard", "pcb"],
  ["speaker", "buzzer", "ringer"],
  ["mic", "microphone"],
  ["button", "key"],
  ["sim", "tray"],
  ["fingerprint", "sensor"],
  ["vibrator", "motor"],
  ["ic", "chip"],
];

function tokenize(text: string): string[] {
  return (text ?? "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

function groupFor(token: string): string[] {
  return SYNONYM_GROUPS.find((g) => g.includes(token)) ?? [token];
}

/** True when every token of the query (or one of its synonyms) matches the haystack. */
export function matchesSearch(query: string, haystack: string): boolean {
  const tokens = tokenize(query);
  if (tokens.length === 0) return true;
  const hay = (haystack ?? "").toLowerCase();
  const hayNoSpace = hay.replace(/[^a-z0-9]/g, "");
  return tokens.every((token) =>
    groupFor(token).some((word) => hay.includes(word) || hayNoSpace.includes(word)),
  );
}

const PART_TYPE_GROUPS: { query: string[]; title: string[]; penalise: string[] }[] = [
  { query: ["screen","display","lcd","oled"], title: ["display","lcd","oled","screen","assembly"], penalise: ["housing","rear","back","tempered","protector","glass only"] },
  { query: ["battery"], title: ["battery","cell"], penalise: ["case","cover","charger"] },
  { query: ["charging","port"], title: ["charging","port","connector"], penalise: ["cable","adapter","charger"] },
  { query: ["camera"], title: ["camera","lens","module"], penalise: ["glass","protector","cover"] },
  { query: ["housing","back","cover"], title: ["housing","back","panel","cover"], penalise: ["display","lcd","oled"] },
];

/** Relevance score: exact title tokens and the requested part type rank first. */
export function searchScore(query: string, title: string): number {
  const q = tokenize(query); const hay = (title ?? "").toLowerCase();
  const titleTokens = new Set(tokenize(title));
  let score = 0;
  for (const token of q) {
    if (titleTokens.has(token)) score += 10;
    else if (groupFor(token).some((w) => titleTokens.has(w))) score += 4;
    else if (hay.includes(token)) score += 2;
  }
  for (const g of PART_TYPE_GROUPS) {
    if (!g.query.some((w) => q.includes(w))) continue;
    if (g.title.some((w) => titleTokens.has(w))) score += 30;
    if (g.penalise.some((w) => hay.includes(w)) && !g.query.some((w) => hay.includes(w) && q.includes(w) && ["housing","back","cover","glass"].includes(w))) score -= 25;
  }
  if (q.length && hay.startsWith(q.join(" "))) score += 5;
  return score;
}

export function rankBySearch<T>(query: string, items: T[], titleOf: (item: T) => string): T[] {
  if (!query.trim()) return items;
  return [...items].sort((a, b) => searchScore(query, titleOf(b)) - searchScore(query, titleOf(a)));
}

/** Same matching for a device model (brand + model name). */
export function matchesModel(query: string, brand: string, modelName: string): boolean {
  return matchesSearch(query, `${brand} ${modelName} ${displayModelName(brand, modelName)}`);
}
