// Domain types shared by the analysis pipeline, routine engine and UI.
// Mirrors the Android app (../DermaLens) so both versions behave the same.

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
  { id: "MEASURING", label: "Measuring colour and contrast in skin areas" },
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
  | "COLOUR_VARIATION"
  | "REDNESS_LIKE"
  | "SPOT_LIKE_CONTRAST"
  | "SHINE"
  | "TEXTURE"
  | "AREA_DIFFERENCE";

export const INDICATOR_TEXT: Record<IndicatorKind, { title: string; measureNote: string }> = {
  COLOUR_VARIATION: {
    title: "Colour variation",
    measureNote:
      "90th-percentile colour difference between small patches and the area average (CIELAB ΔE, lightness half-weighted)",
  },
  REDNESS_LIKE: {
    title: "Redness-leaning difference",
    measureNote: "90th-percentile rise in the CIELAB a* (red–green) value above the area average",
  },
  SPOT_LIKE_CONTRAST: {
    title: "Spot-like contrast",
    measureNote: "Share of measured pixels noticeably darker than their immediate surroundings",
  },
  SHINE: {
    title: "Shine",
    measureNote: "Share of measured pixels much brighter and paler than the area average, as reflections are",
  },
  TEXTURE: {
    title: "Fine texture",
    measureNote: "Average fine-scale lightness change (CIELAB L*) between neighbouring pixels",
  },
  AREA_DIFFERENCE: {
    title: "Difference between areas",
    measureNote: "Largest colour difference between any two measured areas (CIELAB ΔE, lightness half-weighted)",
  },
};

export type Band = "Less" | "Some" | "More";

export type Indicator =
  | { kind: IndicatorKind; available: true; band: Band; value: number; formatted: string; description: string }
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
}

export interface SkinRegion {
  id: string;
  label: string;
  box: Box;
}

export interface RegionMeasurement {
  region: SkinRegion;
  meanL: number;
  meanA: number;
  meanB: number;
  colourSpread: number;
  rednessSpread: number;
  spotFraction: number;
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

export type Theme = "light" | "dark" | "blush";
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
