// Turns one analysis into the report: scores, zones, skin type and the optional skin age.
// Simple arithmetic on the measurements. Nothing here is trained or validated.

import { INDICATOR_TEXT, bandLabel, type AnalysisResult, type HistoryEntry, type Indicator, type IndicatorKind, type SkinType, type ZoneId } from "../types";
import { ALGORITHM_VERSION, level, levelOf } from "./engine";
import { inside } from "./features";

type Reading = Extract<Indicator, { available: true }>;
export type Scores = Partial<Record<IndicatorKind, number>>;

/** The six readings with a ring, which also make up the overall score. */
export const MAIN: IndicatorKind[] = ["BLEMISHES", "SPOT_LIKE_CONTRAST", "REDNESS_LIKE", "PORES", "TEXTURE", "FINE_LINES"];

export const SHORT: Record<IndicatorKind, string> = {
  BLEMISHES: "Acne-like spots",
  SPOT_LIKE_CONTRAST: "Pigmentation",
  PORES: "Pores",
  TEXTURE: "Texture",
  SHINE: "Oiliness",
  REDNESS_LIKE: "Redness",
  DARK_CIRCLES: "Dark circles",
  FINE_LINES: "Fine lines",
  AREA_DIFFERENCE: "Skin tone",
  LIPS: "Lips",
};

/** Fixed in every theme, because they also sit on the photo. */
export const COLOUR: Record<IndicatorKind, string> = {
  BLEMISHES: "#dd4b5f",
  SPOT_LIKE_CONTRAST: "#3f7fd8",
  PORES: "#2fa37a",
  TEXTURE: "#e39a2d",
  SHINE: "#b9a327",
  REDNESS_LIKE: "#e06fae",
  DARK_CIRCLES: "#2aa3b8",
  FINE_LINES: "#8a5fd0",
  AREA_DIFFERENCE: "#a87352",
  LIPS: "#b8577c",
};

/** 100 when nothing was visible. 67 and up is the low band, 33 and below the high one. */
export const scoreOf = (lv: number) => Math.round(100 * (1 - lv));

export function scoreWord(score: number): string {
  return score >= 85 ? "Excellent" : score >= 67 ? "Good" : score >= 34 ? "Moderate" : "Noticeable";
}

const average = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
const isReading = (i: Indicator): i is Reading => i.available;

/** Scores come from the rounded value that is shown and saved, so a saved result scores the same later. */
function scoreFromText(kind: IndicatorKind, formatted: string): number {
  const [, value, percent] = /^([\d.]+)(%?)/.exec(formatted) ?? [];
  return scoreOf(levelOf(kind, percent ? Number(value) / 100 : Number(value)));
}

export function scoresOf(result: AnalysisResult): Scores {
  return Object.fromEntries(result.indicators.filter(isReading).map((i) => [i.kind, scoreFromText(i.kind, i.formatted)]));
}

/** Average of the rings that could be measured. Null with fewer than three, which would say too little. */
export function overall(scores: Scores): number | null {
  const v = MAIN.map((k) => scores[k]).filter((s) => s !== undefined);
  return v.length >= 3 ? Math.round(average(v)) : null;
}

// ---------------------------------------------------------------- saved summaries

export interface Snapshot {
  id: string;
  timestamp: number;
  scores: Scores;
  overall: number | null;
}

const KINDS = Object.keys(INDICATOR_TEXT) as IndicatorKind[];

/** Summaries are saved as text ("Texture: Some (1.4 L*)"), so scores are worked out again from the value. */
function fromEntry(e: HistoryEntry): Snapshot {
  const scores: Scores = {};
  for (const line of e.indicators) {
    const [, title, formatted] = /^(.+?): (?:Less|Some|More) \((.*)\)$/.exec(line) ?? [];
    const kind = KINDS.find((k) => INDICATOR_TEXT[k].title === title);
    if (kind) scores[kind] = scoreFromText(kind, formatted);
  }
  return { id: e.id, timestamp: e.timestamp, scores, overall: overall(scores) };
}

/** Newest first. Summaries measured with other rules can't be compared, so they are left out. */
export function snapshots(history: HistoryEntry[]): Snapshot[] {
  return history
    .filter((e) => e.algorithmVersion === ALGORITHM_VERSION)
    .map(fromEntry)
    .sort((a, b) => b.timestamp - a.timestamp);
}

// ---------------------------------------------------------------- zones

export interface ZoneReading {
  kind: IndicatorKind;
  level: number;
}

/** What was measured in one area, strongest first. */
export function readingsIn(result: AnalysisResult, zone: ZoneId): ZoneReading[] {
  const out: ZoneReading[] = [];
  const corner = zone.replace("under_eye", "eye_corner");
  // Where the skin itself couldn't be measured, finding no spots says nothing.
  const measured = result.measured.some((m) => m.region.id === zone);
  for (const i of result.indicators) {
    if (!i.available || i.kind === "AREA_DIFFERENCE") continue;
    if (i.kind === "BLEMISHES") {
      const outline = result.zones?.[zone];
      if (!outline || !measured) continue;
      const n = (i.marks ?? []).filter((b) => inside((b.left + b.right) / 2, (b.top + b.bottom) / 2, outline)).length;
      // Two in one area is as noticeable as four across the face.
      out.push({ kind: i.kind, level: level(n, 2, 4) });
      continue;
    }
    const area = i.areas.find((a) => a.region.id === zone || (corner !== zone && a.region.id === corner));
    if (area) out.push({ kind: i.kind, level: area.level });
  }
  return out.sort((a, b) => b.level - a.level);
}

export interface ZoneSummary {
  label: string;
  /** Null when the area wasn't clear enough. */
  score: number | null;
  readings: ZoneReading[];
}

const GROUPS: { label: string; zones: ZoneId[] }[] = [
  { label: "Forehead", zones: ["forehead"] },
  { label: "Nose", zones: ["nose"] },
  { label: "Cheeks", zones: ["cheek_photo_left", "cheek_photo_right"] },
  { label: "Chin", zones: ["chin"] },
  { label: "Under eyes", zones: ["under_eye_left", "under_eye_right"] },
];

export function zoneSummaries(result: AnalysisResult): ZoneSummary[] {
  return GROUPS.map(({ label, zones }) => {
    const all = zones.flatMap((z) => readingsIn(result, z));
    const kinds = [...new Set(all.map((r) => r.kind))];
    const readings = kinds
      .map((kind) => ({ kind, level: average(all.filter((r) => r.kind === kind).map((r) => r.level)) }))
      .sort((a, b) => b.level - a.level);
    return { label, readings, score: readings.length ? scoreOf(average(readings.map((r) => r.level))) : null };
  });
}

/** The strongest readings, for the list of concerns. Ones that were barely there are left out. */
export function concerns(result: AnalysisResult, max = 4): Reading[] {
  return result.indicators
    .filter(isReading)
    .filter((i) => i.band !== "Less" || (MAIN.includes(i.kind) && i.level > 0.15))
    .sort((a, b) => b.level - a.level)
    .slice(0, max);
}

const AREA: [string, string][] = [
  ["forehead", "on your forehead"],
  ["nose", "on your nose"],
  ["cheek", "on your cheeks"],
  ["chin", "on your chin"],
  ["under_eye", "under your eyes"],
  ["eye_corner", "by your eye corners"],
];

/** How a concern is labelled in the list. */
export const severity = (i: Reading) => (i.band === "Less" ? "Mild" : bandLabel(i.kind, i.band));

/** "Most visible on your cheeks and on your nose." Empty when a reading isn't tied to an area. */
export function whereSeen(result: AnalysisResult, i: Reading): string {
  if (i.kind === "AREA_DIFFERENCE" || i.kind === "DARK_CIRCLES") return "";
  const found = AREA.map(([prefix, name]) => {
    const levels =
      i.kind === "BLEMISHES"
        ? (Object.keys(result.zones ?? {}) as ZoneId[])
            .filter((z) => z.startsWith(prefix))
            .map((z) => readingsIn(result, z).find((r) => r.kind === i.kind)?.level ?? 0)
            .filter((l) => l > 0.04)
        : i.areas.filter((a) => a.region.id.startsWith(prefix)).map((a) => a.level);
    return { name, level: levels.length ? Math.max(...levels) : 0 };
  })
    .filter((a) => a.level > 0)
    .sort((a, b) => b.level - a.level);
  if (!found.length) return "";
  const top = found.filter((a) => a.level >= found[0].level * 0.75).slice(0, 2);
  return `Most visible ${top.map((a) => a.name).join(" and ")}.`;
}

// ---------------------------------------------------------------- estimates

export interface SkinTypeEstimate {
  type: Exclude<SkinType, "NOT_SURE">;
  label: string;
  why: string;
}

/** From shine on the forehead, nose and chin against the cheeks. A photo can't measure oil or water. */
export function estimateSkinType(result: AnalysisResult): SkinTypeEstimate | null {
  const shine = result.indicators.find((i) => i.kind === "SHINE");
  const texture = result.indicators.find((i) => i.kind === "TEXTURE");
  if (!shine?.available) return null;
  const shineOn = (cheeks: boolean) => {
    const v = shine.areas.filter((a) => a.region.id.startsWith("cheek") === cheeks).map((a) => a.level);
    // Shine sits in patches down the middle of the face; on the cheeks it should show on both.
    return v.length ? (cheeks ? average(v) : Math.max(...v)) : null;
  };
  const middle = shineOn(false);
  const cheeks = shineOn(true);
  if (middle === null || cheeks === null) return null;
  const shiny = 1 / 3;
  if (middle >= shiny && cheeks >= shiny) return { type: "OILY", label: "Oily", why: "Shine showed on your cheeks as well as the middle of your face." };
  if (middle >= shiny) return { type: "COMBINATION", label: "Combination", why: "Shine showed on your forehead, nose or chin, but not your cheeks." };
  if (cheeks >= shiny) return { type: "COMBINATION", label: "Combination", why: "Shine showed on your cheeks, but not the middle of your face." };
  if (texture?.available && texture.band !== "Less") return { type: "DRY", label: "Dry", why: "There was little shine and some rough-looking texture." };
  return { type: "NORMAL", label: "Normal", why: "There was little shine, and the surface looked fairly smooth." };
}

/**
 * A range from visible lines, texture, marks and under-eye shading. The weights are guesses, not fitted to real
 * ages, so it is only shown on request and always called unreliable.
 */
export function estimateSkinAge(result: AnalysisResult): [number, number] | null {
  const lv = (k: IndicatorKind) => {
    const i = result.indicators.find((x) => x.kind === k);
    return i?.available ? i.level : null;
  };
  const lines = lv("FINE_LINES");
  const texture = lv("TEXTURE");
  if (lines === null || texture === null) return null;
  const parts = [[lines, 0.5], [texture, 0.2], [lv("SPOT_LIKE_CONTRAST"), 0.2], [lv("DARK_CIRCLES"), 0.1]].filter((p): p is [number, number] => p[0] !== null);
  const share = parts.reduce((s, [v, w]) => s + v * w, 0) / parts.reduce((s, [, w]) => s + w, 0);
  const middle = 20 + 45 * share;
  return [Math.max(18, Math.round(middle - 6)), Math.round(middle + 6)];
}

/** One or two sentences that say what the numbers mean. */
export function inWords(result: AnalysisResult): string {
  const readings = result.indicators.filter(isReading).filter((i) => MAIN.includes(i.kind)).sort((a, b) => b.level - a.level);
  if (!readings.length) return "Not enough could be measured in this photo.";
  const noticed = readings.filter((i) => i.band !== "Less").slice(0, 2).map((i) => SHORT[i.kind].toLowerCase());
  if (!noticed.length) return "Nothing stood out strongly in this photo.";
  return `${noticed.join(" and ").replace(/^./, (c) => c.toUpperCase())} stood out most in this photo.`;
}
