// Finer measurements around the eyes, lips and across the skin: small red spots, pore-like dots,
// fine lines, under-eye shading and lip roughness. Plain pixel arithmetic, no trained skin model.
// Every distance is a share of the distance between the eyes, so photo size matters less.

import type { AreaValue, Box, DetectedFace, Point, SkinRegion } from "../types";
import { toLab, type PixelImage } from "./engine";

export interface FaceFeatures {
  /** Distance between the eyes in pixels: how much detail the photo holds. */
  eyeDistance: number;
  /** Small, round, redder spots. Null when the face outline is unknown. */
  redSpots: Box[] | null;
  /** Darker patches and marks, from freckle size up. */
  dark: AreaValue[];
  pores: AreaValue[];
  lines: AreaValue[];
  underEyes: AreaValue[];
  lips: AreaValue | null;
}

interface Plane {
  x0: number;
  y0: number;
  w: number;
  h: number;
  L: Float32Array;
  A: Float32Array;
}

function labPlane(img: PixelImage, box: Box): Plane {
  const x0 = Math.max(0, Math.floor(box.left));
  const y0 = Math.max(0, Math.floor(box.top));
  const w = Math.min(img.width, Math.ceil(box.right)) - x0;
  const h = Math.min(img.height, Math.ceil(box.bottom)) - y0;
  const L = new Float32Array(w * h);
  const A = new Float32Array(w * h);
  const lab = new Float64Array(3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = ((y0 + y) * img.width + x0 + x) * 4;
      toLab(img.data[p], img.data[p + 1], img.data[p + 2], lab);
      L[y * w + x] = lab[0];
      A[y * w + x] = lab[1];
    }
  return { x0, y0, w, h, L, A };
}

function blur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  if (r < 1) return src;
  const clamp = (v: number, hi: number) => (v < 0 ? 0 : v > hi ? hi : v);
  const pass = (from: Float32Array, n: number, lines: number, step: number, stride: number) => {
    const out = new Float32Array(from.length);
    for (let l = 0; l < lines; l++) {
      const o = l * stride;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += from[o + clamp(i, n - 1) * step];
      for (let i = 0; i < n; i++) {
        out[o + i * step] = sum / (2 * r + 1);
        sum += from[o + clamp(i + r + 1, n - 1) * step] - from[o + clamp(i - r, n - 1) * step];
      }
    }
    return out;
  };
  return pass(pass(src, w, h, 1, w), h, w, w, 1);
}

export function inside(x: number, y: number, poly: Point[]): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

/** Moves every point towards the middle (negative) or away from it by a fixed distance. */
function grow(poly: Point[], by: number): Point[] {
  const cx = poly.reduce((s, p) => s + p.x, 0) / poly.length;
  const cy = poly.reduce((s, p) => s + p.y, 0) / poly.length;
  return poly.map((p) => {
    const r = Math.hypot(p.x - cx, p.y - cy) || 1;
    return { x: p.x + ((p.x - cx) / r) * by, y: p.y + ((p.y - cy) / r) * by };
  });
}

function fill(mask: Uint8Array, pl: Plane, poly: Point[], value: 0 | 1): void {
  const xs = poly.map((p) => p.x - pl.x0);
  const ys = poly.map((p) => p.y - pl.y0);
  const [l, r] = [Math.max(0, Math.floor(Math.min(...xs))), Math.min(pl.w - 1, Math.ceil(Math.max(...xs)))];
  const [t, b] = [Math.max(0, Math.floor(Math.min(...ys))), Math.min(pl.h - 1, Math.ceil(Math.max(...ys)))];
  for (let y = t; y <= b; y++)
    for (let x = l; x <= r; x++) if (inside(x + pl.x0, y + pl.y0, poly)) mask[y * pl.w + x] = value;
}

const middle = (v: number[]) => (v.length ? v.sort((a, b) => a - b)[v.length >> 1] : 0);

/** Calls back for every pixel of a photo box that lies on the plane; `edge` keeps lookups inside it. */
function each(pl: Plane, b: Box, edge: number, fn: (i: number) => void): void {
  for (let y = Math.max(edge, Math.round(b.top) - pl.y0); y < Math.min(pl.h - edge, Math.round(b.bottom) - pl.y0); y++)
    for (let x = Math.max(edge, Math.round(b.left) - pl.x0); x < Math.min(pl.w - edge, Math.round(b.right) - pl.x0); x++)
      fn(y * pl.w + x);
}

// ---------------------------------------------------------------- the measurements

export const D = {
  /** Rise in a* over the surrounding skin that counts as a redder spot. */
  RED_RISE: 3.2,
  DARK_DEPTH: 1.5,
  DARK_MAX_DEPTH: 18,
  PORE_DEPTH: 1.4,
  PORE_MAX_DEPTH: 14,
  LINE_DEPTH: 1.8,
} as const;

function findRedSpots(pl: Plane, face: DetectedFace, d: number): Box[] | null {
  const parts = face.parts;
  if (!parts) return null;
  const { w, h } = pl;
  const mask = new Uint8Array(w * h);
  fill(mask, pl, grow(parts.outline, -0.09 * d), 1);
  for (const eye of parts.eyes) fill(mask, pl, grow(eye, 0.12 * d), 0);
  fill(mask, pl, grow(parts.lips, 0.12 * d), 0);
  fill(mask, pl, grow(parts.nostrils, 0.08 * d), 0);
  const light: number[] = [];
  for (let i = 0; i < mask.length; i += 7) if (mask[i]) light.push(pl.L[i]);
  if (light.length < 100) return null;
  // Hair, beard, glasses and glare are far from the usual skin brightness.
  const usual = middle(light);
  const smoothL = blur(pl.L, w, h, Math.max(1, Math.round(0.015 * d)));
  for (let i = 0; i < mask.length; i++) if (mask[i] && Math.abs(smoothL[i] - usual) > 20) mask[i] = 0;

  const M = Float32Array.from(mask);
  const AM = pl.A.map((a, i) => a * M[i]);
  const mean = (r: number) => {
    const a = blur(AM, w, h, r);
    const m = blur(M, w, h, r);
    return a.map((v, i) => (m[i] > 0.05 ? v / m[i] : 0));
  };
  const near = mean(Math.max(1, Math.round(0.018 * d)));
  const around = mean(Math.max(3, Math.round(0.13 * d)));

  const seen = new Uint8Array(w * h);
  const found: Box[] = [];
  const minArea = Math.max(6, 0.0011 * d * d);
  for (let s = 0; s < mask.length; s++) {
    if (seen[s] || !mask[s] || near[s] - around[s] < D.RED_RISE) continue;
    const stack = [s];
    seen[s] = 1;
    let n = 0;
    let edge = 0;
    let [l, r, t, b] = [w, 0, h, 0];
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w;
      const y = (i - x) / w;
      n++;
      l = Math.min(l, x);
      r = Math.max(r, x);
      t = Math.min(t, y);
      b = Math.max(b, y);
      for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j < 0 || j >= mask.length || !mask[j]) edge++;
        else if (!seen[j] && near[j] - around[j] >= D.RED_RISE) {
          seen[j] = 1;
          stack.push(j);
        }
      }
    }
    const bw = r - l + 1;
    const bh = b - t + 1;
    // Folds and edges are long and thin; a flush is large. Spots are small and round.
    const round = Math.max(bw, bh) / Math.min(bw, bh) < 2 && n / (bw * bh) > 0.5;
    if (n >= minArea && Math.max(bw, bh) < 0.24 * d && round && edge < 0.3 * Math.sqrt(n) * 4) {
      found.push({ left: pl.x0 + l, top: pl.y0 + t, right: pl.x0 + r + 1, bottom: pl.y0 + b + 1 });
    }
  }
  return found;
}

/** Share of pixels that sit in a small dark dot: darker than the skin on all four sides. */
function poreShare(pl: Plane, smooth: Float32Array, region: SkinRegion, d: number): AreaValue {
  const k = Math.max(2, Math.round(0.017 * d));
  let hit = 0;
  let n = 0;
  each(pl, region.box, k, (i) => {
    const depth = Math.min(smooth[i - k], smooth[i + k], smooth[i - k * pl.w], smooth[i + k * pl.w]) - smooth[i];
    if (depth > D.PORE_DEPTH && depth < D.PORE_MAX_DEPTH) hit++;
    n++;
  });
  return { region, value: n ? hit / n : 0 };
}

/** Share of pixels on a thin dark line running roughly sideways, as creases there do. Hair mostly runs down. */
function lineShare(pl: Plane, region: SkinRegion, d: number, angles: number[]): AreaValue {
  const { L, w } = pl;
  const gap = Math.max(2, 0.022 * d);
  const half = 0.07 * d;
  const steps = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((s) => s * half);
  const kernels = angles.map((deg) => {
    const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
    const row = (off: number) => steps.map((t) => Math.round(t * s + off * c) * w + Math.round(t * c - off * s));
    return [row(0), row(-gap), row(gap)];
  });
  let hit = 0;
  let n = 0;
  each(pl, region.box, Math.ceil(half + gap) + 1, (i) => {
    n++;
    for (const [on, up, down] of kernels) {
      let a = 0;
      let b = 0;
      let c = 0;
      for (let k = 0; k < on.length; k++) {
        a += L[i + on[k]];
        b += L[i + up[k]];
        c += L[i + down[k]];
      }
      if ((Math.min(b, c) - a) / on.length > D.LINE_DEPTH) {
        hit++;
        break;
      }
    }
  });
  return { region, value: n ? hit / n : 0 };
}

export function measureFeatures(img: PixelImage, face: DetectedFace, regions: SkinRegion[]): FaceFeatures {
  const { EYE_A: a, EYE_B: b } = face.landmarks;
  const d = a && b ? Math.hypot(b.x - a.x, b.y - a.y) : 0;
  const out: FaceFeatures = { eyeDistance: d, redSpots: null, dark: [], pores: [], lines: [], underEyes: [], lips: null };
  if (d < 12) return out;
  const pad = 0.2 * d;
  const { left, top, right, bottom } = face.box;
  const pl = labPlane(img, { left: left - pad, top: top - pad, right: right + pad, bottom: bottom + pad });
  const smooth = blur(pl.L, pl.w, pl.h, d > 160 ? 1 : 0);

  out.redSpots = findRedSpots(pl, face, d);
  // Darker than the skin on all four sides, so shading that fades across the face doesn't count.
  // Anything much darker is likely hair.
  const near = blur(pl.L, pl.w, pl.h, Math.max(1, Math.round(0.014 * d)));
  const k = Math.max(3, Math.round(0.065 * d));
  out.dark = regions.map((region) => {
    let hit = 0;
    let n = 0;
    each(pl, region.box, k, (i) => {
      const depth = Math.min(near[i - k], near[i + k], near[i - k * pl.w], near[i + k * pl.w]) - near[i];
      if (depth > D.DARK_DEPTH && depth < D.DARK_MAX_DEPTH) hit++;
      n++;
    });
    return { region, value: n ? hit / n : 0 };
  });
  out.pores = regions.filter((r) => r.id === "nose" || r.id.startsWith("cheek")).map((r) => poreShare(pl, smooth, r, d));
  const forehead = regions.find((r) => r.id === "forehead");
  if (forehead) out.lines.push(lineShare(pl, forehead, d, [-12, 0, 12]));

  const parts = face.parts;
  if (!parts) return out;
  const sides = ["left", "right"] as const;
  sides.forEach((side, i) => {
    const out1 = side === "left" ? -1 : 1;
    const c = parts.eyeCorners[i];
    const xs = [c.x + out1 * 0.09 * d, c.x + out1 * 0.23 * d];
    const corner = { left: Math.min(...xs), right: Math.max(...xs), top: c.y - 0.04 * d, bottom: c.y + 0.16 * d };
    // A turned head hides one corner behind the edge of the face.
    if (inside(c.x + out1 * 0.25 * d, c.y, parts.outline)) {
      out.lines.push(lineShare(pl, { id: `eye_corner_${side}`, label: `Eye corner, ${side} of photo`, box: corner }, d, [-35, -18, 0, 18, 35]));
    }

    const lid = parts.lowerLids[i];
    const strip = (from: number, to: number) => ({ left: lid.x - 0.17 * d, right: lid.x + 0.17 * d, top: lid.y + from * d, bottom: lid.y + to * d });
    const light = (box: Box) => {
      const v: number[] = [];
      each(pl, box, 0, (j) => v.push(pl.L[j]));
      return middle(v);
    };
    const under = strip(0.1, 0.24);
    out.underEyes.push({
      region: { id: `under_eye_${side}`, label: `Under eye, ${side} of photo`, box: under },
      value: Math.max(0, light(strip(0.42, 0.6)) - light(under)),
    });
  });

  const mask = new Uint8Array(pl.w * pl.h);
  fill(mask, pl, grow(parts.lips, -0.03 * d), 1);
  fill(mask, pl, grow(parts.mouth, 0.03 * d), 0);
  const base = blur(pl.L, pl.w, pl.h, Math.max(2, Math.round(0.018 * d)));
  let sum = 0;
  let n = 0;
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    // Capped, so a line of gloss or an edge doesn't decide the result.
    sum += Math.min(6, Math.abs(smooth[i] - base[i]));
    n++;
  }
  if (n > 60) {
    const xs = parts.lips.map((p) => p.x);
    const ys = parts.lips.map((p) => p.y);
    const box = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
    out.lips = { region: { id: "lips", label: "Lips", box }, value: sum / n };
  }
  return out;
}
