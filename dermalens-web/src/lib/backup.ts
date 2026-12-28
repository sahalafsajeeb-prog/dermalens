import {
  BUDGET_LABEL,
  FRAGRANCE_LABEL,
  LENGTH_LABEL,
  SENSITIVITY_LABEL,
  SKIN_TYPE_LABEL,
  type HistoryEntry,
  type Preferences,
} from "./types";

// A backup is a plain JSON file the user keeps. It holds answers and text summaries, never photos.

export interface Backup {
  preferences: Preferences | null;
  history: HistoryEntry[];
}

export function serialiseBackup(b: Backup): string {
  return JSON.stringify({ app: "dermalens", version: 1, ...b }, null, 2);
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

function parsePreferences(v: unknown): Preferences | null {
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

function isEntry(v: unknown): v is HistoryEntry {
  return (
    isRecord(v) &&
    typeof v.id === "string" &&
    typeof v.timestamp === "number" &&
    !Number.isNaN(new Date(v.timestamp).getTime()) &&
    typeof v.qualityStatus === "string" &&
    typeof v.algorithmVersion === "string" &&
    isStrings(v.indicators) &&
    isStrings(v.limitations)
  );
}

/** Null when the file isn't a DermaLens backup. */
export function parseBackup(text: string): Backup | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(raw) || raw.app !== "dermalens" || !Array.isArray(raw.history)) return null;
  return { preferences: parsePreferences(raw.preferences), history: raw.history.filter(isEntry) };
}
