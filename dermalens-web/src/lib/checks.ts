import type { CustomPlan, CustomStep } from "./details";
import { ACTIVE_NAME, type Active } from "./shelf";
import type { Preferences, Routine, RoutineStep } from "./types";

// Plain rules that look over a routine: ingredient pairs that often irritate or cancel out, and steps that could go.
// General advice, not reviewed by a clinician. A prescriber's instructions always come first.

export interface Alert {
  id: string;
  title: string;
  body: string;
}

const PAIRS: { pair: [Active, Active]; why: string }[] = [
  { pair: ["RETINOID", "BENZOYL_PEROXIDE"], why: "Together they can irritate skin, and benzoyl peroxide can weaken some retinoids. Use benzoyl peroxide in the morning and the retinoid at night." },
  { pair: ["RETINOID", "AHA"], why: "Both can make skin dry, sore and peel. Use them on different evenings." },
  { pair: ["RETINOID", "BHA"], why: "Both can make skin dry, sore and peel. Use them on different evenings." },
  { pair: ["AHA", "BHA"], why: "Two exfoliating acids at once can be too much. Use one, or different days." },
  { pair: ["VITAMIN_C", "BENZOYL_PEROXIDE"], why: "Benzoyl peroxide can break down vitamin C, so it does less. Use them at different times of day." },
  { pair: ["VITAMIN_C", "RETINOID"], why: "Together they can sting. Vitamin C usually goes in the morning and a retinoid at night." },
  { pair: ["VITAMIN_C", "AHA"], why: "Together they can sting, especially on sensitive skin. Use them at different times of day." },
  { pair: ["VITAMIN_C", "BHA"], why: "Together they can sting, especially on sensitive skin. Use them at different times of day." },
  { pair: ["BENZOYL_PEROXIDE", "AHA"], why: "Both can dry and irritate skin. Use them on different days." },
  { pair: ["BENZOYL_PEROXIDE", "BHA"], why: "Both can dry and irritate skin. Use them on different days." },
];

const sentence = (s: string) => s.replace(/^./, (c) => c.toUpperCase());

export function routineAlerts(routine: Pick<Routine, "morning" | "evening">, preferences: Preferences | null): Alert[] {
  const out: Alert[] = [];
  const has = (steps: RoutineStep[], a: Active) => steps.filter((s) => s.actives?.includes(a));
  for (const [when, steps] of [["morning", routine.morning], ["evening", routine.evening]] as const) {
    for (const { pair: [a, b], why } of PAIRS) {
      if (has(steps, a).length && has(steps, b).length) {
        out.push({ id: `${when}-${a}-${b}`, title: `${sentence(ACTIVE_NAME[a])} and ${ACTIVE_NAME[b]} in the same ${when}`, body: why });
      }
    }
    for (const a of Object.keys(ACTIVE_NAME) as Active[]) {
      if (has(steps, a).length > 1) {
        out.push({ id: `${when}-twice-${a}`, title: `${sentence(ACTIVE_NAME[a])} twice in one ${when}`, body: "Doubling up adds irritation more than results. Keep one of them." });
      }
    }
  }
  const all = [...routine.morning, ...routine.evening];
  if (has(routine.morning, "RETINOID").length) {
    out.push({ id: "retinoid-am", title: "Retinoids are for the evening", body: "Many break down in daylight and make skin burn more easily. Move it to the evening unless you were told otherwise." });
  }
  const sunSensitive = (["RETINOID", "AHA"] as const).some((a) => has(all, a).length);
  if (sunSensitive && !routine.morning.some((s) => s.role === "SUNSCREEN")) {
    out.push({ id: "no-spf", title: "Add a morning sunscreen", body: "Retinoids and AHAs make skin burn more easily, so SPF 30 or higher matters every morning." });
  }
  if (has(all, "RETINOID").length) {
    out.push({ id: "pregnancy", title: "Pregnant, or trying to be?", body: "Don't use retinoids. Ask a doctor or pharmacist what is safe instead." });
  }
  if (preferences && preferences.sensitivity !== "NOT_SENSITIVE" && all.some((s) => s.actives?.length)) {
    out.push({ id: "sensitive", title: "Strong ingredients on sensitive skin", body: "You said products can sting. Start with one or two evenings a week, and ask a pharmacist if you're unsure." });
  }
  return out;
}

// ---------------------------------------------------------------- simplifier

export interface Removal {
  slot: "am" | "pm";
  step: CustomStep;
  why: string;
}

/** More than this in one go is where a routine gets hard to keep up. */
const ENOUGH = 4;

/** Steps that could go, or none when the routine is already simple. Nothing is removed until the person agrees. */
export function stepsToDrop(plan: Pick<CustomPlan, "am" | "pm">, strong: (s: CustomStep) => boolean): Removal[] {
  return (["am", "pm"] as const).flatMap((slot) => {
    const steps = plan[slot];
    const basics = ["CLEANSER", "MOISTURISER", "SUNSCREEN"];
    const repeated = steps.some((s, i) => basics.includes(s.role) && steps.findIndex((x) => x.role === s.role) !== i);
    if (steps.length <= ENOUGH && !repeated) return [];
    // One targeted step is enough: a strong product first, then a treatment serum, then a hydrating one.
    const extras = steps.filter((s) => !basics.includes(s.role));
    const keep = extras.find(strong) ?? extras.find((s) => s.role === "TREATMENT_SERUM") ?? extras.find((s) => s.role === "HYDRATING_SERUM") ?? (extras.length === steps.length ? extras[0] : undefined);
    return steps.flatMap((step, i): Removal[] => {
      if (slot === "pm" && step.role === "SUNSCREEN" && steps.length > 1) return [{ slot, step, why: "Sunscreen isn't needed in the evening." }];
      if (basics.includes(step.role)) {
        return steps.findIndex((s) => s.role === step.role) === i ? [] : [{ slot, step, why: "You already have one of these at this time of day." }];
      }
      return step === keep ? [] : [{ slot, step, why: strong(step) ? "One strong product at a time is easier on skin." : "An optional extra. The basics do most of the work." }];
    });
  });
}
