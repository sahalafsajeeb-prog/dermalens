// Pure analysis core: face gate → quality gate → region planning → measurement → summary.
// A TypeScript port of the Android app's AnalysisEngine (img-rules-0.1), with looser photo gates
// so scanning is easy; photos outside the original limits carry a warning. Thresholds are
// experimental starting points, not validated; see ../../../docs/ALGORITHM.md in the Android project.

import type {
  AnalysisOutcome,
  AnalysisResult,
  AnalysisStage,
  AreaReading,
  AreaValue,
  Band,
  Box,
  DetectedFace,
  Indicator,
  IndicatorKind,
  QualityIssue,
  QualityReport,
  RegionMeasurement,
  SkinRegion,
} from "../types";
import { INDICATOR_TEXT } from "../types";
import { measureFeatures, type FaceFeatures } from "./features";

export const ALGORITHM_VERSION = "img-rules-0.3-web";
export const ALGORITHM_LABEL = "Experimental image-processing rules · no ML skin model";

export interface PixelImage {
  width: number;
  height: number;
  /** RGBA, as from CanvasRenderingContext2D.getImageData. */
  data: Uint8ClampedArray;
}

/** Photos are analysed at up to this many pixels on the longer side. */
export const WORKING_MAX_SIDE = 1024;

export const Q = {
  MIN_IMAGE_SIDE: 240,
  MIN_FACE_WIDTH_FRACTION: 0.15,
  MIN_FACE_WIDTH_PX: 120,
  MAX_OUTSIDE_FRACTION: 0.12,
  /** Nose-tip offset from the eye midpoint, as a share of eye distance (~26° of yaw). */
  MAX_YAW_RATIO: 0.32,
  MAX_ROLL_DEGREES: 25,
  MIN_MEAN_LUMA: 45,
  MAX_MEAN_LUMA: 225,
  CLIP_LEVEL: 250,
  MAX_CLIPPED_FRACTION: 0.25,
  MAX_SIDE_IMBALANCE: 0.5,
  MIN_SHARPNESS: 8,
  SHARPNESS_SAMPLE_WIDTH: 256,
} as const;

/** The original, stricter limits. Beyond these a photo is still measured, but the result says so. */
const IDEAL = { MIN_LUMA: 70, MAX_LUMA: 205, CLIPPED: 0.12, IMBALANCE: 0.3, SHARPNESS: 30 } as const;

export const F = {
  REDNESS_SOME: 3,
  REDNESS_MORE: 6,
  /** Counted spots. */
  BLEMISH_SOME: 4,
  BLEMISH_MORE: 10,
  DARK_SOME: 0.009,
  DARK_MORE: 0.04,
  PORE_SOME: 0.015,
  PORE_MORE: 0.035,
  LINE_SOME: 0.12,
  LINE_MORE: 0.3,
  UNDER_EYE_SOME: 6,
  UNDER_EYE_MORE: 14,
  LIP_SOME: 2.8,
  LIP_MORE: 4,
  /** Eye distance in pixels below which fine detail is lost. */
  MIN_DETAIL: 70,
  SHINE_SOME: 0.08,
  SHINE_MORE: 0.25,
  TEXTURE_SOME: 1.2,
  TEXTURE_MORE: 2.2,
  AREA_SOME: 10,
  AREA_MORE: 18,
  REGION_L_DEVIATION: 18,
  REDNESS_MIN_L: 40,
  REDNESS_MAX_L: 85,
} as const;

/** Where low becomes moderate, and moderate becomes high. */
const LIMITS: Record<IndicatorKind, readonly [number, number]> = {
  BLEMISHES: [F.BLEMISH_SOME, F.BLEMISH_MORE],
  SPOT_LIKE_CONTRAST: [F.DARK_SOME, F.DARK_MORE],
  PORES: [F.PORE_SOME, F.PORE_MORE],
  TEXTURE: [F.TEXTURE_SOME, F.TEXTURE_MORE],
  SHINE: [F.SHINE_SOME, F.SHINE_MORE],
  REDNESS_LIKE: [F.REDNESS_SOME, F.REDNESS_MORE],
  DARK_CIRCLES: [F.UNDER_EYE_SOME, F.UNDER_EYE_MORE],
  FINE_LINES: [F.LINE_SOME, F.LINE_MORE],
  AREA_DIFFERENCE: [F.AREA_SOME, F.AREA_MORE],
  LIPS: [F.LIP_SOME, F.LIP_MORE],
};

export const levelOf = (kind: IndicatorKind, value: number) => level(value, ...LIMITS[kind]);

// ---------------------------------------------------------------- colour

const SRGB_TO_LINEAR = Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
const EPS = 216 / 24389;
const KAPPA = 24389 / 27;
const f = (t: number) => (t > EPS ? Math.cbrt(t) : (KAPPA * t + 16) / 116);

export function luma(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export function toLab(r: number, g: number, b: number, out: Float64Array): void {
  const R = SRGB_TO_LINEAR[r];
  const G = SRGB_TO_LINEAR[g];
  const B = SRGB_TO_LINEAR[b];
  const fx = f((0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047);
  const fy = f(0.2126729 * R + 0.7151522 * G + 0.072175 * B);
  const fz = f((0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883);
  out[0] = 116 * fy - 16;
  out[1] = 500 * (fx - fy);
  out[2] = 200 * (fy - fz);
}

function lumaAt(img: PixelImage, x: number, y: number): number {
  const i = (y * img.width + x) * 4;
  return luma(img.data[i], img.data[i + 1], img.data[i + 2]);
}

// ---------------------------------------------------------------- geometry

const area = (b: Box) => Math.max(0, b.right - b.left) * Math.max(0, b.bottom - b.top);
const width = (b: Box) => b.right - b.left;
const height = (b: Box) => b.bottom - b.top;

export function intersect(a: Box, b: Box): Box {
  return {
    left: Math.max(a.left, b.left),
    top: Math.max(a.top, b.top),
    right: Math.min(a.right, b.right),
    bottom: Math.min(a.bottom, b.bottom),
  };
}

const clampTo = (b: Box, w: number, h: number) => intersect(b, { left: 0, top: 0, right: w, bottom: h });
const roundBox = (b: Box): Box => ({
  left: Math.round(b.left),
  top: Math.round(b.top),
  right: Math.round(b.right),
  bottom: Math.round(b.bottom),
});

// ---------------------------------------------------------------- face gate

export function faceGate(faces: DetectedFace[], w: number, h: number): QualityIssue[] {
  if (faces.length === 0) return ["NO_FACE"];
  if (faces.length > 1) return ["MULTIPLE_FACES"];
  const face = faces[0];
  const issues: QualityIssue[] = [];
  const full = area(face.box);
  const outside = full === 0 ? 1 : 1 - area(clampTo(face.box, w, h)) / full;
  if (outside > Q.MAX_OUTSIDE_FRACTION) issues.push("FACE_CUT_OFF");
  if (width(face.box) < w * Q.MIN_FACE_WIDTH_FRACTION || width(face.box) < Q.MIN_FACE_WIDTH_PX) {
    issues.push("FACE_TOO_SMALL");
  }
  const a = face.landmarks.EYE_A;
  const b = face.landmarks.EYE_B;
  if (!a || !b) {
    issues.push("LANDMARKS_UNAVAILABLE");
    return issues;
  }
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  const roll = Math.abs((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI);
  const rollDeg = Math.min(roll, 180 - roll);
  const nose = face.landmarks.NOSE_TIP;
  const yawRatio = nose && d > 0 ? Math.abs(nose.x - (a.x + b.x) / 2) / d : 0;
  if (yawRatio > Q.MAX_YAW_RATIO || rollDeg > Q.MAX_ROLL_DEGREES) issues.push("NOT_FACING_CAMERA");
  return issues;
}

// ---------------------------------------------------------------- quality gate

interface Gray {
  w: number;
  h: number;
  v: Float64Array;
}

function grayFromRegion(img: PixelImage, box: Box, targetWidth: number): Gray {
  const factor = Math.max(1, Math.floor(width(box) / targetWidth));
  const w = Math.max(1, Math.floor(width(box) / factor));
  const h = Math.max(1, Math.floor(height(box) / factor));
  const v = new Float64Array(w * h);
  for (let ty = 0; ty < h; ty++) {
    for (let tx = 0; tx < w; tx++) {
      let s = 0;
      for (let dy = 0; dy < factor; dy++)
        for (let dx = 0; dx < factor; dx++) s += lumaAt(img, box.left + tx * factor + dx, box.top + ty * factor + dy);
      v[ty * w + tx] = s / (factor * factor);
    }
  }
  return { w, h, v };
}

function meanOf(g: Gray, x0: number, x1: number, y0: number, y1: number): number {
  let s = 0;
  let n = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { s += g.v[y * g.w + x]; n++; }
  return n ? s / n : 0;
}

function laplacianVariance(g: Gray): number {
  if (g.w < 3 || g.h < 3) return 0;
  let s = 0;
  let s2 = 0;
  let n = 0;
  for (let y = 1; y < g.h - 1; y++) {
    for (let x = 1; x < g.w - 1; x++) {
      const i = y * g.w + x;
      const lap = 4 * g.v[i] - g.v[i - 1] - g.v[i + 1] - g.v[i - g.w] - g.v[i + g.w];
      s += lap;
      s2 += lap * lap;
      n++;
    }
  }
  const m = s / n;
  return s2 / n - m * m;
}

export function qualityGate(img: PixelImage, faceBox: Box): QualityReport {
  const box = roundBox(clampTo(faceBox, img.width, img.height));
  if (width(box) < 8 || height(box) < 8) {
    return { issues: ["FACE_CUT_OFF"], meanLuma: 0, clippedFraction: 0, sideImbalance: 0, sharpness: 0, fair: true };
  }
  let sum = 0;
  let clipped = 0;
  let n = 0;
  for (let y = box.top; y < box.bottom; y += 2) {
    for (let x = box.left; x < box.right; x += 2) {
      const l = lumaAt(img, x, y);
      sum += l;
      if (l >= Q.CLIP_LEVEL) clipped++;
      n++;
    }
  }
  const mean = sum / n;
  const clippedFraction = clipped / n;
  const g = grayFromRegion(img, box, Q.SHARPNESS_SAMPLE_WIDTH);
  const y0 = Math.floor(g.h / 4);
  const y1 = Math.floor((g.h * 3) / 4);
  const left = meanOf(g, 0, Math.floor(g.w / 3), y0, y1);
  const right = meanOf(g, Math.floor((g.w * 2) / 3), g.w, y0, y1);
  const brighter = Math.max(left, right);
  const imbalance = brighter > 0 ? Math.abs(left - right) / brighter : 0;
  const sharpness = laplacianVariance(g);

  const issues: QualityIssue[] = [];
  const dark = mean < Q.MIN_MEAN_LUMA;
  const bright = mean > Q.MAX_MEAN_LUMA || clippedFraction > Q.MAX_CLIPPED_FRACTION;
  if (dark) issues.push("TOO_DARK");
  if (bright) issues.push("OVEREXPOSED");
  if (imbalance > Q.MAX_SIDE_IMBALANCE) issues.push("UNEVEN_LIGHTING");
  if (!dark && !bright && sharpness < Q.MIN_SHARPNESS) issues.push("BLURRY");
  const fair =
    mean < IDEAL.MIN_LUMA ||
    mean > IDEAL.MAX_LUMA ||
    clippedFraction > IDEAL.CLIPPED ||
    imbalance > IDEAL.IMBALANCE ||
    sharpness < IDEAL.SHARPNESS;
  return { issues, meanLuma: mean, clippedFraction, sideImbalance: imbalance, sharpness, fair };
}

// ---------------------------------------------------------------- regions

/**
 * Up to five small sample rectangles (forehead, two cheeks, nose, chin) placed from landmarks, kept clear of
 * eyes, nostrils, lips and the hairline as far as landmarks allow. Not skin segmentation.
 */
export function planRegions(face: DetectedFace, w: number, h: number): SkinRegion[] {
  const a = face.landmarks.EYE_A;
  const b = face.landmarks.EYE_B;
  if (!a || !b) return [];
  const [eyeL, eyeR] = a.x <= b.x ? [a, b] : [b, a];
  const d = Math.hypot(eyeR.x - eyeL.x, eyeR.y - eyeL.y);
  if (d < 12) return [];
  const bounds = clampTo(face.box, w, h);
  const midX = (eyeL.x + eyeR.x) / 2;
  const midY = (eyeL.y + eyeR.y) / 2;
  const regions: SkinRegion[] = [];

  const fTop = Math.max(midY - 1.05 * d, bounds.top + 0.04 * height(bounds));
  const fBottom = midY - 0.55 * d;
  if (fBottom - fTop >= 0.15 * d) {
    regions.push({
      id: "forehead",
      label: "Forehead",
      box: roundBox(intersect({ left: midX - 0.5 * d, top: fTop, right: midX + 0.5 * d, bottom: fBottom }, bounds)),
    });
  }

  const mouthYs = [face.landmarks.MOUTH_LEFT?.y, face.landmarks.MOUTH_RIGHT?.y].filter((v): v is number => v != null);
  const mouthTop = mouthYs.length ? Math.min(...mouthYs) : null;
  const cheeks = [face.landmarks.CHEEK_A, face.landmarks.CHEEK_B].filter((p): p is NonNullable<typeof p> => p != null);

  const sides = [
    { eye: eyeL, id: "cheek_photo_left", label: "Cheek, left of photo" },
    { eye: eyeR, id: "cheek_photo_right", label: "Cheek, right of photo" },
  ];
  for (const { eye, id, label } of sides) {
    const near = cheeks
      .slice()
      .sort((p, q) => Math.abs(p.x - eye.x) - Math.abs(q.x - eye.x))[0];
    const lm = near && Math.abs(near.x - eye.x) < 0.5 * d ? near : null;
    const cx = lm?.x ?? eye.x;
    const cy = lm?.y ?? eye.y + 0.75 * d;
    const half = 0.22 * d;
    const top = Math.max(cy - half, eye.y + 0.35 * d);
    let bottom = cy + half;
    if (mouthTop != null) bottom = Math.min(bottom, mouthTop - 0.05 * d);
    regions.push({ id, label, box: roundBox(intersect({ left: cx - half, top, right: cx + half, bottom }, bounds)) });
  }
  const nose = face.landmarks.NOSE_TIP;
  if (nose && nose.y - midY > 0.3 * d) {
    // The bridge, above the nostrils.
    const cx = midX + (nose.x - midX) * 0.6;
    const cy = midY + (nose.y - midY) * 0.6;
    const box = { left: cx - 0.12 * d, top: cy - 0.14 * d, right: cx + 0.12 * d, bottom: cy + 0.14 * d };
    regions.push({ id: "nose", label: "Nose", box: roundBox(intersect(box, bounds)) });
  }
  if (mouthYs.length === 2) {
    const { MOUTH_LEFT: ml, MOUTH_RIGHT: mr } = face.landmarks;
    const cx = (ml!.x + mr!.x) / 2;
    const top = Math.max(...mouthYs) + 0.32 * d;
    const box = { left: cx - 0.2 * d, top, right: cx + 0.2 * d, bottom: Math.min(top + 0.24 * d, bounds.bottom - 0.04 * height(bounds)) };
    regions.push({ id: "chin", label: "Chin", box: roundBox(intersect(box, bounds)) });
  }
  return regions.filter((r) => width(r.box) >= 12 && height(r.box) >= 12);
}

// ---------------------------------------------------------------- features

export function boxBlur(src: Float64Array, w: number, h: number, radius: number): Float64Array {
  const stride = w + 1;
  const integral = new Float64Array(stride * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += src[y * w + x];
      integral[(y + 1) * stride + x + 1] = integral[y * stride + x + 1] + row;
    }
  }
  const out = new Float64Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(h, y + radius + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w, x + radius + 1);
      const s = integral[y1 * stride + x1] - integral[y0 * stride + x1] - integral[y1 * stride + x0] + integral[y0 * stride + x0];
      out[y * w + x] = s / ((y1 - y0) * (x1 - x0));
    }
  }
  return out;
}

export function percentile(values: number[], p: number): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.round((s.length - 1) * p)];
}
const median = (v: number[]) => percentile(v, 0.5);

export function measureRegion(img: PixelImage, region: SkinRegion): RegionMeasurement {
  const { box } = region;
  const w = width(box);
  const h = height(box);
  const n = w * h;
  const L = new Float64Array(n);
  const A = new Float64Array(n);
  const B = new Float64Array(n);
  const lab = new Float64Array(3);
  const rgb: [number, number, number] = [0, 0, 0];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = ((box.top + y) * img.width + box.left + x) * 4;
      toLab(img.data[p], img.data[p + 1], img.data[p + 2], lab);
      const i = y * w + x;
      L[i] = lab[0];
      A[i] = lab[1];
      B[i] = lab[2];
      for (let c = 0; c < 3; c++) rgb[c] += img.data[p + c] / n;
    }
  }
  const avg = (arr: Float64Array) => arr.reduce((s, v) => s + v, 0) / arr.length;
  const mL = avg(L);
  const mA = avg(A);
  const mB = avg(B);

  const block = Math.max(2, Math.floor(Math.min(w, h) / 10));
  const deltas: number[] = [];
  const red: number[] = [];
  for (let by = 0; by + block <= h; by += block) {
    for (let bx = 0; bx + block <= w; bx += block) {
      let sl = 0;
      let sa = 0;
      let sb = 0;
      for (let y = by; y < by + block; y++)
        for (let x = bx; x < bx + block; x++) {
          const i = y * w + x;
          sl += L[i];
          sa += A[i];
          sb += B[i];
        }
      const c = block * block;
      const dl = (sl / c - mL) * 0.5;
      const da = sa / c - mA;
      const db = sb / c - mB;
      deltas.push(Math.sqrt(dl * dl + da * da + db * db));
      red.push(Math.max(0, da));
    }
  }

  // Reflections are brighter and less colourful than the skin around them.
  const meanChroma = Math.hypot(mA, mB);
  const fine = boxBlur(L, w, h, 2);
  let shine = 0;
  let texture = 0;
  for (let i = 0; i < n; i++) {
    if (L[i] > mL + 10 && Math.hypot(A[i], B[i]) < meanChroma * 0.8) shine++;
    texture += Math.abs(L[i] - fine[i]);
  }

  return {
    region,
    rgb,
    meanL: mL,
    meanA: mA,
    meanB: mB,
    shineFraction: shine / n,
    texture: texture / n,
    colourSpread: percentile(deltas, 0.9),
    rednessSpread: percentile(red, 0.9),
  };
}

// ---------------------------------------------------------------- summary

export const BASE_LIMITATIONS = [
  "These are experimental image-processing measurements with uncalibrated thresholds. They are not a skin assessment or a diagnosis.",
  "Results describe this photo only. Lighting, camera processing, make-up, distance and angle all change them.",
  "DermaLens does not identify skin conditions. Scores, skin type and skin age are rough estimates from simple rules, not trained or checked against real assessments.",
  "Taking another photo in different conditions can give a different result.",
];

const band = (v: number, some: number, more: number): Band => (v < some ? "Less" : v < more ? "Some" : "More");

/** Bar length: a third for each band, flattening out near the end so nothing reads as a full score. */
export function level(v: number, some: number, more: number): number {
  if (v < some) return Math.max(0.04, v / some / 3);
  if (v < more) return (1 + (v - some) / (more - some)) / 3;
  return 2 / 3 + (1 - Math.exp((more - v) / more)) * 0.3;
}

type AreaInput = Omit<AreaReading, "level"> & { value: number };

function reading(
  kind: IndicatorKind,
  value: number,
  formatted: string,
  description: Record<Band, string>,
  areas: AreaInput[],
): Extract<Indicator, { available: true }> {
  const b = band(value, ...LIMITS[kind]);
  return {
    kind,
    available: true,
    band: b,
    value,
    level: levelOf(kind, value),
    formatted,
    description: description[b],
    areas: areas.map(({ value: v, ...a }) => ({ ...a, level: levelOf(kind, v) })),
  };
}

const no = (kind: IndicatorKind, reason: string): Indicator => ({ kind, available: false, reason });
const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
const each = (v: AreaValue[], format: (n: number) => string): AreaInput[] => v.map((a) => ({ region: a.region, value: a.value, formatted: format(a.value) }));

const NOT_SHARP = "The photo wasn't sharp enough to measure this.";
const TOO_FAR = "Your face was too small in the photo for this much detail. Try closer to the camera.";

/** Colour distance with lightness half-weighted, because light falls unevenly on a face. */
export function areaDistance(a: { meanL: number; meanA: number; meanB: number }, b: { meanL: number; meanA: number; meanB: number }): number {
  return Math.hypot((a.meanL - b.meanL) * 0.5, a.meanA - b.meanA, a.meanB - b.meanB);
}

export function summarise(faceBox: Box, quality: QualityReport, measurements: RegionMeasurement[], features: FaceFeatures): AnalysisResult {
  const limitations = [...BASE_LIMITATIONS];
  if (quality.fair) {
    limitations.unshift("The light or sharpness wasn't ideal, so treat these values as rougher than usual.");
  }
  const medL = median(measurements.map((m) => m.meanL));
  const valid = measurements.filter((m) => Math.abs(m.meanL - medL) <= F.REGION_L_DEVIATION);
  const excluded = measurements.filter((m) => !valid.includes(m));
  if (excluded.length) {
    limitations.push(
      `Not measured: ${excluded.map((m) => m.region.label.toLowerCase()).join(", ")}. Its brightness was very different from the other areas (possibly hair, shadow or glare).`,
    );
  }
  const base = { faceBox, measured: valid, excluded, quality, algorithmVersion: ALGORITHM_VERSION };

  if (valid.length < 2) {
    const kinds = Object.keys(INDICATOR_TEXT) as IndicatorKind[];
    return { ...base, limitations, indicators: kinds.map((k) => no(k, "Not enough clear skin area was visible to measure reliably.")) };
  }

  const used = new Set(valid.map((m) => m.region.id));
  const inUse = (v: AreaValue[]) => v.filter((a) => used.has(a.region.id));
  // Red can't be told apart in a black-and-white or heavily filtered photo.
  const colourless = median(valid.map((m) => Math.hypot(m.meanA, m.meanB))) < 5;
  const blurred = quality.sharpness < IDEAL.SHARPNESS;
  const detail = blurred ? NOT_SHARP : features.eyeDistance < F.MIN_DETAIL ? TOO_FAR : null;

  const indicators: Indicator[] = [
    colourless ? no("BLEMISHES", "The photo has too little colour to find red spots.") : blemishIndicator(features),
    pigmentIndicator(inUse(features.dark)),
    detail ? no("PORES", detail) : poreIndicator(inUse(features.pores)),
    textureIndicator(valid, quality),
    shineIndicator(valid, quality),
    colourless ? no("REDNESS_LIKE", "The photo has too little colour to measure redness.") : rednessIndicator(valid, limitations),
    underEyeIndicator(features.underEyes, quality),
    detail ? no("FINE_LINES", detail) : lineIndicator(features.lines, used),
    areaIndicator(valid, quality),
    detail ? no("LIPS", detail) : lipIndicator(features.lips),
  ];
  return { ...base, limitations, indicators };
}

function blemishIndicator({ redSpots }: FaceFeatures): Indicator {
  if (!redSpots) return no("BLEMISHES", "The outline of your face wasn't clear enough.");
  const n = redSpots.length;
  return {
    ...reading("BLEMISHES", n, n === 1 ? "1 spot" : `${n} spots`, {
      Less: n ? "A few small reddish spots were found. They are ringed on your photo." : "No small reddish spots stood out in this photo.",
      Some: "Several small reddish spots were found. They are ringed on your photo.",
      More: "Many small reddish spots were found. They are ringed on your photo.",
    }, []),
    marks: redSpots,
  };
}

function pigmentIndicator(dark: AreaValue[]): Indicator {
  if (!dark.length) return no("SPOT_LIKE_CONTRAST", "Not enough clear skin was visible.");
  const v = mean(dark.map((a) => a.value));
  return reading("SPOT_LIKE_CONTRAST", v, `${pct(v)} of measured skin`, {
    Less: "Few darker marks or patches were measured.",
    Some: "Some darker marks or patches were measured. Freckles, moles and shadows count too.",
    More: "Darker marks or patches cover more of the measured skin. Freckles, moles and shadows count too.",
  }, each(dark, pct));
}

function poreIndicator(pores: AreaValue[]): Indicator {
  if (!pores.length) return no("PORES", "The nose and cheeks weren't clear enough.");
  const v = mean(pores.map((a) => a.value));
  return reading("PORES", v, `${pct(v)} of nose and cheeks`, {
    Less: "Few pore-like dots were visible on the nose and cheeks.",
    Some: "Some pore-like dots were visible on the nose and cheeks.",
    More: "Pore-like dots were easy to see on the nose and cheeks. Freckles and stubble can add to this.",
  }, each(pores, pct));
}

function underEyeIndicator(eyes: AreaValue[], quality: QualityReport): Indicator {
  if (eyes.length < 2) return no("DARK_CIRCLES", "The skin under both eyes wasn't clear enough.");
  if (quality.sideImbalance > IDEAL.IMBALANCE) return no("DARK_CIRCLES", "Uneven light would be mistaken for dark circles.");
  const v = mean(eyes.map((a) => a.value));
  const format = (n: number) => `${n.toFixed(1)} L* darker`;
  return reading("DARK_CIRCLES", v, format(v), {
    Less: "The skin under your eyes looks close to your cheeks.",
    Some: "The skin under your eyes looks somewhat darker than your cheeks.",
    More: "The skin under your eyes looks clearly darker than your cheeks. Light from above and glasses add to this.",
  }, each(eyes, format));
}

function lineIndicator(lines: AreaValue[], used: Set<string>): Indicator {
  const forehead = lines.find((a) => a.region.id === "forehead" && used.has("forehead"));
  // Hair or lashes often cross one corner. Creases show at both, so the lower reading counts.
  const corners = lines.filter((a) => a.region.id !== "forehead");
  const areas = [...(forehead ? [forehead] : []), ...(corners.length === 2 ? corners : [])];
  if (!areas.length) return no("FINE_LINES", "Your forehead and eye corners weren't clear enough. Pull hair back and face the camera.");
  const v = Math.max(forehead?.value ?? 0, corners.length === 2 ? Math.min(corners[0].value, corners[1].value) : 0);
  return reading("FINE_LINES", v, `${pct(v)} of the most lined area`, {
    Less: "Few fine lines were visible on the forehead and eye corners.",
    Some: "Some fine lines were visible. Smiling or squinting adds to this.",
    More: "Fine lines were easy to see. Smiling, squinting and stray hair add to this.",
  }, each(areas, pct));
}

function lipIndicator(lips: AreaValue | null): Indicator {
  if (!lips) return no("LIPS", "Your lips weren't clear enough.");
  const format = (n: number) => `${n.toFixed(1)} L*`;
  return reading("LIPS", lips.value, format(lips.value), {
    Less: "The surface of your lips looks fairly smooth.",
    Some: "Some roughness was measured on your lips. Gloss and natural lip lines add to this.",
    More: "More roughness was measured on your lips. Dryness, gloss and natural lip lines can all cause this.",
  }, each([lips], format));
}

const AREA_IN_TEXT: Record<string, string> = {
  forehead: "the forehead",
  cheek_photo_left: "the cheek on the left",
  cheek_photo_right: "the cheek on the right",
  nose: "the nose",
  chin: "the chin",
};
const areaInText = (m: RegionMeasurement) => AREA_IN_TEXT[m.region.id] ?? m.region.label.toLowerCase();

function shineIndicator(valid: RegionMeasurement[], quality: QualityReport): Indicator {
  const kind = "SHINE" as const;
  if (quality.clippedFraction > IDEAL.CLIPPED || quality.meanLuma > IDEAL.MAX_LUMA) {
    return { kind, available: false, reason: "The photo was too bright to tell shine from glare." };
  }
  // Shine sits in patches, so the shiniest area says more than the middle one.
  const v = Math.max(...valid.map((m) => m.shineFraction));
  const where = areaInText(valid.find((m) => m.shineFraction === v)!);
  return reading(kind, v, `${pct(v)} of the shiniest area`, {
    Less: "Few bright reflections were measured.",
    Some: `Some bright reflections were measured, most on ${where}.`,
    More: `Many bright reflections were measured, most on ${where}. Damp skin and lamps look the same.`,
  }, valid.map((m) => ({ region: m.region, value: m.shineFraction, formatted: pct(m.shineFraction) })));
}

function textureIndicator(valid: RegionMeasurement[], quality: QualityReport): Indicator {
  const kind = "TEXTURE" as const;
  if (quality.sharpness < IDEAL.SHARPNESS) {
    return { kind, available: false, reason: "The photo wasn't sharp enough to measure fine texture." };
  }
  const v = median(valid.map((m) => m.texture));
  const format = (n: number) => `${n.toFixed(1)} L*`;
  return reading(kind, v, format(v), {
    Less: "The surface looks fairly smooth in this photo.",
    Some: "Some fine texture was measured in this photo.",
    More: "More noticeable fine texture was measured in this photo.",
  }, valid.map((m) => ({ region: m.region, value: m.texture, formatted: format(m.texture) })));
}

function areaIndicator(valid: RegionMeasurement[], quality: QualityReport): Indicator {
  const kind = "AREA_DIFFERENCE" as const;
  if (quality.sideImbalance > IDEAL.IMBALANCE) {
    return { kind, available: false, reason: "Uneven light would be mistaken for a difference between areas." };
  }
  let v = 0;
  let pair = [valid[0], valid[1]];
  for (const a of valid)
    for (const c of valid) {
      const d = areaDistance(a, c);
      if (d > v) {
        v = d;
        pair = [a, c];
      }
    }
  const names = pair.map(areaInText).join(" and ");
  const average = { meanL: mean(valid.map((m) => m.meanL)), meanA: mean(valid.map((m) => m.meanA)), meanB: mean(valid.map((m) => m.meanB)) };
  return reading(kind, v, `${v.toFixed(1)} ΔE`, {
    Less: "The measured areas look close in colour.",
    Some: `Some difference in colour was measured, largest between ${names}.`,
    More: `A clearer difference in colour was measured, largest between ${names}. Shadows are a common cause.`,
  }, valid.map((m) => ({
    region: m.region,
    value: areaDistance(m, average),
    formatted: `${areaDistance(m, average).toFixed(1)} ΔE`,
    swatch: `rgb(${m.rgb.map(Math.round).join(" ")})`,
  })));
}

function rednessIndicator(valid: RegionMeasurement[], limitations: string[]): Indicator {
  const kind = "REDNESS_LIKE" as const;
  const faceL = valid.reduce((s, m) => s + m.meanL, 0) / valid.length;
  if (faceL < F.REDNESS_MIN_L || faceL > F.REDNESS_MAX_L) {
    limitations.push("Redness-leaning differences were not reported: this simple colour measure is unreliable at this brightness.");
    return { kind, available: false, reason: "Not reliable at this photo's brightness level." };
  }
  const cheeks = valid.filter((m) => m.region.id.startsWith("cheek"));
  if (cheeks.length < 2) return { kind, available: false, reason: "Both cheeks need to be measured to check consistency." };
  const [r1, r2] = [cheeks[0].rednessSpread, cheeks[1].rednessSpread];
  if (Math.abs(r1 - r2) > Math.max(2, 0.6 * Math.max(r1, r2))) {
    limitations.push(
      "Redness-leaning differences were not reported: the two cheeks disagreed, which usually points to uneven or coloured light.",
    );
    return { kind, available: false, reason: "The two cheeks gave inconsistent readings, likely due to lighting." };
  }
  const v = median(valid.map((m) => m.rednessSpread));
  const format = (n: number) => `${n.toFixed(1)} a*`;
  const caution = " Light colour and camera white balance strongly affect this.";
  return reading(kind, v, format(v), {
    Less: "Little redness was measured in this photo." + caution,
    Some: "Some redder patches were measured in this photo." + caution,
    More: "More redder patches were measured in this photo." + caution,
  }, valid.map((m) => ({ region: m.region, value: m.rednessSpread, formatted: format(m.rednessSpread) })));
}

// ---------------------------------------------------------------- engine

export async function runEngine(
  img: PixelImage,
  faces: DetectedFace[],
  onStage: (s: AnalysisStage) => void,
  checkpoint: () => Promise<void>,
): Promise<AnalysisOutcome> {
  const faceIssues = faceGate(faces, img.width, img.height);
  if (faceIssues.length) return { kind: "rejected", issues: faceIssues };
  const face = faces[0];

  onStage("CHECKING_QUALITY");
  await checkpoint();
  const quality = qualityGate(img, face.box);
  if (quality.issues.length) return { kind: "rejected", issues: quality.issues };

  onStage("MEASURING");
  await checkpoint();
  const regions = planRegions(face, img.width, img.height);
  if (!regions.length) return { kind: "rejected", issues: ["LANDMARKS_UNAVAILABLE"] };
  const measurements: RegionMeasurement[] = [];
  for (const r of regions) {
    await checkpoint();
    measurements.push(measureRegion(img, r));
  }

  const features = measureFeatures(img, face, regions);

  onStage("SUMMARISING");
  await checkpoint();
  return { kind: "completed", result: { ...summarise(face.box, quality, measurements, features), zones: face.parts?.zones } };
}

export function summaryLines(result: AnalysisResult, titles: Record<string, { title: string }>): string[] {
  return result.indicators.map((i) =>
    i.available
      ? `${titles[i.kind].title}: ${i.band} (${i.formatted})`
      : `${titles[i.kind].title}: not reported (${i.reason})`,
  );
}
