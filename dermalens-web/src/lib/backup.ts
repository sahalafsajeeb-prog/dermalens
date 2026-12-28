import { parseDetails, parsePreferences, type FaceDetails } from "./details";
import type { HistoryEntry, Preferences } from "./types";

// A backup is a plain JSON file the user keeps. It holds answers, details and text summaries, never photos.

export interface Backup {
  preferences: Preferences | null;
  details: FaceDetails | null;
  history: HistoryEntry[];
}

export function serialiseBackup(b: Backup): string {
  return JSON.stringify({ app: "dermalens", version: 1, ...b }, null, 2);
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

export function isEntry(v: unknown): v is HistoryEntry {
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
  return {
    preferences: parsePreferences(raw.preferences),
    details: parseDetails(raw.details),
    history: raw.history.filter(isEntry),
  };
}
