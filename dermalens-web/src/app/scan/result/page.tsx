"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useAccount } from "@/components/AccountProvider";
import { useApp, type AnalysisState } from "@/components/AppProvider";
import { CareGuidance } from "@/components/CareGuidance";
import { ProductSuggestions } from "@/components/ProductSuggestions";
import { ResultPhoto } from "@/components/ResultPhoto";
import { Button, ButtonLink, ConfirmDialog, Note, PageTitle, Tag } from "@/components/ui";
import { ALGORITHM_LABEL } from "@/lib/analysis/engine";
import { summariseScan } from "@/lib/plan";
import {
  INDICATOR_TEXT,
  ISSUE_TEXT,
  STAGES,
  bandLabel,
  type Indicator,
  type IndicatorKind,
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
    <div className="mx-auto max-w-[80rem] px-4 pt-7 pb-12 sm:px-8 lg:pt-9">
      {analysis.status === "processing" ? (
        <Processing
          stage={analysis.stage}
          image={analysis.image}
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
              <li key={i} className="rounded-lg border border-line bg-surface p-6">
                <h2 className="text-[1.0625rem]">{ISSUE_TEXT[i].title}</h2>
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

const AREA_NAME: Record<string, string> = {
  cheek_photo_left: "Cheek on left",
  cheek_photo_right: "Cheek on right",
  under_eye_left: "Under eye on left",
  under_eye_right: "Under eye on right",
  eye_corner_left: "Eye corner on left",
  eye_corner_right: "Eye corner on right",
};

const GRID = "grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-12";

/** Same layout as the result, so the photo is in place at once and only the right side changes. */
function Processing({
  stage,
  image,
  onCancel,
}: {
  stage: (typeof STAGES)[number]["id"];
  image?: HTMLCanvasElement;
  onCancel: () => void;
}) {
  return (
    <div className={GRID}>
      <div>{image ? <ResultPhoto image={image} showResults={false} kind={null} /> : null}</div>
      <div>
        <PageTitle>Reading your photo</PageTitle>
        <p role="status" className="text-[1rem] text-muted">
          {STAGES.find((s) => s.id === stage)?.label}
        </p>
        <Button variant="secondary" className="mt-6" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- result

function Completed({
  state,
  onDone,
}: {
  state: Extract<AnalysisState, { status: "completed" }>;
  onDone: () => void;
}) {
  const { saveSummary, details, saveDetails } = useApp();
  const router = useRouter();
  const signedIn = useAccount().status === "signedIn";
  const { result, image, saved } = state;
  const [active, setActive] = useState<IndicatorKind | null>(() => result.indicators.find((i) => i.available)?.kind ?? null);
  const [showResults, setShowResults] = useState(true);
  const [confirmSave, setConfirmSave] = useState(false);

  return (
    <div className={GRID}>
      <div className="md:sticky md:top-16 md:self-start lg:top-36">
        <ResultPhoto image={image} result={result} showResults={showResults} kind={active} />
        <label className="mt-3 flex min-h-12 cursor-pointer items-center gap-3 text-[0.9375rem]">
          <input
            type="checkbox"
            checked={showResults}
            onChange={(e) => setShowResults(e.target.checked)}
            className="size-5 accent-primary"
          />
          Show results on photo
        </label>
        <nav aria-label="On this page" className="my-2 flex flex-wrap gap-3">
          <a href="#suggest-title" className="inline-flex min-h-12 items-center rounded-md bg-sunk px-5 font-semibold hover:bg-line">
            Recommendations
          </a>
          <a href="#care-title" className="inline-flex min-h-12 items-center rounded-md bg-sunk px-5 font-semibold hover:bg-line">
            Care guidance
          </a>
        </nav>
        {result.excluded.length ? (
          <Note>Left out: {result.excluded.map((m) => m.region.label.toLowerCase()).join("; ")}.</Note>
        ) : null}
      </div>

      <div className="fade-in">
        <PageTitle>Skin analysis results</PageTitle>
        <div className="-mt-3 mb-6 flex flex-wrap gap-2">
          <Tag>{result.quality.fair ? "Usable photo, not ideal" : "Good photo"}</Tag>
          <Tag tone="plain">{ALGORITHM_LABEL}</Tag>
        </div>

        <ul className="rounded-lg border border-line bg-surface p-2 sm:p-3" role="list">
          {result.indicators.map((ind) => (
            <IndicatorRow
              key={ind.kind}
              indicator={ind}
              active={active === ind.kind}
              onSelect={() => setActive(ind.kind)}
            />
          ))}
        </ul>

        <details className="group mt-4 rounded-lg border border-line bg-surface px-7 py-2">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-2 font-semibold [&::-webkit-details-marker]:hidden">
            How this was measured
            <ChevronDown size={18} strokeWidth={2} aria-hidden className="transition-transform duration-200 group-open:rotate-180" />
          </summary>
          <ul className="space-y-2.5 pb-5 text-[0.9375rem] leading-relaxed text-muted">
            {result.indicators.map((i) =>
              i.available ? (
                <li key={i.kind}>
                  <span className="font-semibold text-ink">
                    {INDICATOR_TEXT[i.kind].title}, {i.formatted}:
                  </span>{" "}
                  {INDICATOR_TEXT[i.kind].measureNote}. Uncalibrated.
                </li>
              ) : null,
            )}
            {result.limitations.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </details>

        <ProductSuggestions result={result} />
        <CareGuidance indicators={result.indicators} />

        <div className="mt-8 flex flex-wrap gap-3">
          <Button
            className="min-h-14 px-8"
            onClick={() => {
              saveDetails({ ...details, scan: summariseScan(result) });
              router.push("/routine");
            }}
          >
            Use this for my routine
          </Button>
          <ButtonLink href="/hairstyle" variant="secondary" className="min-h-14">
            Try hairstyles on this photo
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
        <Note className="mt-3">Using it for your routine keeps the observations, never the photo.</Note>
      </div>

      <ConfirmDialog
        open={confirmSave}
        onClose={() => setConfirmSave(false)}
        title="Save a text summary?"
        body={`DermaLens will save the date and the results above in ${signedIn ? "your account and this browser" : "this browser only"}. The photo is not saved. You can delete summaries at any time.`}
        confirmLabel="Save summary"
        onConfirm={saveSummary}
      />
    </div>
  );
}

function IndicatorRow({
  indicator,
  active,
  onSelect,
}: {
  indicator: Indicator;
  active: boolean;
  onSelect: () => void;
}) {
  const text = INDICATOR_TEXT[indicator.kind];
  if (!indicator.available) {
    return (
      <li className="p-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-[1.0625rem]">{text.title}</h2>
          <span className="text-right text-[0.9375rem] text-muted">Not measured</span>
        </div>
        <span aria-hidden className="mt-2.5 block h-2.5 rounded-full border border-dashed border-muted/60" />
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{indicator.reason}</p>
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
          <span className="shrink-0 text-[1rem] font-bold">{bandLabel(indicator.kind, indicator.band)}</span>
        </span>
        <span aria-hidden className="mt-2.5 block h-2.5 overflow-hidden rounded-full bg-line">
          <span className="block h-full rounded-full bg-primary" style={{ width: `${indicator.level * 100}%` }} />
        </span>
        {active ? (
          <>
            <span className="mt-3 block max-w-[56ch] text-[1rem] leading-relaxed">{indicator.description}</span>
            <span className="tabular mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[0.9375rem]">
              {indicator.areas.length ? (
                indicator.areas.map((a) => (
                  <span key={a.region.id} className="inline-flex items-center gap-1.5">
                    {a.swatch ? <span aria-hidden className="size-5 rounded-full border border-line" style={{ background: a.swatch }} /> : null}
                    <span className="text-muted">{AREA_NAME[a.region.id] ?? a.region.label}</span>{" "}
                    <span className="font-bold">{a.formatted}</span>
                  </span>
                ))
              ) : (
                <span className="font-bold">{indicator.formatted}</span>
              )}
            </span>
          </>
        ) : null}
      </button>
    </li>
  );
}
