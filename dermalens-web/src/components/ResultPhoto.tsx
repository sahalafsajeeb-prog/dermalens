"use client";

import { useEffect, useRef } from "react";
import type { AnalysisResult, IndicatorKind, RegionMeasurement } from "@/lib/types";

const SHORT_TITLE: Record<IndicatorKind, string> = {
  COLOUR_VARIATION: "Colour variation",
  REDNESS_LIKE: "Redness-leaning",
  SPOT_LIKE_CONTRAST: "Spot-like contrast",
};

function regionValue(kind: IndicatorKind, m: RegionMeasurement): string {
  if (kind === "COLOUR_VARIATION") return `${m.colourSpread.toFixed(1)} ΔE`;
  if (kind === "REDNESS_LIKE") return `${m.rednessSpread.toFixed(1)} a*`;
  return `${(m.spotFraction * 100).toFixed(1)}%`;
}

/** Tooltip width, and how far it reaches past its dot on the side nearest the nose. */
const TIP = "8.75rem";
const REACH = "1rem";

/** The photo still in memory, with each area's value in a tooltip. No heatmap, no score. */
export function ResultPhoto({
  image,
  result,
  showResults,
  kind,
}: {
  image: HTMLCanvasElement;
  result: AnalysisResult;
  showResults: boolean;
  kind: IndicatorKind | null;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.width = image.width;
    c.height = image.height;
    c.getContext("2d")?.drawImage(image, 0, 0);
  }, [image]);

  const w = image.width;
  const h = image.height;

  return (
    // Capped by width, not height, so percentages always line up with the photo.
    <figure className="relative mx-auto w-full" style={{ aspectRatio: `${w} / ${h}`, maxWidth: `calc(78vh * ${w / h})` }}>
      <canvas ref={ref} className="size-full rounded-[1.5rem] bg-sunk" aria-label="Your photo" role="img" />
      {showResults && kind ? (
        <figcaption>
          <ul role="list">
            {result.measured.map((m) => {
              const { id, label, box } = m.region;
              const x = `${((box.left + box.right) / 2 / w) * 100}%`;
              const y = `${((box.top + box.bottom) / 2 / h) * 100}%`;
              // The forehead tooltip sits above its dot. Cheek tooltips hang below and outwards, clear of the eyes.
              const forehead = id === "forehead";
              const start = forehead
                ? `${x} - ${TIP} / 2`
                : id === "cheek_photo_left"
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
                      <span aria-hidden>{forehead ? "Forehead" : "Cheek"}</span>
                      <span className="sr-only">{label}:</span> {regionValue(kind, m)}
                    </span>
                    <span className="block text-[0.8125rem] leading-tight">{SHORT_TITLE[kind]}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </figcaption>
      ) : null}
    </figure>
  );
}
