// Turns MediaPipe face-mesh points into the few places the analysis needs. Location only, no identity.

import type { DetectedFace, Point } from "../types";
import { OUTLINE_POINTS } from "./tryon-core";

// Face-mesh indices (subject-relative, so A/B rather than left/right).
const IDX = {
  EYE_A: [33, 133],
  EYE_B: [362, 263],
  NOSE_TIP: [1],
  MOUTH_LEFT: [61],
  MOUTH_RIGHT: [291],
  CHEEK_A: [205],
  CHEEK_B: [425],
} as const;

const LIPS = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185];
const MOUTH = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191];
/** Brow and eye together, round the outside. */
const EYE_A = [70, 63, 105, 66, 107, 133, 155, 154, 153, 145, 144, 163, 7, 33];
const EYE_B = [300, 293, 334, 296, 336, 362, 382, 381, 380, 374, 373, 390, 249, 263];
const NOSTRILS = [48, 64, 98, 97, 2, 326, 327, 294, 278, 4];

export function describeFaces(faces: { x: number; y: number }[][], w: number, h: number): DetectedFace[] {
  return faces.map((points) => {
    const px = (i: number): Point => ({ x: points[i].x * w, y: points[i].y * h });
    const at = (ids: readonly number[]): Point => ({
      x: (ids.reduce((s, i) => s + points[i].x, 0) / ids.length) * w,
      y: (ids.reduce((s, i) => s + points[i].y, 0) / ids.length) * h,
    });
    const xs = points.map((p) => p.x * w);
    const ys = points.map((p) => p.y * h);
    const inOrder = (a: Point, b: Point): [Point, Point] => (a.x <= b.x ? [a, b] : [b, a]);
    return {
      box: { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) },
      landmarks: {
        EYE_A: at(IDX.EYE_A),
        EYE_B: at(IDX.EYE_B),
        NOSE_TIP: at(IDX.NOSE_TIP),
        MOUTH_LEFT: at(IDX.MOUTH_LEFT),
        MOUTH_RIGHT: at(IDX.MOUTH_RIGHT),
        CHEEK_A: at(IDX.CHEEK_A),
        CHEEK_B: at(IDX.CHEEK_B),
      },
      parts: {
        outline: OUTLINE_POINTS.map(px),
        lips: LIPS.map(px),
        mouth: MOUTH.map(px),
        eyes: [EYE_A.map(px), EYE_B.map(px)],
        nostrils: NOSTRILS.map(px),
        lowerLids: inOrder(px(145), px(374)),
        eyeCorners: inOrder(px(33), px(263)),
      },
    };
  });
}
