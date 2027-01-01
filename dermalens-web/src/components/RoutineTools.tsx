"use client";

import { useMemo, useState } from "react";
import { ScanFace, TriangleAlert } from "lucide-react";
import { canScan, useApp } from "@/components/AppProvider";
import { StepPhoto } from "@/components/StepPhoto";
import { Button, ButtonLink, Note, Panel, SectionTitle } from "@/components/ui";
import { routineAlerts, stepsToDrop } from "@/lib/checks";
import { FOCUS_LABEL, type CustomPlan, type CustomStep, type Focus } from "@/lib/details";
import { likelyFocus, noticedIn } from "@/lib/plan";
import { WEATHER_LABEL, WEATHER_TIPS, usualWeather, type Weather } from "@/lib/season";
import { activesInName } from "@/lib/shelf";
import { INDICATOR_TEXT, ROLE_TITLE, SKIN_TYPE_LABEL, preferenceSummary } from "@/lib/types";

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });
const choice = (on: boolean) =>
  `min-h-12 rounded-md px-4 text-[0.9375rem] font-semibold transition-colors duration-200 ${on ? "bg-primary text-on-primary" : "bg-sunk hover:bg-line"}`;

/** What the suggestion is built from, and the concern it is built round. */
export function Generator() {
  const { scan, settings, preferences, details, saveDetails } = useApp();
  const allowed = canScan(settings);
  const noticed = scan ? noticedIn(scan) : [];
  const likely = likelyFocus(preferences, scan);
  const own = Boolean(details.plan?.active);
  const pick = (focus: Focus | null) => saveDetails({ ...details, focus, plan: details.plan ? { ...details.plan, active: false } : null });

  return (
    <Panel aria-labelledby="generator-title">
      <SectionTitle id="generator-title">Routine generator</SectionTitle>
      <p className="mt-1.5 leading-relaxed text-muted">Builds your routine from your scan and answers, and updates when they change.</p>

      <dl className="mt-4 divide-y divide-line border-y border-line">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5">
          <div className="min-w-0 flex-1 basis-56">
            <dt className="font-bold">{scan ? `Scan from ${fmt.format(scan.timestamp)}` : "Face scan"}</dt>
            <dd className="mt-0.5 text-[0.9375rem] leading-relaxed">
              {scan
                ? `${noticed.length ? `Stood out: ${noticed.map((k) => INDICATOR_TEXT[k].title.toLowerCase()).join(", ")}.` : "Nothing stood out, so the routine stays simple."}${
                    scan.skinType && (!preferences || preferences.skinType === "NOT_SURE") ? ` Skin type estimate: ${SKIN_TYPE_LABEL[scan.skinType].toLowerCase()}.` : ""
                  }`
                : allowed
                  ? "Not used yet. The routine works without one too."
                  : settings.rulesOnlyMode
                    ? "Rules-only mode is on, so scans aren't used."
                    : "Photo analysis is off. The routine works without it."}
            </dd>
          </div>
          {allowed ? (
            <ButtonLink href="/scan" variant={scan ? "secondary" : "primary"}>
              <ScanFace size={19} aria-hidden />
              {scan ? "Scan again" : "Scan my face"}
            </ButtonLink>
          ) : (
            <ButtonLink href="/settings" variant="secondary">
              Open settings
            </ButtonLink>
          )}
          {scan && details.scan ? (
            <Button variant="quiet" className="!px-0" onClick={() => saveDetails({ ...details, scan: null })}>
              Forget this scan
            </Button>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3.5">
          <div className="min-w-0 flex-1 basis-56">
            <dt className="font-bold">Your answers</dt>
            <dd className="mt-0.5 text-[0.9375rem] leading-relaxed">{preferences ? preferenceSummary(preferences) : "Five quick questions. They count for more than the scan."}</dd>
          </div>
          <ButtonLink href="/routine/answers" variant={preferences ? "secondary" : "primary"}>
            {preferences ? "Edit answers" : "Answer 5 questions"}
          </ButtonLink>
        </div>
      </dl>

      <fieldset className="mt-5">
        <legend className="font-bold">Build it round a skin concern</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" aria-pressed={!own && !details.focus} onClick={() => pick(null)} className={choice(!own && !details.focus)}>
            Automatic
          </button>
          {(Object.keys(FOCUS_LABEL) as Focus[]).map((f) => (
            <button key={f} type="button" aria-pressed={!own && details.focus === f} onClick={() => pick(f)} className={choice(!own && details.focus === f)}>
              {FOCUS_LABEL[f]}
            </button>
          ))}
        </div>
        <Note className="mt-3">
          {own
            ? "You're using your own routine. Choosing one of these switches to the generated routine and keeps yours."
            : likely && details.focus !== likely
              ? `From your ${preferences ? "answers and scan" : "scan"}, "${FOCUS_LABEL[likely]}" looks closest.`
              : "Each one changes the steps, product types and tips."}
        </Note>
      </fieldset>
    </Panel>
  );
}

export function WeatherCard() {
  const [picked, setPicked] = useState<Weather | null>(null);
  const usual = usualWeather(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone);
  const weather = picked ?? usual;
  return (
    <Panel aria-labelledby="weather-title">
      <SectionTitle id="weather-title">Changes for the weather</SectionTitle>
      <p className="mt-1.5 leading-relaxed text-muted">
        {!picked && usual ? "Set to what's usual in much of India this month. Change it if yours is different." : "Pick what it's like where you are."}
      </p>
      <div role="group" aria-label="Weather" className="mt-4 flex flex-wrap gap-2">
        {(Object.keys(WEATHER_LABEL) as Weather[]).map((w) => (
          <button key={w} type="button" aria-pressed={weather === w} onClick={() => setPicked(w)} className={choice(weather === w)}>
            {WEATHER_LABEL[w]}
          </button>
        ))}
      </div>
      {weather ? (
        <ul role="list" className="mt-5 space-y-4">
          {WEATHER_TIPS[weather].map((t) => (
            <li key={t.role} className="flex items-center gap-3.5">
              <StepPhoto role={t.role} className="size-14" />
              <p className="leading-snug">
                <span className="block font-bold">{ROLE_TITLE[t.role].split(",")[0]}</span>
                <span className="mt-0.5 block text-[0.9375rem]">{t.text}</span>
              </p>
            </li>
          ))}
        </ul>
      ) : null}
    </Panel>
  );
}

/** Warnings about combinations in the routine in use. */
export function ConflictAlerts() {
  const { routine, preferences } = useApp();
  const alerts = useMemo(() => routineAlerts(routine, preferences), [routine, preferences]);
  return <AlertList alerts={alerts} />;
}

export function AlertList({ alerts }: { alerts: ReturnType<typeof routineAlerts> }) {
  if (!alerts.length) return null;
  return (
    <div role="status" className="rounded-lg bg-banner p-5 text-banner-ink sm:p-6">
      <h2 className="flex items-center gap-2.5 text-[1.1875rem]">
        <TriangleAlert size={21} aria-hidden className="shrink-0" />
        Check these combinations
      </h2>
      <ul role="list" className="mt-3 grid gap-x-10 gap-y-3.5 md:grid-cols-2">
        {alerts.map((a) => (
          <li key={a.id}>
            <p className="font-bold">{a.title}</p>
            <p className="mt-0.5 text-[0.9375rem] leading-relaxed">{a.body}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-[0.875rem]">General advice. If a doctor prescribed a product, follow their instructions.</p>
    </div>
  );
}

/** Offers fewer steps when the person's own routine has grown long. They choose what goes, and can undo it. */
export function Simplifier() {
  const { details, saveDetails } = useApp();
  const [keep, setKeep] = useState<string[]>([]);
  const [before, setBefore] = useState<CustomPlan | null>(null);
  const plan = details.plan?.active ? details.plan : null;
  const strong = (s: CustomStep) => activesInName(s.name).length > 0 || Boolean(details.shelf.find((x) => x.id === s.shelfId)?.actives.length);
  const drops = plan ? stepsToDrop(plan, strong) : [];

  if (before && plan && !drops.length) {
    return (
      <Panel className="flex flex-wrap items-center justify-between gap-4">
        <p role="status" className="font-semibold">
          Your routine is now {plan.am.length} steps in the morning and {plan.pm.length} in the evening.
        </p>
        <Button
          variant="secondary"
          onClick={() => {
            saveDetails({ ...details, plan: before });
            setBefore(null);
          }}
        >
          Undo
        </Button>
      </Panel>
    );
  }
  if (!plan || !drops.length) return null;
  const going = drops.filter((d) => !keep.includes(d.step.id));

  return (
    <Panel aria-labelledby="simplify-title">
      <SectionTitle id="simplify-title">Your routine could be simpler</SectionTitle>
      <p className="mt-1.5 max-w-[64ch] leading-relaxed">
        You have {plan.am.length + plan.pm.length} steps a day. These could go. Untick anything you want to keep, and keep anything a doctor prescribed.
      </p>
      <ul role="list" className="mt-4 grid gap-x-8 md:grid-cols-2">
        {drops.map(({ slot, step, why }) => (
          <li key={step.id} className="border-t border-line">
            <label className="flex min-h-14 cursor-pointer items-start gap-3.5 py-3">
              <input
                type="checkbox"
                checked={!keep.includes(step.id)}
                onChange={(e) => setKeep((k) => (e.target.checked ? k.filter((x) => x !== step.id) : [...k, step.id]))}
                className="mt-0.5 size-5 shrink-0 accent-primary"
              />
              <span>
                <span className="font-bold">{step.name}</span> <span className="text-muted">({slot === "am" ? "morning" : "evening"})</span>
                <span className="block text-[0.9375rem] leading-snug text-muted">{why}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <Button
        className="mt-4"
        disabled={!going.length}
        onClick={() => {
          const ids = going.map((d) => d.step.id);
          const left = (steps: CustomStep[]) => steps.filter((s) => !ids.includes(s.id));
          setBefore(plan);
          saveDetails({ ...details, plan: { ...plan, am: left(plan.am), pm: left(plan.pm) } });
        }}
      >
        {going.length ? `Remove ${going.length} ${going.length === 1 ? "step" : "steps"}` : "Nothing ticked"}
      </Button>
    </Panel>
  );
}
