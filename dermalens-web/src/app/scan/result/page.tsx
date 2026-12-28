"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useAccount } from "@/components/AccountProvider";
import { useApp, type AnalysisState } from "@/components/AppProvider";
import { Button, ButtonLink, ConfirmDialog, Note, PageTitle, Tag } from "@/components/ui";
import { ALGORITHM_LABEL } from "@/lib/analysis/engine";
import { CLINICIAN_NOTE } from "@/lib/routine";
import {
  INDICATOR_TEXT,
  ISSUE_TEXT,
  STAGES,
  type AnalysisResult,
  type Indicator,
  type IndicatorKind,
  type RegionMeasurement,
} from "@/lib/types";

export default function ResultPage() {
  const { analysis, cancelAnalysis, clearAnalysis } = useApp();
  const router = useRouter();

  const done = () => {
    clearAnalysis();
    router.push("/");
  };
  const retake = () => {
    clearAnalysis();
    router.push("/scan");
  };

  return (
    <div className="mx-auto max-w-[76rem] px-4 pt-7 pb-12 sm:px-8 lg:pt-9">
      {analysis.status === "processing" ? (
        <Processing
          stage={analysis.stage}
          onCancel={() => {
            cancelAnalysis();
            router.push("/scan");
          }}
        />
      ) : analysis.status === "completed" ? (
        <Completed state={analysis} onDone={done} />
      ) : analysis.status === "rejected" ? (
        <div className="fade-in max-w-[44rem]">
          <PageTitle lead="DermaLens stops rather than guess when a photo isn't suitable. Here's what to change.">
            Let&rsquo;s try another photo
          </PageTitle>
          <ul className="space-y-3">
            {analysis.issues.map((i) => (
              <li key={i} className="rounded-[1.5rem] bg-surface p-6">
                <h2 className="text-[1.0625rem] font-semibold">{ISSUE_TEXT[i].title}</h2>
                <p className="mt-1 text-[1rem] leading-relaxed text-muted">{ISSUE_TEXT[i].instruction}</p>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button onClick={retake} className="min-h-14 px-8">
              Retake photo
            </Button>
            <ButtonLink href="/routine" variant="secondary" className="min-h-14" onClick={() => clearAnalysis()}>
              Use my questionnaire routine
            </ButtonLink>
          </div>
          <Note className="mt-6">Nothing was saved. The photo has been discarded.</Note>
        </div>
      ) : analysis.status === "failed" ? (
        <div className="fade-in max-w-[44rem]">
          <PageTitle lead={analysis.message}>No result</PageTitle>
          <div className="flex flex-wrap gap-3">
            <Button onClick={retake}>Try another photo</Button>
            <Button variant="secondary" onClick={done}>
              Back to home
            </Button>
          </div>
        </div>
      ) : (
        <div className="max-w-[44rem]">
          <PageTitle lead="There's no photo in memory. Photos aren't kept once you leave a result.">
            Nothing to show
          </PageTitle>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/scan">Take a photo</ButtonLink>
            <ButtonLink href="/" variant="secondary">
              Back to home
            </ButtonLink>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- processing

function Processing({ stage, onCancel }: { stage: (typeof STAGES)[number]["id"]; onCancel: () => void }) {
  const current = STAGES.findIndex((s) => s.id === stage);
  return (
    <div className="max-w-[40rem]">
      <PageTitle lead="In this browser. Nothing is uploaded.">Checking your photo</PageTitle>
      <ol aria-live="polite" className="rounded-[1.5rem] bg-surface p-4 sm:p-6">
        {STAGES.map((s, i) => {
          const status = i < current ? "done" : i === current ? "active" : "waiting";
          return (
            <li key={s.id} className="flex min-h-14 items-center gap-4 py-3">
              <span aria-hidden className="grid size-7 shrink-0 place-items-center">
                {status === "done" ? (
                  <span className="grid size-6 place-items-center rounded-full bg-tint">
                    <Check size={15} strokeWidth={2.25} />
                  </span>
                ) : status === "active" ? (
                  <span className="size-3 rounded-full bg-primary" />
                ) : (
                  <span className="size-2.5 rounded-full border-[1.5px] border-muted" />
                )}
              </span>
              <span className={`text-[1rem] ${status === "waiting" ? "text-muted" : ""} ${status === "active" ? "font-semibold" : ""}`}>
                {s.label}
                <span className="sr-only">
                  {status === "done" ? ", done" : status === "active" ? ", in progress" : ", waiting"}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      <Note className="mt-6">The analysis stops if any check fails, and you&rsquo;ll see how to retake the photo.</Note>
      <Button variant="secondary" className="mt-6" onClick={onCancel}>
        Cancel
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------- result

function regionValue(kind: IndicatorKind, m: RegionMeasurement): string {
  if (kind === "COLOUR_VARIATION") return `${m.colourSpread.toFixed(1)} ΔE`;
  if (kind === "REDNESS_LIKE") return `${m.rednessSpread.toFixed(1)} a*`;
  return `${(m.spotFraction * 100).toFixed(1)}%`;
}

function Completed({
  state,
  onDone,
}: {
  state: Extract<AnalysisState, { status: "completed" }>;
  onDone: () => void;
}) {
  const { saveSummary } = useApp();
  const signedIn = useAccount().status === "signedIn";
  const { result, image, saved } = state;
  const [active, setActive] = useState<IndicatorKind | null>(null);
  const [showAreas, setShowAreas] = useState(true);
  const [confirmSave, setConfirmSave] = useState(false);
  const activeIndicator = result.indicators.find((i) => i.kind === active && i.available) ?? null;

  return (
    <div className="fade-in grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-10">
      <div className="md:sticky md:top-8 md:self-start">
        <Photo image={image} result={result} showAreas={showAreas} activeKind={activeIndicator ? active : null} />
        <label className="mt-3 flex min-h-12 cursor-pointer items-center gap-3 text-[0.9375rem]">
          <input
            type="checkbox"
            checked={showAreas}
            onChange={(e) => setShowAreas(e.target.checked)}
            className="size-5 accent-primary"
          />
          Show measured areas
        </label>
        <Note>
          Measured: {result.measured.map((m) => m.region.label.toLowerCase()).join(", ")}.
          {result.excluded.length ? ` Left out: ${result.excluded.map((m) => m.region.label.toLowerCase()).join(", ")}.` : ""}
        </Note>
      </div>

      <div>
        <PageTitle>What this photo shows</PageTitle>
        <div className="-mt-3 mb-6 flex flex-wrap gap-2">
          <Tag>Passed quality checks</Tag>
          <Tag tone="plain">{ALGORITHM_LABEL}</Tag>
        </div>

        <p className="mb-3 text-[0.9375rem] text-muted">Select an observation to see each area&rsquo;s own value on the photo.</p>
        <ul className="rounded-[1.5rem] bg-surface p-3" role="list">
          {result.indicators.map((ind) => (
            <IndicatorRow
              key={ind.kind}
              indicator={ind}
              active={active === ind.kind}
              onSelect={() => setActive((a) => (a === ind.kind ? null : ind.kind))}
            />
          ))}
        </ul>

        <details className="group mt-4 rounded-[1.5rem] bg-surface px-7 py-2">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-2 font-semibold [&::-webkit-details-marker]:hidden">
            Limitations of this result
            <ChevronDown size={18} strokeWidth={2} aria-hidden className="transition-transform duration-200 group-open:rotate-180" />
          </summary>
          <ul className="space-y-2.5 pb-5 text-[0.9375rem] leading-relaxed text-muted">
            {result.limitations.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </details>

        <div className="mt-8 rounded-[1.5rem] bg-tint px-6 py-5">
          <p className="font-semibold">Your routine is based on your answers, not on this photo.</p>
          <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted">{CLINICIAN_NOTE}</p>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/routine" className="min-h-14 px-8">
            View my routine
          </ButtonLink>
          <Button variant="secondary" className="min-h-14" disabled={saved} onClick={() => setConfirmSave(true)}>
            {saved ? (
              <>
                <Check size={18} strokeWidth={2} aria-hidden /> Summary saved
              </>
            ) : (
              "Save text summary"
            )}
          </Button>
          <Button variant="quiet" className="min-h-14" onClick={onDone}>
            Done, discard photo
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmSave}
        onClose={() => setConfirmSave(false)}
        title="Save a text summary?"
        body={`DermaLens will save the date and the observations above in ${signedIn ? "your account and this browser" : "this browser only"}. The photo is not saved. You can delete summaries at any time.`}
        confirmLabel="Save summary"
        onConfirm={saveSummary}
      />
    </div>
  );
}

function IndicatorRow({ indicator, active, onSelect }: { indicator: Indicator; active: boolean; onSelect: () => void }) {
  const text = INDICATOR_TEXT[indicator.kind];
  if (!indicator.available) {
    return (
      <li className="p-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-[1.0625rem] font-semibold">{text.title}</h2>
          <Tag tone="plain">Not reported</Tag>
        </div>
        <p className="mt-1.5 text-[1rem] leading-relaxed text-muted">{indicator.reason}</p>
      </li>
    );
  }
  return (
    <li>
      <button
        type="button"
        aria-pressed={active}
        onClick={onSelect}
        className={`block w-full p-4 text-left transition-colors duration-200 ${
          active ? "bg-tint" : "hover:bg-sunk"
        } rounded-2xl`}
      >
        <span className="flex items-baseline justify-between gap-4">
          <span className="text-[1.0625rem] font-semibold">{text.title}</span>
          <span className="text-[1.375rem] leading-none font-extrabold">{indicator.band}</span>
        </span>
        <span className="mt-1.5 block max-w-[56ch] text-[1rem] leading-relaxed">{indicator.description}</span>
        <span className="tabular mt-2 block text-[0.9375rem] text-muted">
          Measured {indicator.formatted} · {text.measureNote}. Uncalibrated.
        </span>
      </button>
    </li>
  );
}

/** The photo still in memory, with neutral outlines. No heatmap, no score. */
function Photo({
  image,
  result,
  showAreas,
  activeKind,
}: {
  image: HTMLCanvasElement;
  result: AnalysisResult;
  showAreas: boolean;
  activeKind: IndicatorKind | null;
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
  const unit = Math.max(w, h) / 100;

  return (
    <figure className="relative overflow-hidden rounded-[1.5rem] bg-sunk" style={{ aspectRatio: `${w} / ${h}`, maxHeight: "78vh" }}>
      <canvas ref={ref} className="size-full object-contain" aria-label="Your photo" role="img" />
      {showAreas ? (
        <svg viewBox={`0 0 ${w} ${h}`} className="pointer-events-none absolute inset-0 size-full" aria-hidden>
          {result.measured.map((m) => {
            const b = m.region.box;
            const bw = b.right - b.left;
            return (
              <g key={m.region.id}>
                <rect x={b.left} y={b.top} width={bw} height={b.bottom - b.top} rx={unit * 0.6} fill="none" stroke="#222b17" strokeOpacity="0.55" strokeWidth={unit * 0.7} />
                <rect
                  x={b.left}
                  y={b.top}
                  width={bw}
                  height={b.bottom - b.top}
                  rx={unit * 0.6}
                  fill={activeKind ? "rgb(255 255 255 / 0.14)" : "none"}
                  stroke="#ffffff"
                  strokeWidth={unit * (activeKind ? 0.45 : 0.3)}
                />
                {activeKind ? (
                  <g>
                    <rect
                      x={b.left + bw / 2 - unit * 7}
                      y={b.top - unit * 5.2}
                      width={unit * 14}
                      height={unit * 4.2}
                      rx={unit * 2.1}
                      fill="#ffffff"
                    />
                    <text
                      x={b.left + bw / 2}
                      y={b.top - unit * 2.25}
                      textAnchor="middle"
                      fill="#222b17"
                      fontSize={unit * 2.4}
                      fontWeight={600}
                      style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {regionValue(activeKind, m)}
                    </text>
                  </g>
                ) : null}
              </g>
            );
          })}
        </svg>
      ) : null}
      {activeKind ? (
        <figcaption className="sr-only">
          {result.measured.map((m) => `${m.region.label}: ${regionValue(activeKind, m)}`).join("; ")}
        </figcaption>
      ) : null}
    </figure>
  );
}
