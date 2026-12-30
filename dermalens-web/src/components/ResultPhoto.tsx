"use client";

import { useLayoutEffect, useRef } from "react";
import { INDICATOR_TEXT, type AnalysisResult, type Box, type IndicatorKind } from "@/lib/types";

/** Areas with room for a tooltip. The rest are listed beside the photo instead. */
const TIP_NAME: Record<string, string> = {
  forehead: "Forehead",
  cheek_photo_left: "Cheek",
  cheek_photo_right: "Cheek",
  under_eye_left: "Under eye",
  under_eye_right: "Under eye",
  lips: "Lips",
};

/** Tooltip width, and how far it reaches past its dot on the side nearest the nose. */
const TIP = "min(8.75rem, 48%)";
const REACH = "1rem";

/** A close 4:5 portrait around the face, or the largest one around the middle until the face is known. */
function portrait(w: number, h: number, face?: Box): Box {
  let cw = Math.min(w, h * 0.8);
  let ch = Math.min(h, w / 0.8);
  if (face) {
    const close = Math.max((face.right - face.left) * 1.55, (face.bottom - face.top) * 1.4 * 0.8);
    if (close < cw) [cw, ch] = [close, close / 0.8];
  }
  if (face && face.right - face.left > cw) cw = w;
  if (face && face.bottom - face.top > ch) ch = h;
  const cx = face ? (face.left + face.right) / 2 : w / 2;
  const cy = face ? (face.top + face.bottom) / 2 : h / 2;
  const left = Math.min(Math.max(0, cx - cw / 2), w - cw);
  const top = Math.min(Math.max(0, cy - ch / 2), h - ch);
  return { left, top, right: left + cw, bottom: top + ch };
}

/** The photo still in memory, in a picture frame, with each area's value in a tooltip. No heatmap, no score. */
export function ResultPhoto({
  image,
  result,
  showResults,
  kind,
}: {
  image: HTMLCanvasElement;
  /** Missing while the photo is still being measured. */
  result?: AnalysisResult;
  showResults: boolean;
  kind: IndicatorKind | null;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const crop = portrait(image.width, image.height, result?.faceBox);
  const { left, top } = crop;
  const w = crop.right - left;
  const h = crop.bottom - top;

  // Before paint, so the photo doesn't blink when the results arrive.
  useLayoutEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.width = Math.round(w);
    c.height = Math.round(h);
    c.getContext("2d")?.drawImage(image, left, top, w, h, 0, 0, c.width, c.height);
  }, [image, left, top, w, h]);

  const shown = result?.indicators.find((i) => i.kind === kind);
  const reading = showResults && shown?.available ? shown : null;

  return (
    // Green moulding, white mount, thin yellow line. Capped by width so percentages line up with the photo.
    <div
      className="mx-auto w-full rounded-[1.75rem] bg-[#2a3620] p-2.5 shadow-[0_18px_40px_-18px_rgb(34_43_23/0.55)] sm:p-3"
      style={{ maxWidth: `calc(64vh * ${w / h} + 5rem)` }}
    >
      <div className="rounded-[1.125rem] bg-[#fffdf5] p-3.5 sm:p-6">
        <figure className="relative w-full rounded-lg outline-2 outline-offset-4 outline-[#ffd65c]" style={{ aspectRatio: `${w} / ${h}` }}>
          <canvas ref={ref} className="size-full rounded-lg bg-[#e8edda]" aria-label="Your photo" role="img" />
      {reading ? (
        <figcaption>
          <ul role="list">
            {reading.marks?.map((b) => {
              const size = Math.max(b.right - b.left, b.bottom - b.top) * 1.9;
              return (
                <li
                  key={`${b.left}-${b.top}`}
                  aria-hidden
                  className="absolute -translate-1/2 rounded-full border-2 border-white outline-1 outline-[#222b17]"
                  style={{ left: `${(((b.left + b.right) / 2 - left) / w) * 100}%`, top: `${(((b.top + b.bottom) / 2 - top) / h) * 100}%`, width: `max(0.875rem, ${(size / w) * 100}%)`, aspectRatio: 1 }}
                />
              );
            })}
            {reading.areas.filter((a) => a.region.id in TIP_NAME).map((a) => {
              const { id, label, box } = a.region;
              const x = `${(((box.left + box.right) / 2 - left) / w) * 100}%`;
              const y = `${(((box.top + box.bottom) / 2 - top) / h) * 100}%`;
              // The forehead tooltip sits above its dot. Cheek tooltips hang below and outwards, clear of the eyes.
              const forehead = id === "forehead";
              const start = forehead || id === "lips"
                ? `${x} - ${TIP} / 2`
                : id.endsWith("left")
                  ? `${x} - ${TIP} + ${REACH}`
                  : `${x} - ${REACH}`;
              return (
                <li key={id}>
                  <span
                    aria-hidden
                    className="absolute size-2.5 -translate-1/2 rounded-full border-2 border-white bg-[#222b17]"
                    style={{ left: x, top: y }}
                  />
                  <span
                    aria-hidden
                    className="absolute size-3 -translate-1/2 rotate-45 bg-white"
                    style={{ left: x, top: `calc(${y} ${forehead ? "-" : "+"} 0.875rem)` }}
                  />
                  <span
                    className={`absolute rounded-xl bg-white px-2.5 py-1.5 text-center text-[#222b17] ${forehead ? "-translate-y-full" : ""}`}
                    style={{
                      width: TIP,
                      left: `clamp(0px, ${start}, 100% - ${TIP})`,
                      top: `calc(${y} ${forehead ? "-" : "+"} 0.875rem)`,
                    }}
                  >
                    <span className="tabular block text-[0.875rem] leading-tight font-bold">
                      <span aria-hidden>{TIP_NAME[id]}</span>
                      <span className="sr-only">{label}:</span> {a.formatted}
                    </span>
                    <span className="block text-[0.8125rem] leading-tight">{INDICATOR_TEXT[reading.kind].title}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </figcaption>
      ) : null}
        </figure>
      </div>
    </div>
  );
}
