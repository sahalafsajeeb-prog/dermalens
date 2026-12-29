// Pure analysis core: face gate → quality gate → region planning → measurement → summary.
// A TypeScript port of the Android app's AnalysisEngine (img-rules-0.1), with looser photo gates
// so scanning is easy; photos outside the original limits carry a warning. Thresholds are
// experimental starting points, not validated; see ../../../docs/ALGORITHM.md in the Android project.

import type {
  AnalysisOutcome,
  AnalysisResult,
  AnalysisStage,
  Band,
  Box,
  DetectedFace,
  Indicator,
  QualityIssue,
  QualityReport,
  RegionMeasurement,
  SkinRegion,
} from "../types";
import { areaDistance } from "./values";

export const ALGORITHM_VERSION = "img-rules-0.2-web";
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
  COLOUR_SOME: 4,
  COLOUR_MORE: 8,
  REDNESS_SOME: 3,
  REDNESS_MORE: 6,
  SPOT_SOME: 0.015,
  SPOT_MORE: 0.04,
  SPOT_DEPTH: 5,
  SHINE_SOME: 0.03,
  SHINE_MORE: 0.1,
  TEXTURE_SOME: 1.2,
  TEXTURE_MORE: 2.2,
  AREA_SOME: 5,
  AREA_MORE: 9,
  REGION_L_DEVIATION: 18,
  REDNESS_MIN_L: 40,
  REDNESS_MAX_L: 85,
} as const;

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
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = ((box.top + y) * img.width + box.left + x) * 4;
      toLab(img.data[p], img.data[p + 1], img.data[p + 2], lab);
      const i = y * w + x;
      L[i] = lab[0];
      A[i] = lab[1];
      B[i] = lab[2];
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

  const smooth = boxBlur(L, w, h, 1);
  const local = boxBlur(smooth, w, h, Math.max(3, Math.floor(Math.min(w, h) / 8)));
  let spots = 0;
  for (let i = 0; i < n; i++) if (smooth[i] - local[i] < -F.SPOT_DEPTH) spots++;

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
    meanL: mL,
    meanA: mA,
    meanB: mB,
    shineFraction: shine / n,
    texture: texture / n,
    colourSpread: percentile(deltas, 0.9),
    rednessSpread: percentile(red, 0.9),
    spotFraction: spots / n,
  };
}

// ---------------------------------------------------------------- summary

export const BASE_LIMITATIONS = [
  "These are experimental image-processing measurements with uncalibrated thresholds. They are not a skin assessment or a diagnosis.",
  "Results describe this photo only. Lighting, camera processing, make-up, distance and angle all change them.",
  "DermaLens does not identify skin conditions and does not work out skin type from photos.",
  "Taking another photo in different conditions can give a different result.",
];

const band = (v: number, some: number, more: number): Band => (v < some ? "Less" : v < more ? "Some" : "More");

export function summarise(faceBox: Box, quality: QualityReport, measurements: RegionMeasurement[]): AnalysisResult {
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
    const reason = "Not enough clear skin area was visible to measure reliably.";
    return {
      ...base,
      limitations,
      indicators: (["COLOUR_VARIATION", "REDNESS_LIKE", "SPOT_LIKE_CONTRAST", "SHINE", "TEXTURE", "AREA_DIFFERENCE"] as const).map((kind) => ({
        kind,
        available: false as const,
        reason,
      })),
    };
  }

  const colour = median(valid.map((m) => m.colourSpread));
  const spots = median(valid.map((m) => m.spotFraction));
  const cb = band(colour, F.COLOUR_SOME, F.COLOUR_MORE);
  const sb = band(spots, F.SPOT_SOME, F.SPOT_MORE);

  const indicators: Indicator[] = [
    {
      kind: "COLOUR_VARIATION",
      available: true,
      band: cb,
      value: colour,
      formatted: `${colour.toFixed(1)} ΔE`,
      description: {
        Less: "Colour looks fairly even across the measured areas of this photo.",
        Some: "Some visible colour variation was measured across the measured areas of this photo.",
        More: "More noticeable colour variation was measured across the measured areas of this photo.",
      }[cb],
    },
    rednessIndicator(valid, limitations),
    {
      kind: "SPOT_LIKE_CONTRAST",
      available: true,
      band: sb,
      value: spots,
      formatted: `${(spots * 100).toFixed(1)}% of measured pixels`,
      description: {
        Less: "Few small darker spots of contrast were measured in this photo.",
        Some: "Some small spot-like areas of contrast were measured in this photo.",
        More: "Spot-like contrast appears more often in the measured areas of this photo.",
      }[sb],
    },
    shineIndicator(valid, quality),
    textureIndicator(valid, quality),
    areaIndicator(valid, quality),
  ];
  return { ...base, limitations, indicators };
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
  const b = band(v, F.SHINE_SOME, F.SHINE_MORE);
  const where = areaInText(valid.find((m) => m.shineFraction === v)!);
  return {
    kind,
    available: true,
    band: b,
    value: v,
    formatted: `${(v * 100).toFixed(1)}% of the shiniest area`,
    description: {
      Less: "Few bright reflections were measured.",
      Some: `Some bright reflections were measured, most on ${where}.`,
      More: `Many bright reflections were measured, most on ${where}.`,
    }[b],
  };
}

function textureIndicator(valid: RegionMeasurement[], quality: QualityReport): Indicator {
  const kind = "TEXTURE" as const;
  if (quality.sharpness < IDEAL.SHARPNESS) {
    return { kind, available: false, reason: "The photo wasn't sharp enough to measure fine texture." };
  }
  const v = median(valid.map((m) => m.texture));
  const b = band(v, F.TEXTURE_SOME, F.TEXTURE_MORE);
  return {
    kind,
    available: true,
    band: b,
    value: v,
    formatted: `${v.toFixed(1)} L*`,
    description: {
      Less: "The surface looks fairly smooth in this photo.",
      Some: "Some fine texture was measured in this photo.",
      More: "More noticeable fine texture was measured in this photo.",
    }[b],
  };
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
  const b = band(v, F.AREA_SOME, F.AREA_MORE);
  const names = pair.map(areaInText).join(" and ");
  return {
    kind,
    available: true,
    band: b,
    value: v,
    formatted: `${v.toFixed(1)} ΔE`,
    description: {
      Less: "The measured areas look close in colour.",
      Some: `Some difference in colour was measured, largest between ${names}.`,
      More: `A clearer difference in colour was measured, largest between ${names}.`,
    }[b],
  };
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
  const b = band(v, F.REDNESS_SOME, F.REDNESS_MORE);
  return {
    kind,
    available: true,
    band: b,
    value: v,
    formatted: `${v.toFixed(1)} a*`,
    description:
      {
        Less: "Little redness-leaning colour difference was measured in this photo.",
        Some: "Some redness-leaning colour difference was measured in this photo.",
        More: "More redness-leaning colour difference was measured in this photo.",
      }[b] + " Light colour and camera white balance strongly affect this.",
  };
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

  onStage("SUMMARISING");
  await checkpoint();
  return { kind: "completed", result: summarise(face.box, quality, measurements) };
}

export function summaryLines(result: AnalysisResult, titles: Record<string, { title: string }>): string[] {
  return result.indicators.map((i) =>
    i.available
      ? `${titles[i.kind].title}: ${i.band} (${i.formatted})`
      : `${titles[i.kind].title}: not reported (${i.reason})`,
  );
}
