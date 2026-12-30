// Fits the cut-outs off the main thread, so the page stays smooth on phones. Nothing is sent anywhere:
// the only requests are for the cut-outs, which are files of this site.
import CUTS from "./hair-cuts.json";
import { toneOf, wear, withoutHair, type Pair, type Pixels, type Tone } from "./tryon-core";

export type ToWorker = { photo: Pixels; hair: Float32Array; outline: Pair[] } | { style: string };
export type FromWorker = { style: string; blob: Blob | null };

let ready: { base: Pixels; outline: Pair[]; tone: Tone | null } | null = null;

async function dress(style: string): Promise<Blob | null> {
  const cut = (CUTS as unknown as Record<string, { outline: Pair[]; tone: Tone }>)[style];
  if (!ready || !cut) return null;
  const res = await fetch(`/hair-cuts/${style}.webp`);
  if (!res.ok) return null;
  const bitmap = await createImageBitmap(await res.blob());
  const from = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d", { willReadFrequently: true })!;
  from.drawImage(bitmap, 0, 0);
  bitmap.close();
  const image = from.getImageData(0, 0, from.canvas.width, from.canvas.height);
  const { width, height, data } = wear(ready.base, ready.outline, ready.tone, { image, ...cut });
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0);
  return canvas.convertToBlob({ type: "image/jpeg", quality: 0.9 });
}

let queue = Promise.resolve();
self.onmessage = ({ data }: MessageEvent<ToWorker>) => {
  queue = queue.then(async () => {
    if ("photo" in data) {
      ready = { base: withoutHair(data.photo, data.hair, data.outline), outline: data.outline, tone: toneOf(data.photo, data.hair) };
      return;
    }
    const blob = await dress(data.style).catch(() => null);
    self.postMessage({ style: data.style, blob } satisfies FromWorker);
  }).catch(() => undefined);
};
