import type { ReactNode } from "react";

const R = 42;
const ROUND = 2 * Math.PI * R;

/** A score out of 100 in a ring. The number and the word below it carry the meaning, not the colour. */
export function ScoreRing({ score, colour, className = "size-24", children }: { score: number | null; colour: string; className?: string; children?: ReactNode }) {
  return (
    <span className={`relative grid shrink-0 place-items-center ${className}`}>
      <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 size-full -rotate-90">
        <circle cx="50" cy="50" r={R} fill="none" strokeWidth="8" className="stroke-line" strokeDasharray={score === null ? "3 5" : undefined} />
        {score === null ? null : (
          <circle cx="50" cy="50" r={R} fill="none" strokeWidth="8" strokeLinecap="round" stroke={colour} strokeDasharray={`${(score / 100) * ROUND} ${ROUND}`} />
        )}
      </svg>
      <span className="tabular relative text-center leading-none">{children}</span>
    </span>
  );
}
