import { INGREDIENTS_BY_ID } from "./catalogue";
import {
  BUDGET_LABEL,
  FRAGRANCE_LABEL,
  LENGTH_LABEL,
  SENSITIVITY_LABEL,
  SKIN_TYPE_LABEL,
  type Preferences,
} from "./types";

// Details a person types in themselves. Nothing here is ever guessed from a photo.

export type Goal = "DRYNESS" | "SHINE" | "UNEVEN_TONE" | "DULLNESS" | "PORES" | "FINE_LINES";

export const GOAL_LABEL: Record<Goal, string> = {
  DRYNESS: "Dryness",
  SHINE: "Shine",
  UNEVEN_TONE: "Uneven-looking tone",
  DULLNESS: "Dullness",
  PORES: "Visible pores",
  FINE_LINES: "Fine lines",
};

export interface FaceDetails {
  birthYear: number | null;
  goals: Goal[];
  /** Ingredient ids to keep out of the routine. */
  avoid: string[];
}

export const EMPTY_DETAILS: FaceDetails = { birthYear: null, goals: [], avoid: [] };
export const MIN_AGE = 18;

/** Age reached this calendar year. */
export const ageFrom = (birthYear: number, now = new Date()) => now.getFullYear() - birthYear;

export function validBirthYear(year: number, now = new Date()): boolean {
  const age = ageFrom(year, now);
  return Number.isInteger(year) && age >= MIN_AGE && age <= 110;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Stored or imported data is checked field by field; anything unknown is dropped. */
export function parseDetails(v: unknown): FaceDetails | null {
  if (!isRecord(v)) return null;
  const strings = (x: unknown) => (Array.isArray(x) ? [...new Set(x.filter((i): i is string => typeof i === "string"))] : []);
  return {
    birthYear: typeof v.birthYear === "number" && validBirthYear(v.birthYear) ? v.birthYear : null,
    goals: strings(v.goals).filter((g): g is Goal => Object.hasOwn(GOAL_LABEL, g)),
    avoid: strings(v.avoid).filter((i) => Object.hasOwn(INGREDIENTS_BY_ID, i)),
  };
}

export function parsePreferences(v: unknown): Preferences | null {
  if (!isRecord(v)) return null;
  const allowed: Record<keyof Preferences, Record<string, string>> = {
    skinType: SKIN_TYPE_LABEL,
    sensitivity: SENSITIVITY_LABEL,
    fragrance: FRAGRANCE_LABEL,
    budget: BUDGET_LABEL,
    routineLength: LENGTH_LABEL,
  };
  const keys = Object.keys(allowed) as (keyof Preferences)[];
  if (!keys.every((k) => typeof v[k] === "string" && Object.hasOwn(allowed[k], v[k] as string))) return null;
  return Object.fromEntries(keys.map((k) => [k, v[k]])) as unknown as Preferences;
}
