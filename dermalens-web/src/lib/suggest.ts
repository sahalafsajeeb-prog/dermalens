import { PRODUCTS, suitsAnswers, type Product } from "./store";
import { DEFAULT_PREFERENCES, type AnalysisResult, type IndicatorKind, type Preferences, type StepRole } from "./types";

// Turns what was measured into store suggestions. Cosmetic matching only: it never claims a product
// treats anything, and the person's own answers always overrule the photo. The routine doesn't use this.

export interface Suggestion {
  product: Product;
  reason: string;
}

const NEEDS: Record<IndicatorKind, [StepRole, string][]> = {
  SPOT_LIKE_CONTRAST: [
    ["SUNSCREEN", "Spot-like contrast was measured. Daily sunscreen helps stop darker marks looking stronger."],
    ["TREATMENT_SERUM", "Niacinamide is commonly used for a more even-looking tone."],
  ],
  COLOUR_VARIATION: [
    ["SUNSCREEN", "Colour variation was measured. Daily sunscreen helps keep tone looking even."],
    ["TREATMENT_SERUM", "Niacinamide is commonly used for a more even-looking tone."],
  ],
  REDNESS_LIKE: [
    ["MOISTURISER", "A redness-leaning difference was measured. A plain, fragrance-free moisturiser is a gentle choice."],
    ["CLEANSER", "A mild, fragrance-free cleanser is less likely to irritate."],
  ],
  SHINE: [
    ["CLEANSER", "Shine was measured. A light cleanser lifts surface oil without scrubbing."],
    ["MOISTURISER", "A light texture adds moisture without extra shine."],
  ],
  TEXTURE: [
    ["HYDRATING_SERUM", "Fine texture was measured. Hydrated skin tends to look smoother."],
    ["MOISTURISER", "Regular moisturiser helps skin look and feel smoother."],
  ],
  AREA_DIFFERENCE: [["SUNSCREEN", "Your areas differed in colour. Daily sunscreen helps keep tone looking even."]],
};

const BASICS: [StepRole, string][] = [
  ["SUNSCREEN", "A good everyday step for all skin, whatever the photo shows."],
  ["MOISTURISER", "A simple everyday basic."],
  ["CLEANSER", "A gentle everyday basic."],
];

const MAX = 3;

export function suggestProducts(result: AnalysisResult, preferences: Preferences | null, avoid: string[]): Suggestion[] {
  const prefs = preferences ?? DEFAULT_PREFERENCES;
  const found = result.indicators.filter((i) => i.available && i.band !== "Less");
  const has = (k: IndicatorKind) => found.some((i) => i.kind === k);
  const strongestFirst = [...found].sort((a, b) => Number(b.available && b.band === "More") - Number(a.available && a.band === "More"));

  const needs = new Map<StepRole, string>();
  // First need of every observation, then the second ones, then the basics.
  for (const round of [0, 1]) {
    for (const i of strongestFirst) {
      const need = NEEDS[i.kind][round];
      if (need && !needs.has(need[0])) needs.set(need[0], need[1]);
    }
  }
  for (const [role, reason] of BASICS) if (!needs.has(role)) needs.set(role, reason);

  const skin = prefs.skinType === "NOT_SURE" ? null : (prefs.skinType.toLowerCase() as Product["suits"][number]);
  const score = (p: Product) =>
    (skin && p.suits.includes(skin) ? 3 : 0) + // what the person told us counts most
    (has("SHINE") && p.suits.includes("oily") ? 2 : 0) +
    (has("REDNESS_LIKE") && p.fragrance === "none" ? 4 : 0) +
    (p.fragrance === "none" ? 1 : 0);

  const out: Suggestion[] = [];
  for (const [role, reason] of needs) {
    if (out.length === MAX) break;
    const product = PRODUCTS.filter((p) => p.role === role && suitsAnswers(p, prefs, avoid))
      .filter((p) => !has("REDNESS_LIKE") || p.fragrance === "none")
      .sort((a, b) => score(b) - score(a) || a.price - b.price)[0];
    if (product) out.push({ product, reason });
  }
  return out;
}
