import { INGREDIENTS_BY_ID } from "./catalogue";
import { HAIR_LENGTH_LABEL, HAIR_TYPE_LABEL, SHAPE_TEXT, STYLES_BY_ID, type HairChoices } from "./hair";
import { PRODUCTS_BY_ID } from "./store";
import {
  BUDGET_LABEL,
  FRAGRANCE_LABEL,
  LENGTH_LABEL,
  SENSITIVITY_LABEL,
  SKIN_TYPE_LABEL,
  INDICATOR_TEXT,
  ROLE_TITLE,
  type Band,
  type IndicatorKind,
  type Preferences,
  type StepRole,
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
  /** What the last scan used for the routine measured. Never the photo. */
  scan: ScanSummary | null;
  plan: CustomPlan | null;
  reminders: Reminders | null;
  hair: HairChoices | null;
}

export interface ScanSummary {
  timestamp: number;
  bands: Partial<Record<IndicatorKind, Band>>;
}

export interface CustomStep {
  id: string;
  role: StepRole | "OTHER";
  name: string;
  productId: string | null;
}

/** A routine the person put together. Kept when they switch back to the suggestion. */
export interface CustomPlan {
  active: boolean;
  am: CustomStep[];
  pm: CustomStep[];
}

/** Email reminder times as HH:MM in the person's time zone; null is off. */
export interface Reminders {
  am: string | null;
  pm: string | null;
  tz: string;
}

export const MAX_STEPS = 8;
export const MAX_STEP_NAME = 60;

export const EMPTY_DETAILS: FaceDetails = { birthYear: null, goals: [], avoid: [], scan: null, plan: null, reminders: null, hair: null };
export const MIN_AGE = 18;

/** Age reached this calendar year. */
export const ageFrom = (birthYear: number, now = new Date()) => now.getFullYear() - birthYear;

export function validBirthYear(year: number, now = new Date()): boolean {
  const age = ageFrom(year, now);
  return Number.isInteger(year) && age >= MIN_AGE && age <= 110;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function parseScan(v: unknown): ScanSummary | null {
  if (!isRecord(v) || typeof v.timestamp !== "number" || Number.isNaN(new Date(v.timestamp).getTime()) || !isRecord(v.bands)) return null;
  const bands = Object.entries(v.bands).filter(
    ([k, b]) => Object.hasOwn(INDICATOR_TEXT, k) && (b === "Less" || b === "Some" || b === "More"),
  );
  return { timestamp: v.timestamp, bands: Object.fromEntries(bands) };
}

function parsePlan(v: unknown): CustomPlan | null {
  if (!isRecord(v)) return null;
  const steps = (x: unknown): CustomStep[] =>
    (Array.isArray(x) ? x : [])
      .filter(isRecord)
      .filter((s) => typeof s.id === "string" && typeof s.name === "string" && s.name.trim() !== "")
      .filter((s) => s.role === "OTHER" || (typeof s.role === "string" && Object.hasOwn(ROLE_TITLE, s.role)))
      .slice(0, MAX_STEPS)
      .map((s) => ({
        id: (s.id as string).slice(0, 40),
        role: s.role as CustomStep["role"],
        name: (s.name as string).trim().slice(0, MAX_STEP_NAME),
        productId: typeof s.productId === "string" && Object.hasOwn(PRODUCTS_BY_ID, s.productId) ? s.productId : null,
      }));
  const am = steps(v.am);
  const pm = steps(v.pm);
  return am.length && pm.length ? { active: v.active === true, am, pm } : null;
}

function parseReminders(v: unknown): Reminders | null {
  if (!isRecord(v) || typeof v.tz !== "string") return null;
  try {
    new Intl.DateTimeFormat("en", { timeZone: v.tz });
  } catch {
    return null;
  }
  const time = (t: unknown) => (typeof t === "string" && /^([01]\d|2[0-3]):[03]0$/.test(t) ? t : null);
  const am = time(v.am);
  const pm = time(v.pm);
  return am || pm ? { am, pm, tz: v.tz } : null;
}

function parseHair(v: unknown): HairChoices | null {
  if (!isRecord(v) || typeof v.shape !== "string" || !Object.hasOwn(SHAPE_TEXT, v.shape)) return null;
  const known = <T extends string>(x: unknown, labels: Record<T, string>) => (typeof x === "string" && Object.hasOwn(labels, x) ? (x as T) : null);
  return {
    shape: v.shape as HairChoices["shape"],
    type: known(v.type, HAIR_TYPE_LABEL),
    length: known(v.length, HAIR_LENGTH_LABEL),
    saved: [...new Set(Array.isArray(v.saved) ? v.saved : [])].filter((id): id is string => typeof id === "string" && Object.hasOwn(STYLES_BY_ID, id)),
  };
}

/** Stored or imported data is checked field by field; anything unknown is dropped. */
export function parseDetails(v: unknown): FaceDetails | null {
  if (!isRecord(v)) return null;
  const strings = (x: unknown) => (Array.isArray(x) ? [...new Set(x.filter((i): i is string => typeof i === "string"))] : []);
  return {
    birthYear: typeof v.birthYear === "number" && validBirthYear(v.birthYear) ? v.birthYear : null,
    goals: strings(v.goals).filter((g): g is Goal => Object.hasOwn(GOAL_LABEL, g)),
    avoid: strings(v.avoid).filter((i) => Object.hasOwn(INGREDIENTS_BY_ID, i)),
    scan: parseScan(v.scan),
    plan: parsePlan(v.plan),
    reminders: parseReminders(v.reminders),
    hair: parseHair(v.hair),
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
