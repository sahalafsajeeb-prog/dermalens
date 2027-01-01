"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { Note, SectionTitle } from "@/components/ui";
import { MAIN, SHORT, type Snapshot } from "@/lib/analysis/report";
import type { IndicatorKind } from "@/lib/types";

const fmt = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const ROWS: IndicatorKind[] = [...MAIN, "SHINE", "DARK_CIRCLES", "AREA_DIFFERENCE", "LIPS"];

/** Two photos of the same skin can differ by this much, so smaller changes aren't called a change. */
const SAME = 8;

/** Overall score over time, oldest to newest. Decorative: the table beside it has the numbers. */
export function Trend({ points, className = "" }: { points: number[]; className?: string }) {
  if (points.length < 2) return null;
  const xy = points.map((p, i) => [4 + (i / (points.length - 1)) * 112, 44 - (p / 100) * 40]);
  const path = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  const [x, y] = xy[xy.length - 1];
  return (
    <svg aria-hidden viewBox="0 0 120 48" className={`text-primary ${className}`}>
      <path d={`${path}L116 48L4 48Z`} fill="currentColor" opacity="0.12" />
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x} cy={y} r="3" fill="currentColor" />
    </svg>
  );
}

/** One result beside an earlier one. `earlier` is newest first. */
export function Progress({ current, currentLabel, earlier }: { current: Snapshot; currentLabel: string; earlier: Snapshot[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const before = earlier.find((s) => s.id === picked) ?? earlier[0];
  const row = (label: string, a: number | null | undefined, b: number | null | undefined, strong = false) => {
    const change = a != null && b != null ? b - a : null;
    const word = change === null ? "No match" : Math.abs(change) < SAME ? "Similar" : change > 0 ? "Less visible" : "More visible";
    const Icon = change === null || Math.abs(change) < SAME ? Minus : change > 0 ? ArrowUp : ArrowDown;
    return (
      <tr key={label} className={`border-t border-line ${strong ? "font-bold" : ""}`}>
        <th scope="row" className={`py-2.5 pr-3 text-left ${strong ? "font-bold" : "font-normal"}`}>{label}</th>
        <td className="tabular px-2 text-right">{a ?? "–"}</td>
        <td className="tabular px-2 text-right">{b ?? "–"}</td>
        <td className="py-2.5 pl-2">
          <span className="flex items-center justify-end gap-1.5 text-right text-[0.9375rem]">
            <Icon size={16} aria-hidden className="shrink-0" />
            {strong && change !== null && Math.abs(change) >= SAME ? (change > 0 ? "Higher" : "Lower") : word}
          </span>
        </td>
      </tr>
    );
  };

  return (
    <section aria-labelledby="progress-title">
      <SectionTitle id="progress-title">Progress comparison</SectionTitle>
      {before ? (
        <>
          <label className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.9375rem]">
            Compare with
            <select
              value={before.id}
              onChange={(e) => setPicked(e.target.value)}
              className="min-h-12 rounded-md border border-muted/60 bg-surface px-3 font-semibold"
            >
              {earlier.map((s) => (
                <option key={s.id} value={s.id}>
                  {fmt.format(s.timestamp)}
                </option>
              ))}
            </select>
          </label>
          <table className="mt-3 w-full text-[1rem]">
            <thead>
              <tr className="text-[0.875rem] text-muted">
                <th scope="col" className="py-2 text-left font-normal">Score out of 100</th>
                <th scope="col" className="px-2 text-right font-normal">Before</th>
                <th scope="col" className="px-2 text-right font-normal">{currentLabel}</th>
                <th scope="col" className="pl-3 text-right font-normal">Change</th>
              </tr>
            </thead>
            <tbody>
              {row("Overall", before.overall, current.overall, true)}
              {ROWS.map((k) => row(SHORT[k], before.scores[k], current.scores[k]))}
            </tbody>
          </table>
          <Note className="mt-3">
            Light, camera, angle and make-up change these scores too. For a fairer comparison, use the same place, light and distance each time.
          </Note>
        </>
      ) : (
        <p className="mt-2 max-w-[56ch] leading-relaxed text-muted">
          There&rsquo;s no earlier result to compare with yet. Save this one, scan again in a few weeks in the same light, and both will show here side by side.
        </p>
      )}
    </section>
  );
}
