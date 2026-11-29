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

/** Same matching for a device model (brand + model name). */
export function matchesModel(query: string, brand: string, modelName: string): boolean {
  return matchesSearch(query, `${brand} ${modelName} ${displayModelName(brand, modelName)}`);
}
