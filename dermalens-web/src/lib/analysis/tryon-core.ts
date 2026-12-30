// Hair try-on: plain pixel work with no browser or model code, so it can be checked on its own.
// A cut-out of real hair is fitted to the face outline, tinted to the person's own hair colour and
// laid over their photo, after their own hair has been filled in. A preview, not a prediction.

export interface Pixels {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}
export type Pair = [x: number, y: number];
export interface Tone {
  mean: [number, number, number];
  /** Spread of the lightness, 0 to 255. */
  spread: number;
}

/** Face-mesh points round the outline of the face, in order from the top of the forehead. */
export const OUTLINE_POINTS = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93,
  234, 127, 162, 21, 54, 103, 67, 109,
];
const [TOP, RIGHT, CHIN, LEFT] = [0, 8, 18, 28];

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const luma = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

function insidePolygon(x: number, y: number, poly: Pair[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** Repeated box blur, near enough to a Gaussian. */
export function blur(src: Float32Array, w: number, h: number, r: number, passes = 2): Float32Array {
  let a = src;
  for (let p = 0; p < passes; p++) {
    const b = new Float32Array(a.length);
    for (let y = 0; y < h; y++) {
      let sum = 0;
      for (let x = -r; x <= r; x++) sum += a[y * w + clamp(x, 0, w - 1)];
      for (let x = 0; x < w; x++) {
        b[y * w + x] = sum / (2 * r + 1);
        sum += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)];
      }
    }
    const c = new Float32Array(a.length);
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let y = -r; y <= r; y++) sum += b[clamp(y, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) {
        c[y * w + x] = sum / (2 * r + 1);
        sum += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
      }
    }
    a = c;
  }
  return a;
}

/** Fills pixels of low weight from the surrounding known ones, coarse to fine. */
export function fillFrom(img: Pixels, known: Float32Array): Float32Array {
  type Level = { w: number; h: number; c: Float32Array };
  const { width, height, data } = img;
  const first = new Float32Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const k = known[i];
    for (let n = 0; n < 3; n++) first[i * 4 + n] = data[i * 4 + n] * k;
    first[i * 4 + 3] = k;
  }
  const levels: Level[] = [{ w: width, h: height, c: first }];
  while (Math.max(levels.at(-1)!.w, levels.at(-1)!.h) > 1) {
    const { w, h, c } = levels.at(-1)!;
    const [W, H] = [Math.ceil(w / 2), Math.ceil(h / 2)];
    const C = new Float32Array(W * H * 4);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const s = (y * w + x) * 4;
        const t = ((y >> 1) * W + (x >> 1)) * 4;
        for (let n = 0; n < 4; n++) C[t + n] += c[s + n];
      }
    // Keep the weight at most 1, so the nearest known pixels win over far ones.
    for (let t = 0; t < C.length; t += 4)
      if (C[t + 3] > 1) {
        const k = 1 / C[t + 3];
        for (let n = 0; n < 4; n++) C[t + n] *= k;
      }
    levels.push({ w: W, h: H, c: C });
  }
  for (let l = levels.length - 2; l >= 0; l--) {
    const { w, h, c } = levels[l];
    const up = levels[l + 1];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const s = (y * w + x) * 4;
        const miss = 1 - c[s + 3];
        if (miss <= 0) continue;
        const fx = clamp((x - 0.5) / 2, 0, up.w - 1);
        const fy = clamp((y - 0.5) / 2, 0, up.h - 1);
        const [x0, y0] = [fx | 0, fy | 0];
        const [x1, y1] = [Math.min(up.w - 1, x0 + 1), Math.min(up.h - 1, y0 + 1)];
        const [ax, ay] = [fx - x0, fy - y0];
        for (let n = 0; n < 4; n++) {
          const v =
            (up.c[(y0 * up.w + x0) * 4 + n] * (1 - ax) + up.c[(y0 * up.w + x1) * 4 + n] * ax) * (1 - ay) +
            (up.c[(y1 * up.w + x0) * 4 + n] * (1 - ax) + up.c[(y1 * up.w + x1) * 4 + n] * ax) * ay;
          c[s + n] += v * miss;
        }
      }
  }
  return first;
}

/** Average colour and contrast of the pixels a mask covers, or null when there is too little hair to judge. */
export function toneOf(img: Pixels, mask: Float32Array): Tone | null {
  const sum = [0, 0, 0];
  let n = 0;
  let l1 = 0;
  let l2 = 0;
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] < 0.9) continue;
    const [r, g, b] = [img.data[i * 4], img.data[i * 4 + 1], img.data[i * 4 + 2]];
    sum[0] += r;
    sum[1] += g;
    sum[2] += b;
    const l = luma(r, g, b);
    l1 += l;
    l2 += l * l;
    n++;
  }
  if (n < mask.length * 0.004) return null;
  return { mean: [sum[0] / n, sum[1] / n, sum[2] / n], spread: Math.sqrt(Math.max(1, l2 / n - (l1 / n) ** 2)) };
}

/**
 * The photo with the person's own hair filled in: skin inside the outline of the head, and whatever
 * is around it elsewhere. Only the parts a new style leaves uncovered are ever seen.
 */
export function withoutHair(photo: Pixels, hair: Float32Array, outline: Pair[]): Pixels {
  const { width: w, height: h, data } = photo;
  const face = Math.hypot(outline[RIGHT][0] - outline[LEFT][0], outline[RIGHT][1] - outline[LEFT][1]);
  // Head: the face outline, with its upper half stretched up to the crown.
  const midY = (outline[RIGHT][1] + outline[LEFT][1]) / 2;
  const rise = 1.55;
  const midX = (outline[RIGHT][0] + outline[LEFT][0]) / 2;
  // Slightly wider than the face, so no background shows between the skin and a new hairline.
  const head = outline.map(([x, y]): Pair => [midX + (x - midX) * (y < midY ? 1.06 : 1.02), y < midY ? midY + (y - midY) * rise : y]);
  const wide = blur(hair, w, h, Math.max(2, Math.round(face * 0.02)));
  const skinKnown = new Float32Array(w * h);
  const restKnown = new Float32Array(w * h);
  const inHead = new Float32Array(w * h);
  const chin = outline[CHIN][1];
  // Average skin colour, so the neck isn't smeared into the background.
  const tint = [0, 0, 0];
  let count = 0;
  for (let y = Math.round(midY); y < Math.min(h, chin); y += 2)
    for (let x = Math.max(0, Math.round(outline[LEFT][0])); x < Math.min(w, outline[RIGHT][0]); x += 2) {
      const i = y * w + x;
      if (hair[i] > 0.1 || !insidePolygon(x, y, outline)) continue;
      for (let n = 0; n < 3; n++) tint[n] += data[i * 4 + n];
      count++;
    }
  const total = Math.max(1, tint[0] + tint[1] + tint[2]);
  // Compared by hue, so a neck in shadow still counts as skin.
  const isSkin = (i: number) => {
    const sum = data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2];
    return count > 0 && sum > 60 && Math.abs(data[i * 4] / sum - tint[0] / total) < 0.07 && Math.abs(data[i * 4 + 2] / sum - tint[2] / total) < 0.07;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const free = wide[i] < 0.04 ? 1 : 0;
      const isHead = insidePolygon(x, y, head);
      inHead[i] = isHead ? 1 : 0;
      if (isHead) skinKnown[i] = free && insidePolygon(x, y, outline) ? 1 : 0;
      else restKnown[i] = free && !(y < chin && Math.abs(x - outline[TOP][0]) < face * 0.56 && y > outline[TOP][1]) && !isSkin(i) ? 1 : 0;
    }
  const skin = fillFrom(photo, skinKnown);
  const rest = fillFrom(photo, restKnown);
  const soft = blur(inHead, w, h, Math.max(1, Math.round(face * 0.012)));
  const out = new Uint8ClampedArray(data);
  for (let i = 0; i < w * h; i++) {
    const a = clamp(wide[i] * 6, 0, 1);
    if (!a) continue;
    // A little grain, so filled areas don't look airbrushed next to the photo.
    const grain = (Math.random() - 0.5) * 5;
    for (let n = 0; n < 3; n++) {
      const tone = count ? skin[i * 4 + n] * 0.6 + (tint[n] / count) * 0.4 : skin[i * 4 + n];
      const f = tone * soft[i] + rest[i * 4 + n] * (1 - soft[i]) + grain;
      out[i * 4 + n] = data[i * 4 + n] * (1 - a) + f * a;
    }
  }
  return { width: w, height: h, data: out };
}

/** Maps a point of the photo to the cut-out: best overall fit, then eased so the two outlines meet. */
function fitter(to: Pair[], from: Pair[]): (x: number, y: number) => Pair {
  // Weight the upper half: that is where the hairline sits.
  const midY = (to[RIGHT][1] + to[LEFT][1]) / 2;
  const weight = to.map(([, y]) => (y <= midY + 2 ? 1 : 0.35));
  const total = weight.reduce((a, b) => a + b, 0);
  const mean = (p: Pair[], k: 0 | 1) => p.reduce((s, v, i) => s + v[k] * weight[i], 0) / total;
  const [ax, ay, bx, by] = [mean(to, 0), mean(to, 1), mean(from, 0), mean(from, 1)];
  let re = 0;
  let im = 0;
  let size = 0;
  to.forEach(([x, y], i) => {
    const [px, py, qx, qy] = [x - ax, y - ay, from[i][0] - bx, from[i][1] - by];
    re += weight[i] * (px * qx + py * qy);
    im += weight[i] * (px * qy - py * qx);
    size += weight[i] * (px * px + py * py);
  });
  re /= size;
  im /= size;
  const base = (x: number, y: number): Pair => [bx + re * (x - ax) - im * (y - ay), by + im * (x - ax) + re * (y - ay)];
  const rest = to.map(([x, y], i): Pair => {
    const [u, v] = base(x, y);
    return [from[i][0] - u, from[i][1] - v];
  });
  const face = Math.hypot(to[RIGHT][0] - to[LEFT][0], to[RIGHT][1] - to[LEFT][1]);
  const near = (face * 0.12) ** 2;
  const reach = (face * 0.9) ** 2;
  return (x, y) => {
    let sum = 0;
    let dx = 0;
    let dy = 0;
    let closest = Infinity;
    for (let i = 0; i < to.length; i++) {
      const d = (x - to[i][0]) ** 2 + (y - to[i][1]) ** 2;
      const k = 1 / (d + near);
      sum += k;
      dx += rest[i][0] * k;
      dy += rest[i][1] * k;
      if (d < closest) closest = d;
    }
    const ease = 1 / (1 + closest / reach);
    const [u, v] = base(x, y);
    return [u + (dx / sum) * ease, v + (dy / sum) * ease];
  };
}

export interface CutOut {
  image: Pixels;
  outline: Pair[];
  tone: Tone;
}

/** Lays a cut-out over the prepared photo. `tone` is the person's own hair colour, if it could be read. */
export function wear(base: Pixels, outline: Pair[], tone: Tone | null, hair: CutOut): Pixels {
  const { width: w, height: h } = base;
  const { width: W, height: H, data: src } = hair.image;
  const map = fitter(outline, hair.outline);
  // The fit is smooth, so it is worked out on a coarse grid and interpolated.
  const step = 8;
  const gw = Math.ceil(w / step) + 1;
  const gh = Math.ceil(h / step) + 1;
  const grid = new Float32Array(gw * gh * 2);
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++) {
      const [u, v] = map(i * step, j * step);
      grid[(j * gw + i) * 2] = u;
      grid[(j * gw + i) * 2 + 1] = v;
    }
  const from = hair.tone;
  const to = tone ?? from;
  const fromL = luma(...from.mean);
  const contrast = tone ? clamp(to.spread / from.spread, 0.55, 1.8) : 1;
  const layer = new Float32Array(w * h * 3);
  const alpha = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [gx, gy] = [(x / step) | 0, (y / step) | 0];
      const [fx, fy] = [x / step - gx, y / step - gy];
      const g = (gy * gw + gx) * 2;
      const at = (n: 0 | 1) =>
        (grid[g + n] * (1 - fx) + grid[g + 2 + n] * fx) * (1 - fy) + (grid[g + gw * 2 + n] * (1 - fx) + grid[g + gw * 2 + 2 + n] * fx) * fy;
      const [u, v] = [at(0), at(1)];
      if (u < 0 || v < 0 || u >= W - 1 || v >= H - 1) continue;
      const [x0, y0] = [u | 0, v | 0];
      const [ax, ay] = [u - x0, v - y0];
      let [a, r, gr, b] = [0, 0, 0, 0];
      for (let k = 0; k < 4; k++) {
        const s = ((y0 + (k >> 1)) * W + x0 + (k & 1)) * 4;
        const m = (k & 1 ? ax : 1 - ax) * (k >> 1 ? ay : 1 - ay) * (src[s + 3] / 255);
        a += m;
        r += src[s] * m;
        gr += src[s + 1] * m;
        b += src[s + 2] * m;
      }
      if (a < 0.004) continue;
      const i = y * w + x;
      alpha[i] = a;
      const l = luma(r / a, gr / a, b / a) - fromL;
      const own = [r / a, gr / a, b / a];
      for (let n = 0; n < 3; n++) {
        // Shade follows the cut-out and colour follows the person; highlights keep a little of their hue.
        const shade = to.mean[n] * (1 + (l * contrast) / Math.max(38, luma(...to.mean)));
        const kept = tone ? own[n] - from.mean[n] - l : 0;
        layer[i * 3 + n] = tone ? shade + kept * 0.12 : own[n];
      }
    }
  const face = Math.hypot(outline[RIGHT][0] - outline[LEFT][0], outline[RIGHT][1] - outline[LEFT][1]);
  const shadow = blur(alpha, w, h, Math.max(2, Math.round(face * 0.03)));
  const drop = Math.round(face * 0.025);
  const out = new Uint8ClampedArray(base.data);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const shade = 1 - 0.3 * shadow[Math.max(0, y - drop) * w + x];
      for (let n = 0; n < 3; n++) out[i * 4 + n] = base.data[i * 4 + n] * shade * (1 - alpha[i]) + layer[i * 3 + n] * alpha[i];
    }
  return { width: w, height: h, data: out };
}
