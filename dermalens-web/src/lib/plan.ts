import { CATEGORIES, INGREDIENTS_BY_ID } from "./catalogue";
import { estimateSkinType } from "./analysis/report";
import type { CustomStep, FaceDetails, Focus, ScanSummary } from "./details";
import { generateRoutine } from "./routine";
import { activesInName, activesInProduct } from "./shelf";
import { PRODUCTS_BY_ID } from "./store";
import {
  DEFAULT_PREFERENCES,
  INDICATOR_TEXT,
  type AnalysisResult,
  type Band,
  type HistoryEntry,
  type IndicatorKind,
  type Preferences,
  type Routine,
  type RoutineStep,
} from "./types";

// Builds the routine shown in the app and in reminder emails, so both always agree.
// Answers come first. A saved scan can only add an optional serum or a tip inside those answers.

const KINDS = Object.keys(INDICATOR_TEXT) as IndicatorKind[];

export function summariseScan(result: AnalysisResult, timestamp = Date.now()): ScanSummary {
  const bands: ScanSummary["bands"] = {};
  for (const i of result.indicators) if (i.available) bands[i.kind] = i.band;
  const skinType = estimateSkinType(result)?.type;
  return { timestamp, bands, ...(skinType ? { skinType } : {}) };
}

/** Saved summaries are plain text ("Shine: Some (4.1% …)"), so the bands are read back from it. */
function scanFromEntry(e: HistoryEntry): ScanSummary {
  const bands: ScanSummary["bands"] = {};
  for (const line of e.indicators) {
    const [, title, band] = /^(.+?): (Less|Some|More) \(/.exec(line) ?? [];
    const kind = KINDS.find((k) => INDICATOR_TEXT[k].title === title || INDICATOR_TEXT[k].was === title);
    if (kind && band) bands[kind] = band as Band;
  }
  return { timestamp: e.timestamp, bands };
}

/** The newest scan we know about: one used for the routine, or a saved summary. */
export function latestScan(details: FaceDetails, history: HistoryEntry[]): ScanSummary | null {
  const entry = history.reduce<HistoryEntry | null>((a, b) => (!a || b.timestamp > a.timestamp ? b : a), null);
  const saved = entry ? scanFromEntry(entry) : null;
  if (!saved) return details.scan;
  return details.scan && details.scan.timestamp >= saved.timestamp ? details.scan : saved;
}

export const noticedIn = (scan: ScanSummary) => KINDS.filter((k) => scan.bands[k] && scan.bands[k] !== "Less");

/** Answers changed to fit one concern. Anything more careful in the person's own answers stays. */
function focused(p: Preferences, focus: Focus): Preferences {
  switch (focus) {
    case "ACNE":
      return { ...p, skinType: p.skinType === "NOT_SURE" ? "OILY" : p.skinType, routineLength: "STANDARD" };
    case "DRY":
      return { ...p, skinType: "DRY", routineLength: "STANDARD" };
    case "OILY":
      return { ...p, skinType: "OILY" };
    case "SENSITIVE":
      return { ...p, sensitivity: "VERY", fragrance: "FRAGRANCE_FREE", routineLength: "MINIMAL" };
  }
}

const FOCUS_NOTES: Record<Focus, string[]> = {
  ACNE: [
    "For acne-prone skin, look for products labelled non-comedogenic or oil-free, and don't pick or scrub.",
    "Spots that are painful, leave marks or don't settle need a pharmacist or doctor, not more products.",
  ],
  DRY: ["For dry skin, keep washes short and lukewarm, and moisturise while skin is slightly damp."],
  OILY: ["For oily skin, still moisturise. Washing more than twice a day can irritate skin."],
  SENSITIVE: ["For sensitive skin, fewer products is better. Serums and fragrance are left out of this routine."],
};

/** The concern that stands out in the answers, then in the scan. Only ever a suggestion to pick it. */
export function likelyFocus(p: Preferences | null, scan: ScanSummary | null): Focus | null {
  const saw = (k: IndicatorKind) => scan?.bands[k] === "Some" || scan?.bands[k] === "More";
  if (p?.sensitivity === "VERY") return "SENSITIVE";
  if (saw("BLEMISHES")) return "ACNE";
  const type = p && p.skinType !== "NOT_SURE" ? p.skinType : scan?.skinType;
  if (type === "DRY") return "DRY";
  if (type === "OILY") return "OILY";
  return scan?.bands.REDNESS_LIKE === "More" ? "SENSITIVE" : null;
}

export function suggestRoutine(answers: Preferences | null, details: FaceDetails, scan: ScanSummary | null): Routine {
  let prefs = answers ?? DEFAULT_PREFERENCES;
  // What the person says always beats the estimate.
  if (prefs.skinType === "NOT_SURE" && scan?.skinType) prefs = { ...prefs, skinType: scan.skinType };
  if (details.focus) prefs = focused(prefs, details.focus);
  const preferences = answers || details.focus ? prefs : null;
  const suitable = CATEGORIES.filter((c) => !c.ingredientIds.some((i) => details.avoid.includes(i)));
  let made = generateRoutine(prefs, suitable);
  if (scan) made = applyScan(made, generateRoutine({ ...prefs, routineLength: "STANDARD" }, suitable), scan, preferences);

  if (details.focus) made = { ...made, cautions: [...FOCUS_NOTES[details.focus], ...made.cautions] };
  if (!details.avoid.length) return made;
  const names = details.avoid.map((i) => INGREDIENTS_BY_ID[i]?.name ?? i).join(", ");
  const extra = [`You asked to avoid ${names}, so product types that typically contain them are left out. Formulas vary, so always check the label.`];
  if (!made.morning.some((s) => s.role === "SUNSCREEN" && s.category)) {
    extra.push(
      "Every sunscreen type in our list contains something you avoid. Sunscreen still matters, so ask a pharmacist which one could suit you.",
    );
  }
  return { ...made, cautions: [...extra, ...made.cautions] };
}

function applyScan(base: Routine, longer: Routine, scan: ScanSummary, answers: Preferences | null): Routine {
  const saw = (k: IndicatorKind) => scan.bands[k] === "Some" || scan.bands[k] === "More";
  const tone = saw("SPOT_LIKE_CONTRAST");
  const texture = saw("TEXTURE") || saw("FINE_LINES");
  // Someone who chose the fewest steps keeps the fewest steps.
  const mayAdd = answers?.routineLength !== "MINIMAL";
  let { morning, evening } = base;
  const cautions = [...base.cautions];

  const insert = (list: RoutineStep[], step: RoutineStep | undefined) => {
    if (!step?.category || list.some((s) => s.role === step.role)) return list;
    const at = list.findIndex((s) => s.role === "MOISTURISER");
    return [...list.slice(0, at), step, ...list.slice(at)];
  };
  if (mayAdd && texture)
    morning = insert(
      morning,
      longer.morning.find((s) => s.role === "HYDRATING_SERUM"),
    );
  if (saw("REDNESS_LIKE")) {
    // Fewer things that can sting while a redness-leaning difference shows up.
    if (evening.some((s) => s.role === "TREATMENT_SERUM")) {
      evening = evening.filter((s) => s.role !== "TREATMENT_SERUM");
      cautions.unshift("Your scan measured some redness, so the optional niacinamide serum is left out for now.");
    }
  } else if (mayAdd && tone) {
    evening = insert(
      evening,
      longer.evening.find((s) => s.role === "TREATMENT_SERUM"),
    );
  }

  const tip = (s: RoutineStep): string | undefined => {
    switch (s.role) {
      case "CLEANSER":
        return saw("REDNESS_LIKE")
          ? "Some redness was measured: use lukewarm water and no scrubbing."
          : saw("SHINE")
            ? "Shine was measured: a gel or light foam can feel fresher."
            : saw("BLEMISHES")
              ? "Small reddish spots were measured: cleanse gently and don't pick at them."
              : undefined;
      case "MOISTURISER":
        return saw("REDNESS_LIKE")
          ? "Some redness was measured: pick a plain, fragrance-free one."
          : saw("SHINE")
            ? "Shine was measured: choose a light gel or lotion."
            : texture
              ? "Texture or fine lines were measured: apply it while skin is slightly damp."
              : undefined;
      case "SUNSCREEN":
        return tone ? "Darker marks were measured: daily sunscreen helps keep tone looking even." : undefined;
      case "HYDRATING_SERUM":
        return texture ? "Texture or fine lines were measured, and hydrated skin tends to look smoother." : undefined;
      case "TREATMENT_SERUM":
        return tone ? "Darker marks were measured, and niacinamide is commonly used for a more even look." : undefined;
      default:
        return undefined;
    }
  };
  const finish = (list: RoutineStep[]) => list.map((s, i) => ({ ...s, number: i + 1, fromScan: tip(s) }));
  return { ...base, morning: finish(morning), evening: finish(evening), cautions };
}

/** The person's own routine as ordinary steps, or the suggestion when they aren't using one. */
export function routineInUse(suggested: Routine, details: FaceDetails): Routine {
  const plan = details.plan;
  if (!plan?.active) return suggested;
  const toSteps = (steps: CustomStep[]): RoutineStep[] =>
    steps.map((s, i) => {
      const mine = details.shelf.find((x) => x.id === s.shelfId);
      const product = s.productId ? PRODUCTS_BY_ID[s.productId] : null;
      const actives = [...activesInName(s.name), ...(mine?.actives ?? []), ...(product ? activesInProduct(product.id) : [])];
      return {
        id: s.id,
        number: i + 1,
        role: s.role,
        title: s.name,
        category: null,
        reason: "",
        ingredientIds: product?.ingredientIds ?? [],
        productId: product?.id ?? mine?.productId ?? undefined,
        productName: mine
          ? `${mine.name}${mine.patch === "passed" ? "" : " (patch test first)"}`
          : product
            ? `${product.brand} ${product.name}`
            : undefined,
        shelfId: mine?.id,
        actives: [...new Set(actives)],
        custom: true,
      };
    });
  return { ...suggested, morning: toSteps(plan.am), evening: toSteps(plan.pm) };
}
