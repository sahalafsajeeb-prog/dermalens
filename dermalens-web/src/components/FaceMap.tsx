"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { ChevronsLeftRight } from "lucide-react";
import { COLOUR, SHORT, readingsIn } from "@/lib/analysis/report";
import type { AnalysisResult, Box, IndicatorKind, Point, ZoneId } from "@/lib/types";

/** Width over height of the shown photo. */
const SHAPE = 0.92;

/** A close portrait around the face, or the largest one around the middle until the face is known. */
function portrait(w: number, h: number, face?: Box): Box {
  let cw = Math.min(w, h * SHAPE);
  let ch = Math.min(h, w / SHAPE);
  if (face) {
    const close = Math.max((face.right - face.left) * 1.55, (face.bottom - face.top) * 1.35 * SHAPE);
    if (close < cw) [cw, ch] = [close, close / SHAPE];
    if (face.right - face.left > cw) cw = w;
    if (face.bottom - face.top > ch) ch = h;
  }
  const cx = face ? (face.left + face.right) / 2 : w / 2;
  const cy = face ? (face.top + face.bottom) / 2 : h / 2;
  const left = Math.min(Math.max(0, cx - cw / 2), w - cw);
  const top = Math.min(Math.max(0, cy - ch / 2), h - ch);
  return { left, top, right: left + cw, bottom: top + ch };
}

/** A closed curve through the middle of every side, so the areas have soft corners. */
function softPath(p: Point[]): string {
  const mid = (a: Point, b: Point) => `${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2).toFixed(1)}`;
  const curves = p.map((a, i) => `Q${a.x.toFixed(1)} ${a.y.toFixed(1)} ${mid(a, p[(i + 1) % p.length])}`);
  return `M${mid(p[p.length - 1], p[0])}${curves.join("")}Z`;
}

/**
 * The photo still in memory, with the plain half on the left and the skin map on the right of a line that can be
 * dragged. Each area takes the colour of its strongest reading, or of the one reading picked.
 */
export function FaceMap({ image, result, kind }: { image: HTMLCanvasElement; result?: AnalysisResult; kind: IndicatorKind | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const id = useId().replace(/\W/g, "");
  const [line, setLine] = useState(50);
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

  const zones = result?.zones
    ? (Object.entries(result.zones) as [ZoneId, Point[]][]).flatMap(([zone, points]) => {
        const readings = readingsIn(result, zone);
        const shown = kind ? readings.find((r) => r.kind === kind) : readings[0];
        return shown ? [{ zone, points, ...shown }] : [];
      })
    : [];
  const spots = result?.indicators.find((i) => i.kind === "BLEMISHES");
  const marks = (!kind || kind === "BLEMISHES") && spots?.available ? (spots.marks ?? []) : [];
  const legend = [...new Set([...(marks.length ? (["BLEMISHES"] as const) : []), ...zones.map((z) => z.kind)])];
  const unit = w / 100;

  return (
    <figure>
      <div className="relative overflow-hidden rounded-lg bg-sunk" style={{ aspectRatio: `${w} / ${h}` }}>
        <canvas ref={ref} className="size-full" aria-label="Your photo" role="img" />
        {result ? (
          <>
            <svg aria-hidden viewBox={`${left} ${top} ${w} ${h}`} className="absolute inset-0 size-full" style={{ clipPath: `inset(0 0 0 ${line}%)` }}>
              <defs>
                {legend.map((k) => (
                  <pattern key={k} id={`${id}${k}`} width={unit * 1.7} height={unit * 1.7} patternUnits="userSpaceOnUse">
                    <circle cx={unit * 0.85} cy={unit * 0.85} r={unit * 0.24} fill={COLOUR[k]} />
                  </pattern>
                ))}
              </defs>
              {zones.map((z) => {
                const d = softPath(z.points);
                return (
                  <g key={z.zone}>
                    <path d={d} fill={COLOUR[z.kind]} fillOpacity={0.28 + 0.34 * z.level} stroke="#fff" strokeOpacity={0.75} strokeWidth={unit * 0.35} />
                    <path d={d} fill={`url(#${id}${z.kind})`} fillOpacity={0.35 + 0.5 * z.level} />
                  </g>
                );
              })}
              {marks.map((b) => (
                <circle
                  key={`${b.left}-${b.top}`}
                  cx={(b.left + b.right) / 2}
                  cy={(b.top + b.bottom) / 2}
                  r={Math.max(unit * 1.3, Math.max(b.right - b.left, b.bottom - b.top) * 0.9)}
                  fill="none"
                  stroke={COLOUR.BLEMISHES}
                  strokeWidth={unit * 0.55}
                />
              ))}
            </svg>
            <input
              type="range"
              min={0}
              max={100}
              value={line}
              onChange={(e) => setLine(Number(e.target.value))}
              aria-label="Move the line between your photo and the skin map"
              aria-valuetext={`Map covers ${100 - line}% of the photo`}
              className="peer absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_4px_rgb(0_0_0/0.35)] peer-focus-visible:w-1 peer-focus-visible:bg-primary"
              style={{ left: `${line}%` }}
            >
              <span className="absolute bottom-4 left-1/2 grid size-9 -translate-x-1/2 place-items-center rounded-full bg-white text-[#3a1a24] shadow-[0_2px_8px_rgb(0_0_0/0.3)]">
                <ChevronsLeftRight size={18} />
              </span>
            </span>
          </>
        ) : null}
      </div>
      {result ? (
        <figcaption>
          {legend.length ? (
            <ul role="list" className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[0.875rem]">
              {legend.map((k) => (
                <li key={k} className="inline-flex items-center gap-1.5">
                  <span aria-hidden className="size-2.5 rounded-full" style={{ background: COLOUR[k] }} />
                  {SHORT[k]}
                </li>
              ))}
            </ul>
          ) : null}
          <p className="mt-2 text-[0.875rem] leading-snug text-muted">
            {!zones.length && !marks.length
              ? "This reading isn't tied to an area on the map."
              : kind
                ? "Stronger colour means a stronger reading."
                : "Each area shows its strongest reading. Stronger colour means a stronger reading."}{" "}
            Drag the line to compare.
          </p>
        </figcaption>
      ) : null}
    </figure>
  );
}
