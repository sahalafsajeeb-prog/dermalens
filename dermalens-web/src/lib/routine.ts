import {
  avoidsFragrance,
  ROLE_TITLE,
  type Preferences,
  type ProductCategory,
  type Routine,
  type RoutineStep,
  type StepRole,
} from "./types";

// Explicit rules driven by self-reported answers only. A saved scan is applied afterwards, in plan.ts.
// Same rules as the Android RoutineEngine (rules-1.0).

export const RULE_VERSION = "rules-1.0";

export const CLINICIAN_NOTE =
  "See a doctor, pharmacist or dermatologist for any skin concern that is persistent, changing, painful, bleeding or worrying. DermaLens cannot assess it.";

const HYDRATING_REASON =
  "A light, fragrance-free hydrating serum (for example with glycerin or hyaluronic acid) adds water-binding ingredients under your moisturiser.";
const TREATMENT_REASON =
  "Optional. Niacinamide is a commonly tolerated ingredient used for a more even-looking tone. Introduce it on its own and skip it if it stings.";
const SUNSCREEN_REASON =
  "Daily broad-spectrum SPF 30 or higher helps protect skin from UV exposure. Apply it generously as the last morning step and reapply when you're outdoors.";

const SKIN_TAG: Record<Preferences["skinType"], string | null> = {
  OILY: "oily",
  DRY: "dry",
  COMBINATION: "combination",
  NORMAL: "normal",
  NOT_SURE: null,
};

/** Hard exclusions: a conflicting tag is never recommended (TC-06). */
export function isCompatible(c: ProductCategory, p: Preferences): boolean {
  if (avoidsFragrance(p) && c.preferenceTags.includes("contains-fragrance")) return false;
  if (p.sensitivity === "VERY" && c.preferenceTags.includes("active")) return false;
  return true;
}

function score(c: ProductCategory, p: Preferences): number {
  let s = 0;
  const skin = SKIN_TAG[p.skinType];
  if (skin && c.preferenceTags.includes(skin)) s += 3;
  if (c.preferenceTags.includes(`budget-${p.budget.toLowerCase()}`)) s += 1;
  if (avoidsFragrance(p) && c.preferenceTags.includes("fragrance-free")) s += 2;
  if (p.sensitivity !== "NOT_SENSITIVE" && c.preferenceTags.includes("sensitive-friendly")) s += 2;
  if (p.skinType === "NOT_SURE" && c.preferenceTags.includes("sensitive-friendly")) s += 1;
  return s;
}

function cleanserReason(p: Preferences, morning: boolean): string {
  const base = {
    OILY: "A gentle gel or foaming cleanser lifts excess oil without stripping the skin.",
    DRY: "A cream or lotion cleanser cleans without leaving skin feeling tight.",
    COMBINATION: "A gentle, low-foam cleanser suits areas that feel oily and areas that feel dry.",
    NORMAL: "A gentle cleanser keeps the routine simple and comfortable.",
    NOT_SURE: "A mild, fragrance-free cleanser is a broadly suitable starting point.",
  }[p.skinType];
  return (
    base +
    (morning
      ? " In the morning a quick, gentle cleanse (or a rinse with water) is enough."
      : " In the evening it removes sunscreen, make-up and the day's build-up.")
  );
}

function moisturiserReason(p: Preferences): string {
  switch (p.skinType) {
    case "OILY":
      return "A lightweight gel or lotion adds moisture without feeling heavy.";
    case "DRY":
      return "A richer cream helps reduce the tight, dry feeling and supports the skin barrier.";
    case "COMBINATION":
      return "A light lotion works across both oilier and drier areas.";
    default:
      return "A simple moisturiser helps keep skin comfortable and supports its barrier.";
  }
}

function cautions(p: Preferences): string[] {
  const out = [
    "Patch test each new product: apply a small amount to the inner arm or behind the ear for a few days before using it on your face.",
    "Introduce one new product at a time and wait a week or two before adding another, so you can tell what suits you.",
    "Stop using a product that stings, burns or causes a rash.",
  ];
  if (avoidsFragrance(p)) {
    out.push(
      'You asked for fragrance-free options or reported sensitivity, so categories that typically contain fragrance are left out. Check labels for "parfum" or "fragrance".',
    );
  }
  if (p.sensitivity === "VERY") out.push("Because your skin often reacts, optional active serums are left out of this routine.");
  if (p.skinType === "NOT_SURE") out.push('Your skin type is "Not sure", so the routine uses gentle, broadly suitable categories.');
  out.push(CLINICIAN_NOTE);
  return out;
}

export function generateRoutine(p: Preferences, catalogue: ProductCategory[]): Routine {
  const allowed = catalogue.filter((c) => isCompatible(c, p));
  const pick = (role: StepRole): ProductCategory | null =>
    allowed
      .filter((c) => c.role === role)
      .sort((a, b) => score(b, p) - score(a, p) || Number(a.isSample) - Number(b.isSample) || a.id.localeCompare(b.id))[0] ??
    null;

  const step = (role: StepRole, reason: string): RoutineStep => {
    const category = pick(role);
    return { number: 0, role, title: ROLE_TITLE[role], category, reason, ingredientIds: category?.ingredientIds ?? [] };
  };

  const standard = p.routineLength === "STANDARD";
  const morning: RoutineStep[] = [step("CLEANSER", cleanserReason(p, true))];
  if (standard) {
    // Optional step: left out when the person avoids what these serums contain.
    const h = step("HYDRATING_SERUM", HYDRATING_REASON);
    if (h.category) morning.push(h);
  }
  morning.push(step("MOISTURISER", moisturiserReason(p)), step("SUNSCREEN", SUNSCREEN_REASON));

  const evening: RoutineStep[] = [step("CLEANSER", cleanserReason(p, false))];
  if (standard && p.sensitivity !== "VERY") {
    const t = step("TREATMENT_SERUM", TREATMENT_REASON);
    if (t.category) evening.push(t);
  }
  evening.push(step("MOISTURISER", moisturiserReason(p)));

  const number = (s: RoutineStep[]) => s.map((x, i) => ({ ...x, number: i + 1 }));
  return { morning: number(morning), evening: number(evening), cautions: cautions(p), ruleVersion: RULE_VERSION };
}
