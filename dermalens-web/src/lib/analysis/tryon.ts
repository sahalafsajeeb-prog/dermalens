"use client";

import type { FaceFit } from "../hair";
import { findHair } from "./pipeline";
import type { FromWorker, ToWorker } from "./tryon.worker";

const [WIDTH, HEIGHT] = [560, 700];

/** One person's photo, cropped to a portrait, with every style fitted to it on request. */
export interface TryOn {
  /** The cropped photo as a JPEG data URL. */
  photo: string;
  /** Calls back with an object URL for each style, or null when it couldn't be made. */
  dress: (styles: string[], onReady: (style: string, url: string | null) => void) => void;
  /** Drops the photo and every picture made from it. */
  close: () => void;
}

/** If this browser can't do it, every style comes back as null and the page keeps the ordinary photos. */
export async function startTryOn(photo: HTMLCanvasElement, fit: FaceFit): Promise<TryOn> {
  const face = Math.hypot(fit.right.x - fit.left.x, fit.right.y - fit.left.y);
  const w = Math.min(photo.width, photo.height * 0.8, face * 2.5);
  const h = w / 0.8;
  const x = Math.max(0, Math.min(photo.width - w, (fit.left.x + fit.right.x) / 2 - w / 2));
  const y = Math.max(0, Math.min(photo.height - h, fit.top.y - h * 0.27));
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(photo, x, y, w, h, 0, 0, WIDTH, HEIGHT);
  const url = canvas.toDataURL("image/jpeg", 0.9);

  const urls = new Set<string>();
  const waiting = new Map<string, (style: string, url: string | null) => void>();
  let worker: Worker | null = null;
  const fail = () => {
    worker?.terminate();
    worker = null;
    for (const [style, done] of waiting) done(style, null);
    waiting.clear();
  };
  try {
    const hair = await findHair(canvas);
    const { data } = ctx.getImageData(0, 0, WIDTH, HEIGHT);
    worker = new Worker(new URL("./tryon.worker.ts", import.meta.url), { type: "module" });
    worker.onerror = fail;
    worker.onmessage = ({ data: { style, blob } }: MessageEvent<FromWorker>) => {
      const done = waiting.get(style);
      waiting.delete(style);
      if (!done) return;
      const made = blob ? URL.createObjectURL(blob) : null;
      if (made) urls.add(made);
      done(style, made);
    };
    const outline = fit.outline.map((p): [number, number] => [((p.x - x) * WIDTH) / w, ((p.y - y) * HEIGHT) / h]);
    worker.postMessage({ photo: { width: WIDTH, height: HEIGHT, data }, hair, outline } satisfies ToWorker, [data.buffer, hair.buffer]);
  } catch {
    worker = null;
  }
  return {
    photo: url,
    dress: (styles, onReady) => {
      for (const style of styles) {
        if (!worker) onReady(style, null);
        else {
          waiting.set(style, onReady);
          worker.postMessage({ style } satisfies ToWorker);
        }
      }
    },
    close: () => {
      waiting.clear();
      worker?.terminate();
      worker = null;
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    },
  };
}
