"use client";

import type { FaceLandmarker as FaceLandmarkerType, FaceLandmarkerResult, ImageSegmenter as ImageSegmenterType } from "@mediapipe/tasks-vision";
import type { AnalysisOutcome, AnalysisStage, DetectedFace, Point, QualityIssue } from "../types";
import type { FaceFit } from "../hair";
import { downloadScanFiles } from "./preload";
import { OUTLINE_POINTS } from "./tryon-core";
import { Q, WORKING_MAX_SIDE, faceGate, qualityGate, runEngine, type PixelImage } from "./engine";

// Browser-side pipeline. MediaPipe Face Landmarker (Apache-2.0) runs from files bundled
// in /public, so no image or request ever leaves the device. It is used only for face
// location and landmarks; it is not a skin classifier and computes no identity.

let landmarkerPromise: Promise<FaceLandmarkerType> | null = null;

function getLandmarker(): Promise<FaceLandmarkerType> {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
      const fileset = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
      return FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: "/models/face_landmarker.task", delegate: "CPU" },
        runningMode: "IMAGE",
        // Two, so that a second face in the frame can be detected and rejected.
        numFaces: 2,
      });
    })();
    landmarkerPromise.catch(() => {
      landmarkerPromise = null;
    });
  }
  return landmarkerPromise;
}

let segmenterPromise: Promise<ImageSegmenterType> | null = null;

/** How surely each pixel is hair, 0 to 1. MediaPipe Hair Segmenter (Apache-2.0), also bundled in /public. */
export async function findHair(canvas: HTMLCanvasElement): Promise<Float32Array> {
  segmenterPromise ??= (async () => {
    const { FilesetResolver, ImageSegmenter } = await import("@mediapipe/tasks-vision");
    const fileset = await FilesetResolver.forVisionTasks("/mediapipe/wasm");
    return ImageSegmenter.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: "/models/hair_segmenter.tflite", delegate: "CPU" },
      runningMode: "IMAGE",
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    });
  })();
  segmenterPromise.catch(() => {
    segmenterPromise = null;
  });
  const result = (await segmenterPromise).segment(canvas);
  const mask = result.confidenceMasks?.at(-1)?.getAsFloat32Array().slice();
  result.close();
  if (mask?.length !== canvas.width * canvas.height) throw new Error("No hair mask");
  return mask;
}

/** Warm the model while the user is lining up the shot. */
export function preloadFaceModel(): void {
  void downloadScanFiles();
  void getLandmarker().catch(() => undefined);
}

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

async function locateFaces(canvas: HTMLCanvasElement): Promise<DetectedFace[]> {
  const landmarker = await getLandmarker();
  return describeFaces(landmarker.detect(canvas), canvas);
}

function describeFaces(result: FaceLandmarkerResult, canvas: HTMLCanvasElement): DetectedFace[] {
  const w = canvas.width;
  const h = canvas.height;
  return result.faceLandmarks.map((points) => {
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (const p of points) {
      left = Math.min(left, p.x * w);
      right = Math.max(right, p.x * w);
      top = Math.min(top, p.y * h);
      bottom = Math.max(bottom, p.y * h);
    }
    const at = (ids: readonly number[]): Point | undefined => {
      const ps = ids.map((i) => points[i]).filter(Boolean);
      if (!ps.length) return undefined;
      return {
        x: (ps.reduce((s, p) => s + p.x, 0) / ps.length) * w,
        y: (ps.reduce((s, p) => s + p.y, 0) / ps.length) * h,
      };
    };
    return {
      box: { left, top, right, bottom },
      landmarks: {
        EYE_A: at(IDX.EYE_A),
        EYE_B: at(IDX.EYE_B),
        NOSE_TIP: at(IDX.NOSE_TIP),
        MOUTH_LEFT: at(IDX.MOUTH_LEFT),
        MOUTH_RIGHT: at(IDX.MOUTH_RIGHT),
        CHEEK_A: at(IDX.CHEEK_A),
        CHEEK_B: at(IDX.CHEEK_B),
      },
    };
  });
}

function scaledCanvas(source: CanvasImageSource, sw: number, sh: number, mirror = false): HTMLCanvasElement {
  const scale = Math.min(1, WORKING_MAX_SIDE / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  if (mirror) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Decodes a picked file in memory (EXIF orientation applied) into a ≤1024 px working copy. */
export async function canvasFromFile(file: File): Promise<HTMLCanvasElement | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const canvas = scaledCanvas(bitmap, bitmap.width, bitmap.height);
    bitmap.close();
    return canvas;
  } catch {
    return null;
  }
}

/** Grabs the current camera frame; front-camera frames are mirrored to match the preview. */
export function canvasFromVideo(video: HTMLVideoElement, mirror: boolean): HTMLCanvasElement {
  return scaledCanvas(video, video.videoWidth, video.videoHeight, mirror);
}

export class AnalysisCancelled extends Error {}

export async function analyse(
  canvas: HTMLCanvasElement,
  onStage: (s: AnalysisStage) => void,
  signal: AbortSignal,
): Promise<AnalysisOutcome> {
  const checkpoint = async () => {
    // Yield so the progress list can paint, then honour cancellation.
    await new Promise((r) => setTimeout(r, 0));
    if (signal.aborted) throw new AnalysisCancelled();
  };

  onStage("PREPARING");
  await checkpoint();
  if (Math.min(canvas.width, canvas.height) < Q.MIN_IMAGE_SIDE) return { kind: "rejected", issues: ["UNSUPPORTED_IMAGE"] };

  onStage("LOCATING_FACE");
  await checkpoint();
  const faces = await locateFaces(canvas);
  await checkpoint();

  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const img: PixelImage = { width: canvas.width, height: canvas.height, data };
  return runEngine(img, faces, onStage, checkpoint);
}

function pixels(canvas: HTMLCanvasElement): PixelImage {
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  return { width: canvas.width, height: canvas.height, data: ctx.getImageData(0, 0, canvas.width, canvas.height).data };
}

const LIVE_WIDTH = 480;

/** One look at the live preview: faces, plus lighting problems on the face. Nothing is kept. */
export async function trackFace(
  video: HTMLVideoElement,
  scratch: HTMLCanvasElement,
): Promise<{ faces: DetectedFace[]; light: QualityIssue[] }> {
  scratch.width = LIVE_WIDTH;
  scratch.height = Math.round((LIVE_WIDTH * video.videoHeight) / video.videoWidth);
  scratch.getContext("2d", { willReadFrequently: true })!.drawImage(video, 0, 0, scratch.width, scratch.height);
  const faces = await locateFaces(scratch);
  const light = faces.length === 1 ? qualityGate(pixels(scratch), faces[0].box).issues : [];
  return { faces, light };
}

/** The same gates the analysis uses, run on a captured frame before it is accepted. */
export async function checkCapture(canvas: HTMLCanvasElement): Promise<QualityIssue[]> {
  const faces = await locateFaces(canvas);
  const issues = faceGate(faces, canvas.width, canvas.height);
  return issues.length ? issues : qualityGate(pixels(canvas), faces[0].box).issues;
}
/** Position and proportions for the hairstyle page. Only distances are measured; nothing is stored. */
export async function measureFace(canvas: HTMLCanvasElement): Promise<{ issues: QualityIssue[] } | { fit: FaceFit }> {
  if (Math.min(canvas.width, canvas.height) < Q.MIN_IMAGE_SIDE) return { issues: ["UNSUPPORTED_IMAGE"] };
  const landmarker = await getLandmarker();
  const result = landmarker.detect(canvas);
  const issues = faceGate(describeFaces(result, canvas), canvas.width, canvas.height);
  if (issues.length) return { issues };
  const at = (i: number): Point => ({ x: result.faceLandmarks[0][i].x * canvas.width, y: result.faceLandmarks[0][i].y * canvas.height });
  const span = (a: number, b: number) => Math.hypot(at(a).x - at(b).x, at(a).y - at(b).y);
  const cheeks = span(234, 454);
  return {
    fit: {
      top: at(10),
      left: at(234),
      right: at(454),
      outline: OUTLINE_POINTS.map(at),
      ratios: { length: span(10, 152) / cheeks, jaw: span(172, 397) / cheeks, forehead: span(54, 284) / cheeks },
    },
  };
}
