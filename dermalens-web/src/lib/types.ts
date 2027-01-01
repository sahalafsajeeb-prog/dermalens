// Domain types shared by the analysis pipeline, routine engine and UI.
// Mirrors the Android app (../DermaLens) so both versions behave the same.

import type { Active } from "./shelf";

export type SkinType = "NOT_SURE" | "OILY" | "DRY" | "COMBINATION" | "NORMAL";
export type Sensitivity = "NOT_SENSITIVE" | "SOMEWHAT" | "VERY";
export type Fragrance = "NO_PREFERENCE" | "FRAGRANCE_FREE";
export type Budget = "LOW" | "MEDIUM" | "HIGH";
export type RoutineLength = "MINIMAL" | "STANDARD";

export interface Preferences {
  skinType: SkinType;
  sensitivity: Sensitivity;
  fragrance: Fragrance;
  budget: Budget;
  routineLength: RoutineLength;
}

export const DEFAULT_PREFERENCES: Preferences = {
  skinType: "NOT_SURE",
  sensitivity: "NOT_SENSITIVE",
  fragrance: "NO_PREFERENCE",
  budget: "MEDIUM",
  routineLength: "MINIMAL",
};

export const SKIN_TYPE_LABEL: Record<SkinType, string> = {
  NOT_SURE: "Not sure",
  OILY: "Oily",
  DRY: "Dry",
  COMBINATION: "Combination",
  NORMAL: "Balanced",
};
export const SENSITIVITY_LABEL: Record<Sensitivity, string> = {
  NOT_SENSITIVE: "Rarely reacts to products",
  SOMEWHAT: "Sometimes reacts",
  VERY: "Often reacts",
};
export const FRAGRANCE_LABEL: Record<Fragrance, string> = {
  NO_PREFERENCE: "No preference",
  FRAGRANCE_FREE: "Fragrance-free only",
};
export const BUDGET_LABEL: Record<Budget, string> = {
  LOW: "Budget-friendly",
  MEDIUM: "Mid-range",
  HIGH: "Flexible",
};
export const LENGTH_LABEL: Record<RoutineLength, string> = {
  MINIMAL: "Minimal: fewest steps",
  STANDARD: "Standard: one extra step morning and evening",
};

export function avoidsFragrance(p: Preferences): boolean {
  return p.fragrance === "FRAGRANCE_FREE" || p.sensitivity !== "NOT_SENSITIVE";
}

export function preferenceSummary(p: Preferences): string {
  return [
    SKIN_TYPE_LABEL[p.skinType],
    SENSITIVITY_LABEL[p.sensitivity],
    avoidsFragrance(p) ? "Fragrance-free" : "Fragrance OK",
    BUDGET_LABEL[p.budget],
  ].join(" · ");
}

// ---------------------------------------------------------------- catalogue

export type StepRole = "CLEANSER" | "HYDRATING_SERUM" | "TREATMENT_SERUM" | "MOISTURISER" | "SUNSCREEN";

export const ROLE_TITLE: Record<StepRole, string> = {
  CLEANSER: "Gentle cleanser",
  HYDRATING_SERUM: "Hydrating serum",
  TREATMENT_SERUM: "Niacinamide serum",
  MOISTURISER: "Moisturiser",
  SUNSCREEN: "Broad-spectrum sunscreen, SPF 30+",
};

export interface Ingredient {
  id: string;
  name: string;
  aliases: string[];
  cosmeticPurpose: string;
  cautions: string;
  sourceNote: string;
  isSample: boolean;
}

export interface ProductCategory {
  id: string;
  name: string;
  role: StepRole;
  description: string;
  ingredientIds: string[];
  preferenceTags: string[];
  sourceNote: string;
  isSample: boolean;
}

export interface RoutineStep {
  /** Set on steps the person made; suggested steps are known by their role. */
  id?: string;
  number: number;
  role: StepRole | "OTHER";
  title: string;
  /** Null when the local catalogue has no compatible category: never invented. */
  category: ProductCategory | null;
  reason: string;
  ingredientIds: string[];
  /** Why the last scan matters for this step. */
  fromScan?: string;
  /** Demo store product chosen for a custom step. */
  productId?: string;
  /** The product the person uses for a custom step, from the store or their own list. */
  productName?: string;
  /** The person's own product, from their list. */
  shelfId?: string;
  /** Strong ingredients in it, for the combination check. */
  actives?: Active[];
  custom?: boolean;
}

export interface Routine {
  morning: RoutineStep[];
  evening: RoutineStep[];
  cautions: string[];
  ruleVersion: string;
}

// ---------------------------------------------------------------- analysis

export type AnalysisStage = "PREPARING" | "LOCATING_FACE" | "CHECKING_QUALITY" | "MEASURING" | "SUMMARISING";

export const STAGES: { id: AnalysisStage; label: string }[] = [
  { id: "PREPARING", label: "Preparing a private working copy" },
  { id: "LOCATING_FACE", label: "Finding a single face" },
  { id: "CHECKING_QUALITY", label: "Checking lighting and sharpness" },
  { id: "MEASURING", label: "Measuring your skin, eyes and lips" },
  { id: "SUMMARISING", label: "Writing a plain-language summary" },
];

export type QualityIssue =
  | "UNSUPPORTED_IMAGE"
  | "NO_FACE"
  | "MULTIPLE_FACES"
  | "FACE_TOO_SMALL"
  | "FACE_CUT_OFF"
  | "NOT_FACING_CAMERA"
  | "LANDMARKS_UNAVAILABLE"
  | "TOO_DARK"
  | "OVEREXPOSED"
  | "UNEVEN_LIGHTING"
  | "BLURRY";

export const ISSUE_TEXT: Record<QualityIssue, { title: string; instruction: string }> = {
  UNSUPPORTED_IMAGE: {
    title: "This image couldn't be used",
    instruction: "Choose a regular photo (JPEG, PNG or WebP) that is at least a few hundred pixels wide.",
  },
  NO_FACE: {
    title: "No face found",
    instruction: "Make sure your whole face is inside the frame, facing the camera, in even light.",
  },
  MULTIPLE_FACES: {
    title: "More than one face is visible",
    instruction: "Take a photo with only your face in the frame.",
  },
  FACE_TOO_SMALL: {
    title: "Your face is too small in the photo",
    instruction: "Move closer so your face fills most of the circle.",
  },
  FACE_CUT_OFF: {
    title: "Part of your face is outside the photo",
    instruction: "Centre your face so your forehead and chin are both visible.",
  },
  NOT_FACING_CAMERA: {
    title: "Your head is turned or tilted",
    instruction: "Look straight at the camera and keep your head level.",
  },
  LANDMARKS_UNAVAILABLE: {
    title: "Skin areas couldn't be located reliably",
    instruction: "Remove glasses or anything covering your face, pull hair back and face the camera.",
  },
  TOO_DARK: {
    title: "The photo is too dark",
    instruction: "Face a window or a soft light source. Avoid sitting with a light behind you.",
  },
  OVEREXPOSED: {
    title: "The photo is too bright or has glare",
    instruction: "Step out of direct sunlight, turn off the flash and avoid lights pointing at your face.",
  },
  UNEVEN_LIGHTING: {
    title: "One side of your face is in shadow",
    instruction: "Turn so the light falls evenly on both sides of your face.",
  },
  BLURRY: {
    title: "The photo looks blurry",
    instruction: "Hold still, let the camera focus and wipe the lens.",
  },
};

export type IndicatorKind =
  | "BLEMISHES"
  | "SPOT_LIKE_CONTRAST"
  | "PORES"
  | "TEXTURE"
  | "SHINE"
  | "REDNESS_LIKE"
  | "DARK_CIRCLES"
  | "FINE_LINES"
  | "AREA_DIFFERENCE"
  | "LIPS";

export type Band = "Less" | "Some" | "More";

/** How a band reads on screen. The stored words stay the same so older summaries still open. */
export const BAND_LABEL: Record<Band, string> = { Less: "Low", Some: "Moderate", More: "High" };

interface IndicatorText {
  title: string;
  measureNote: string;
  /** Title used in summaries saved before 30 December 2026. */
  was?: string;
  /** Where low, moderate and high would read oddly. */
  bands?: Record<Band, string>;
}

/** In the order they are shown. */
export const INDICATOR_TEXT: Record<IndicatorKind, IndicatorText> = {
  BLEMISHES: {
    title: "Acne-like spots",
    measureNote: "Small, round spots redder than the skin around them (rise in CIELAB a*), counted across the face",
  },
  SPOT_LIKE_CONTRAST: {
    title: "Pigmentation",
    was: "Spot-like contrast",
    measureNote: "Share of measured pixels in marks darker than the wider area around them",
  },
  PORES: {
    title: "Pore visibility",
    measureNote: "Share of pixels in tiny dots darker than the skin on all four sides, on the nose and cheeks",
  },
  TEXTURE: {
    title: "Texture",
    was: "Fine texture",
    measureNote: "Average fine-scale lightness change (CIELAB L*) between neighbouring pixels",
  },
  SHINE: {
    title: "Oiliness (shine)",
    was: "Shine",
    measureNote: "Share of measured pixels much brighter and paler than the area average, as reflections are",
  },
  REDNESS_LIKE: {
    title: "Redness",
    was: "Redness-leaning difference",
    measureNote: "90th-percentile rise in the CIELAB a* (red–green) value above the area average",
  },
  DARK_CIRCLES: {
    title: "Dark circles",
    measureNote: "How much darker the skin under the eyes is than the upper cheek below it (CIELAB L*)",
  },
  FINE_LINES: {
    title: "Fine lines",
    measureNote: "Share of pixels on thin dark lines on the forehead and at the outer eye corners",
  },
  AREA_DIFFERENCE: {
    title: "Skin tone distribution",
    was: "Difference between areas",
    bands: { Less: "Even", Some: "Slightly uneven", More: "Uneven" },
    measureNote: "Largest colour difference between any two measured areas (CIELAB ΔE, lightness half-weighted)",
  },
  LIPS: {
    title: "Lip condition",
    bands: { Less: "Smooth", Some: "Slightly rough", More: "Rough" },
    measureNote: "Average fine-scale lightness change (CIELAB L*) on the lips",
  },
};

export const bandLabel = (kind: IndicatorKind, band: Band) => (INDICATOR_TEXT[kind].bands ?? BAND_LABEL)[band];

/** One area's own reading, for the photo and the details. */
export interface AreaReading {
  region: SkinRegion;
  formatted: string;
  /** Bar length for this area alone, on the same scale as the whole reading. */
  level: number;
  /** Average colour of the area, as a CSS colour. */
  swatch?: string;
}

export type Indicator =
  | {
      kind: IndicatorKind;
      available: true;
      band: Band;
      value: number;
      /** Bar length, 0 to 1. Each band fills a third. */
      level: number;
      formatted: string;
      description: string;
      areas: AreaReading[];
      /** Spots to ring on the photo. */
      marks?: Box[];
    }
  | { kind: IndicatorKind; available: false; reason: string };

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Point {
  x: number;
  y: number;
}

export type Landmark =
  | "EYE_A"
  | "EYE_B"
  | "NOSE_TIP"
  | "MOUTH_LEFT"
  | "MOUTH_RIGHT"
  | "CHEEK_A"
  | "CHEEK_B";

/** Face location only. Nothing here identifies a person or classifies skin. */
export interface DetectedFace {
  box: Box;
  landmarks: Partial<Record<Landmark, Point>>;
  parts?: FaceParts;
}

/** Outlines used to stay on the skin, or to find the eyes and lips. Pairs run left to right in the photo. */
export interface FaceParts {
  outline: Point[];
  lips: Point[];
  /** The opening between the lips. */
  mouth: Point[];
  eyes: Point[][];
  nostrils: Point[];
  lowerLids: [Point, Point];
  eyeCorners: [Point, Point];
  zones: FaceZones;
}

export type ZoneId = "forehead" | "nose" | "cheek_photo_left" | "cheek_photo_right" | "chin" | "under_eye_left" | "under_eye_right";

/** Outlines of the skin areas drawn on the result photo. Left and right are as seen in the photo. */
export type FaceZones = Record<ZoneId, Point[]>;

export interface AreaValue {
  region: SkinRegion;
  value: number;
}

export interface SkinRegion {
  id: string;
  label: string;
  box: Box;
}

export interface RegionMeasurement {
  region: SkinRegion;
  /** Average colour, 0 to 255. */
  rgb: [number, number, number];
  meanL: number;
  meanA: number;
  meanB: number;
  colourSpread: number;
  rednessSpread: number;
  shineFraction: number;
  texture: number;
}

export interface QualityReport {
  issues: QualityIssue[];
  meanLuma: number;
  clippedFraction: number;
  sideImbalance: number;
  sharpness: number;
  /** The photo was usable, but its light or sharpness was not ideal. */
  fair: boolean;
}

export interface AnalysisResult {
  faceBox: Box;
  zones?: FaceZones;
  measured: RegionMeasurement[];
  excluded: RegionMeasurement[];
  indicators: Indicator[];
  limitations: string[];
  quality: QualityReport;
  algorithmVersion: string;
}

export type AnalysisOutcome =
  | { kind: "rejected"; issues: QualityIssue[] }
  | { kind: "completed"; result: AnalysisResult };

export interface HistoryEntry {
  id: string;
  timestamp: number;
  qualityStatus: string;
  indicators: string[];
  limitations: string[];
  algorithmVersion: string;
}

export type Theme = "light" | "dark" | "aloe";
export type TextSize = "normal" | "large";

export interface Settings {
  theme: Theme;
  textSize: TextSize;
  onboardingComplete: boolean;
  photoAnalysisAllowed: boolean;
  adultConfirmed: boolean;
  rulesOnlyMode: boolean;
  reduceMotion: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: "light",
  textSize: "normal",
  onboardingComplete: false,
  photoAnalysisAllowed: false,
  adultConfirmed: false,
  rulesOnlyMode: false,
  reduceMotion: false,
};
