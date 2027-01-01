"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { Check, ChevronDown, Download, Info, Share2 } from "lucide-react";
import { useAccount } from "@/components/AccountProvider";
import { useApp, type AnalysisState } from "@/components/AppProvider";
import { CareGuidance } from "@/components/CareGuidance";
import { FaceMap } from "@/components/FaceMap";
import { Progress, Trend } from "@/components/Progress";
import { Recommendations } from "@/components/Recommendations";
import { ScoreRing } from "@/components/ScoreRing";
import { Button, ButtonLink, ConfirmDialog, Note, PageTitle, SectionTitle, Tag } from "@/components/ui";
import { ALGORITHM_LABEL } from "@/lib/analysis/engine";
import {
  COLOUR,
  MAIN,
  SHORT,
  concerns,
  estimateSkinAge,
  estimateSkinType,
  inWords,
  overall,
  scoreWord,
  scoresOf,
  severity,
  snapshots,
  whereSeen,
  zoneSummaries,
} from "@/lib/analysis/report";
import { summariseScan } from "@/lib/plan";
import { download, reportImage } from "@/lib/report-image";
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

const PAIR = "grid gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)]";
const CARD = "min-w-0 rounded-lg border border-line bg-surface p-5 sm:p-6";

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
    <div className={PAIR}>
      {image ? (
        <div className={CARD}>
          <FaceMap image={image} kind={null} />
        </div>
      ) : (
        <div />
      )}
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

const fmtWhen = new Intl.DateTimeFormat(undefined, { dateStyle: "long", timeStyle: "short" });

function Completed({
  state,
  onDone,
}: {
  state: Extract<AnalysisState, { status: "completed" }>;
  onDone: () => void;
}) {
  const { saveSummary, details, saveDetails, history } = useApp();
  const router = useRouter();
  const signedIn = useAccount().status === "signedIn";
  const { result, image, saved } = state;
  const [picked, setPicked] = useState<IndicatorKind | null>(null);
  const [confirmSave, setConfirmSave] = useState(false);
  const [showAge, setShowAge] = useState(false);
  const [message, setMessage] = useState("");
  const [now] = useState(() => Date.now());

  const scores = useMemo(() => scoresOf(result), [result]);
  const total = overall(scores);
  const noticed = useMemo(() => concerns(result), [result]);
  const zones = useMemo(() => zoneSummaries(result), [result]);
  const skinType = useMemo(() => estimateSkinType(result), [result]);
  const age = useMemo(() => estimateSkinAge(result), [result]);
  // Once this result is saved it is in the history too, and shouldn't be compared with itself.
  const earlier = useMemo(() => snapshots(history).filter((s) => s.timestamp < now), [history, now]);
  const trend = [...earlier.map((s) => s.overall).filter((s) => s !== null).slice(0, 7).reverse(), ...(total === null ? [] : [total])];
  const pick = (k: IndicatorKind) => setPicked((p) => (p === k ? null : k));

  const exportReport = async (share: boolean) => {
    setMessage("");
    const blob = await reportImage(result, `Made on ${fmtWhen.format(now)}`);
    if (!blob) return setMessage("The report couldn't be made in this browser.");
    const name = `dermalens-report-${new Date(now).toISOString().slice(0, 10)}.png`;
    const file = new File([blob], name, { type: "image/png" });
    if (share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "DermaLens skin analysis report" });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return; // closed by the person
      }
    }
    download(blob, name);
    setMessage(
      share
        ? "This browser can't share files, so the report was downloaded instead. Your photo isn't in it."
        : "Report downloaded as a picture. Your photo isn't in it.",
    );
  };

  return (
    <div className="fade-in space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="text-[clamp(1.75rem,3vw,2.375rem)] leading-[1.1]">Analysis report</h1>
          <p className="mt-1.5 text-muted">Generated on {fmtWhen.format(now)}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => exportReport(false)}>
            <Download size={18} aria-hidden /> Download report
          </Button>
          <Button onClick={() => exportReport(true)}>
            <Share2 size={18} aria-hidden /> Share report
          </Button>
        </div>
        <p role="status" className={message ? "w-full text-[0.9375rem]" : "sr-only"}>
          {message}
        </p>
      </header>

      <div className={PAIR}>
        <section aria-labelledby="overview-title" className={CARD}>
          <SectionTitle id="overview-title">Skin analysis overview</SectionTitle>
          <p className="mt-1 mb-4 text-[0.9375rem] text-muted">
            {picked ? `Showing ${SHORT[picked].toLowerCase()} only` : "Skin map of your photo"}
            {picked ? (
              <button type="button" onClick={() => setPicked(null)} className="-my-3 ml-1 min-h-12 px-2 font-semibold text-ink underline">
                Show all
              </button>
            ) : null}
          </p>
          <FaceMap image={image} result={result} kind={picked} />
          {result.excluded.length ? (
            <Note className="mt-3">Left out: {result.excluded.map((m) => m.region.label.toLowerCase()).join("; ")}.</Note>
          ) : null}
        </section>

        <section aria-labelledby="scores-title" className={CARD}>
          <SectionTitle id="scores-title">Skin scores</SectionTitle>
          <p className="mt-1 text-[0.9375rem] text-muted">Higher means less was visible in this photo. Choose one to see it on the map.</p>
          <ul role="list" className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {MAIN.map((k) => {
              const score = scores[k] ?? null;
              const missing = result.indicators.find((i) => i.kind === k && !i.available);
              const body = (
                <>
                  <ScoreRing score={score} colour={COLOUR[k]}>
                    <span className="block text-[1.625rem] font-bold">{score ?? "–"}</span>
                    {score === null ? null : <span className="mt-1 block text-[0.8125rem] text-muted">/100</span>}
                  </ScoreRing>
                  <span className="mt-2.5 block text-center leading-tight font-semibold">{SHORT[k]}</span>
                  <span className="mt-1 block text-center text-[0.9375rem] leading-snug text-muted">
                    {score === null ? "Not measured" : scoreWord(score)}
                  </span>
                </>
              );
              const box = "flex h-full w-full flex-col items-center rounded-lg border px-2 py-4";
              return (
                <li key={k}>
                  {missing && !missing.available ? (
                    <div className={`${box} border-line`}>
                      {body}
                      <span className="mt-1 text-center text-[0.8125rem] leading-snug text-muted">{missing.reason}</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-pressed={picked === k}
                      onClick={() => pick(k)}
                      className={`${box} transition-colors duration-200 ${picked === k ? "border-primary bg-tint" : "border-line hover:bg-sunk"}`}
                    >
                      {body}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="mt-3 grid gap-x-6 gap-y-5 rounded-lg bg-tint p-5 sm:grid-cols-[1fr_auto]">
            <div>
              <h3 className="font-semibold">Skin confidence score</h3>
              <p className="tabular mt-1 flex flex-wrap items-baseline gap-x-2">
                {total === null ? (
                  <span className="text-[1.25rem] font-bold">Not enough measured</span>
                ) : (
                  <>
                    <span className="text-[2.25rem] leading-none font-bold text-primary">{total}</span>
                    <span className="text-muted">/100</span>
                    <span className="font-bold">{scoreWord(total)}</span>
                  </>
                )}
              </p>
              <p className="mt-2 max-w-[44ch] text-[0.9375rem] leading-snug">{inWords(result)} Not a medical diagnosis.</p>
            </div>
            <Trend points={trend} className="w-36 self-center" />
            <div className="grid gap-5 border-t border-line pt-4 sm:col-span-2 sm:grid-cols-2">
              <div>
                <h3 className="font-semibold">Skin type estimate</h3>
                <p className="mt-1 text-[1.375rem] leading-tight font-bold">{skinType?.label ?? "Not estimated"}</p>
                <p className="mt-1 text-[0.875rem] leading-snug text-muted">
                  {skinType?.why ?? "Shine couldn't be measured well enough in this photo."}
                </p>
              </div>
              <div>
                <h3 className="font-semibold">Skin age (experimental)</h3>
                {age === null ? (
                  <p className="mt-1 text-[0.875rem] leading-snug text-muted">Needs a sharper photo with your forehead visible.</p>
                ) : showAge ? (
                  <>
                    <p className="tabular mt-1 text-[1.375rem] leading-tight font-bold">
                      {age[0]} to {age[1]} years
                    </p>
                    <p className="mt-1 text-[0.875rem] leading-snug text-muted">
                      Unreliable estimate from visible lines and texture. It can be many years out.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-1 text-[0.875rem] leading-snug text-muted">Optional, and an unreliable estimate.</p>
                    <button type="button" onClick={() => setShowAge(true)} className="min-h-11 font-semibold underline">
                      Show estimate
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className={PAIR}>
        <section aria-labelledby="concerns-title" className={CARD}>
          <SectionTitle id="concerns-title">Key concerns</SectionTitle>
          {noticed.length ? (
            <ul role="list" className="mt-3 divide-y divide-line">
              {noticed.map((i) => (
                <li key={i.kind} className="flex items-center gap-4 py-3.5">
                  <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-lg" style={{ background: wash(i.kind, 16) }}>
                    <span className="size-4 rounded-full" style={{ background: COLOUR[i.kind] }} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{SHORT[i.kind]}</span>
                    <span className="block text-[0.9375rem] leading-snug text-muted">{whereSeen(result, i) || i.description}</span>
                  </span>
                  <Pill kind={i.kind}>{severity(i)}</Pill>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 leading-relaxed">Nothing stood out in this photo.</p>
          )}
        </section>
        <Recommendations result={result} className={CARD} />
      </div>

      <section aria-labelledby="zones-title" className={CARD}>
        <SectionTitle id="zones-title">Skin zone analysis</SectionTitle>
        <p className="mt-1 text-[0.9375rem] text-muted">Each part of your face on its own, out of 100. Higher means less was visible.</p>
        <ul role="list" className="mt-4 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-5 lg:gap-x-6">
          {zones.map((z) => (
            <li key={z.label} className="border-t border-line pt-4">
              <h3 className="text-[1.0625rem] font-bold">{z.label}</h3>
              {z.score === null ? (
                <p className="mt-1 text-[0.9375rem] leading-snug text-muted">Not clear enough to measure.</p>
              ) : (
                <>
                  <p className="tabular mt-0.5">
                    <span className="text-[1.5rem] font-bold">{z.score}</span> <span className="text-[0.9375rem] text-muted">{scoreWord(z.score)}</span>
                  </p>
                  <ul role="list" className="mt-3 space-y-2.5">
                    {z.readings.map((r) => (
                      <li key={r.kind} className="text-[0.875rem]">
                        <span className="flex justify-between gap-2">
                          {SHORT[r.kind]} <span className="tabular font-bold">{Math.round(100 * (1 - r.level))}</span>
                        </span>
                        <span aria-hidden className="mt-1 block h-1.5 overflow-hidden rounded-full bg-line">
                          <span className="block h-full rounded-full" style={{ width: `${100 * (1 - r.level)}%`, background: COLOUR[r.kind] }} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>

      <div className={CARD}>
        <Progress current={{ id: "now", timestamp: now, scores, overall: total }} currentLabel="Now" earlier={earlier} />
        <Button variant="secondary" className="mt-5" disabled={saved} onClick={() => setConfirmSave(true)}>
          {saved ? (
            <>
              <Check size={18} strokeWidth={2} aria-hidden /> Summary saved
            </>
          ) : (
            "Save this result"
          )}
        </Button>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <details className={`group ${CARD} !py-2`}>
          <Summary>All ten measurements</Summary>
          <div className="mb-3 flex flex-wrap gap-2">
            <Tag>{result.quality.fair ? "Usable photo, not ideal" : "Good photo"}</Tag>
            <Tag tone="plain">{ALGORITHM_LABEL}</Tag>
          </div>
          <ul role="list" className="-mx-3 pb-3">
            {result.indicators.map((ind) => (
              <IndicatorRow key={ind.kind} indicator={ind} active={picked === ind.kind} onSelect={() => pick(ind.kind)} />
            ))}
          </ul>
        </details>
        <details className={`group ${CARD} !py-2`}>
          <Summary>How this was measured</Summary>
          <ul className="space-y-2.5 pb-5 text-[0.9375rem] leading-relaxed text-muted">
            <li>Scores are 100 minus how strong each reading was. The overall score is the average of the six rings.</li>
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
      </div>

      <div className={`${CARD} [&>section]:mt-0 lg:[&>section]:grid lg:[&>section]:grid-cols-2 lg:[&>section]:items-start lg:[&>section]:gap-x-10 lg:[&>section>h2]:col-span-2`}>
        <CareGuidance indicators={result.indicators} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          className="min-h-14 px-8"
          onClick={() => {
            // Show what was generated, even if their own routine was in use. That one is kept.
            saveDetails({ ...details, scan: summariseScan(result), plan: details.plan ? { ...details.plan, active: false } : null });
            router.push("/routine");
          }}
        >
          Generate my routine
        </Button>
        <Button variant="quiet" className="min-h-14" onClick={onDone}>
          Done, discard photo
        </Button>
      </div>

      <p className="flex items-start gap-3 rounded-lg bg-tint px-5 py-4 text-[0.9375rem] leading-relaxed">
        <Info size={20} aria-hidden className="mt-0.5 shrink-0 text-primary" />
        <span>
          <strong>Note:</strong> these are automatic, experimental estimates from one photo and not a substitute for medical advice. Your photo is never
          saved, and using this for your routine keeps only the observations.
        </span>
      </p>

      <ConfirmDialog
        open={confirmSave}
        onClose={() => setConfirmSave(false)}
        title="Save a text summary?"
        body={`DermaLens will save the date and the results above in ${signedIn ? "your account and this browser" : "this browser only"}, so you can compare later scans. The photo is not saved. You can delete summaries at any time.`}
        confirmLabel="Save summary"
        onConfirm={saveSummary}
      />
    </div>
  );
}

const wash = (kind: IndicatorKind, share: number) => `color-mix(in srgb, ${COLOUR[kind]} ${share}%, var(--color-surface))`;

function Pill({ kind, children }: { kind: IndicatorKind; children: ReactNode }) {
  return (
    <span className="shrink-0 rounded-full px-3.5 py-1 text-[0.875rem] font-semibold" style={{ background: wash(kind, 20) }}>
      {children}
    </span>
  );
}

function Summary({ children }: { children: ReactNode }) {
  return (
    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-2 font-semibold [&::-webkit-details-marker]:hidden">
      {children}
      <ChevronDown size={18} strokeWidth={2} aria-hidden className="transition-transform duration-200 group-open:rotate-180" />
    </summary>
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
          <h3 className="text-[1.0625rem]">{text.title}</h3>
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
