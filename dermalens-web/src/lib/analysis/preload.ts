"use client";

// Fetches the scan's own files ahead of time so they are in the browser cache when the scan needs them.
// Nothing runs and no camera or photo is involved. Kept apart from pipeline.ts so pages that only
// preload don't load the analysis code.

const FACE = ["/mediapipe/wasm/vision_wasm_internal.js", "/mediapipe/wasm/vision_wasm_internal.wasm", "/models/face_landmarker.task"];
const HAIR = ["/models/hair_segmenter.tflite"];

let started: Promise<void> | null = null;

async function get(url: string, priority: RequestPriority) {
  const res = await fetch(url, { priority });
  if (!res.ok) throw new Error(url);
  await res.arrayBuffer(); // read to the end, or the browser may not keep it
}

/** Side by side, as the face model would otherwise wait for its runtime. Safe to call more than once. */
export function downloadScanFiles(priority: RequestPriority = "auto"): Promise<void> {
  started ??= Promise.all(FACE.map((u) => get(u, priority)))
    .then(() => Promise.all(HAIR.map((u) => get(u, "low"))))
    .then(() => undefined)
    .catch(() => {
      started = null; // the scan fetches them itself, and a later page may try again
    });
  return started;
}

/** About 8 MB, so not on data saver or a slow connection. Waits until the page itself has settled. */
export function downloadScanFilesWhenIdle(): () => void {
  const link = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string; type?: string } }).connection;
  const speed = link?.effectiveType ?? "4g";
  // Good Wi-Fi far from the server is often reported as "3g", so that only counts on mobile data.
  if (link?.saveData || speed.endsWith("2g") || (speed === "3g" && link?.type === "cellular")) return () => undefined;
  const t = window.setTimeout(() => void downloadScanFiles("low"), 1500);
  return () => window.clearTimeout(t);
}
