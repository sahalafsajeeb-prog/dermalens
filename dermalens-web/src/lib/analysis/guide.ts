// Live framing guidance: where is the face relative to the on-screen circle, and what should change?
// Limits sit slightly inside the engine's own gates, so a frame accepted here should pass there too.

import type { DetectedFace, QualityIssue } from "../types";
import { Q, WORKING_MAX_SIDE } from "./engine";

export type Guidance =
  | "NO_FACE"
  | "MULTIPLE_FACES"
  | "CLOSER"
  | "FURTHER"
  | "LEFT"
  | "RIGHT"
  | "UP"
  | "DOWN"
  | "LOOK_STRAIGHT"
  | "LEVEL"
  | "TOO_DARK"
  | "TOO_BRIGHT"
  | "UNEVEN"
  | "HOLD";

/** The circle is drawn in a 100-unit square centred on the preview, as wide as its shorter side. */
export const CIRCLE_RADIUS = 40;

const FACE_MIN_HEIGHT = 44;
const FACE_MAX_HEIGHT = 70;
const MAX_OFFSET = 8;
const MIN_WIDTH_FRACTION = Q.MIN_FACE_WIDTH_FRACTION + 0.02;
const MIN_WIDTH_PX = Q.MIN_FACE_WIDTH_PX + 10;
const MAX_YAW = Q.MAX_YAW_RATIO * 0.85;
const MAX_ROLL = Q.MAX_ROLL_DEGREES * 0.8;

export interface FrameView {
  /** Size of the frame the faces were found in. */
  frameW: number;
  frameH: number;
  /** Size of the preview box, which shows the frame with object-fit: cover. */
  viewW: number;
  viewH: number;
  /** Full camera resolution, to know how large the face will be in the captured photo. */
  videoW: number;
  videoH: number;
  mirrored: boolean;
  /** Already holding: loosen position limits a little so tiny movements don't restart the count. */
  holding: boolean;
}

export function guide(faces: DetectedFace[], light: QualityIssue[], v: FrameView): Guidance {
  if (faces.length === 0) return "NO_FACE";
  if (faces.length > 1) return "MULTIPLE_FACES";
  const { box, landmarks } = faces[0];
  const slack = v.holding ? 1.25 : 1;

  const cover = Math.max(v.viewW / v.frameW, v.viewH / v.frameH);
  const unit = (cover * 100) / Math.min(v.viewW, v.viewH);
  const faceW = box.right - box.left;
  const faceH = (box.bottom - box.top) * unit;
  const dx = ((box.left + box.right) / 2 - v.frameW / 2) * unit * (v.mirrored ? -1 : 1);
  const dy = ((box.top + box.bottom) / 2 - v.frameH / 2) * unit;

  const captureScale = Math.min(1, WORKING_MAX_SIDE / Math.max(v.videoW, v.videoH));
  const captureFaceW = (faceW / v.frameW) * v.videoW * captureScale;

  if (faceH > FACE_MAX_HEIGHT * (v.holding ? 1.06 : 1)) return "FURTHER";
  if (faceH < FACE_MIN_HEIGHT / slack || faceW / v.frameW < MIN_WIDTH_FRACTION || captureFaceW < MIN_WIDTH_PX) return "CLOSER";
  if (Math.abs(dx) > MAX_OFFSET * slack && Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? "LEFT" : "RIGHT";
  if (Math.abs(dy) > MAX_OFFSET * slack) return dy > 0 ? "UP" : "DOWN";

  const a = landmarks.EYE_A;
  const b = landmarks.EYE_B;
  const nose = landmarks.NOSE_TIP;
  if (!a || !b || !nose) return "LOOK_STRAIGHT";
  const eyes = Math.hypot(b.x - a.x, b.y - a.y);
  const angle = Math.abs((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI);
  if (Math.min(angle, 180 - angle) > MAX_ROLL) return "LEVEL";
  if (eyes === 0 || Math.abs(nose.x - (a.x + b.x) / 2) / eyes > MAX_YAW) return "LOOK_STRAIGHT";

  if (light.includes("TOO_DARK")) return "TOO_DARK";
  if (light.includes("OVEREXPOSED")) return "TOO_BRIGHT";
  if (light.includes("UNEVEN_LIGHTING")) return "UNEVEN";
  return "HOLD";
}

const COMMON: Record<Exclude<Guidance, "LEFT" | "RIGHT" | "UP" | "DOWN" | "CLOSER" | "FURTHER">, string> = {
  NO_FACE: "Put your face inside the circle",
  MULTIPLE_FACES: "Only one face, please",
  LOOK_STRAIGHT: "Look straight at the camera",
  LEVEL: "Keep your head level",
  TOO_DARK: "Too dark. Face a window or lamp",
  TOO_BRIGHT: "Too bright. Step out of direct light",
  UNEVEN: "Turn so light falls evenly on your face",
  HOLD: "Perfect, hold still",
};

/** The preview is a mirror on the front camera; on the rear camera you move the camera instead. */
export function guidanceText(g: Guidance, mirrored: boolean): string {
  switch (g) {
    case "CLOSER":
      return mirrored ? "Move closer" : "Move the camera closer";
    case "FURTHER":
      return mirrored ? "Move back a little" : "Move the camera back a little";
    case "LEFT":
      return mirrored ? "Move a little to your left" : "Point the camera a little to the right";
    case "RIGHT":
      return mirrored ? "Move a little to your right" : "Point the camera a little to the left";
    case "UP":
      return mirrored ? "Move up a little" : "Point the camera a little lower";
    case "DOWN":
      return mirrored ? "Move down a little" : "Point the camera a little higher";
    default:
      return COMMON[g];
  }
}
