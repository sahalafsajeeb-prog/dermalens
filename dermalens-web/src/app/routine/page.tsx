"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, PencilLine, ScanFace } from "lucide-react";
import { ColorIcon } from "@/components/ColorIcon";
import { useAccount } from "@/components/AccountProvider";
import { canScan, useApp } from "@/components/AppProvider";
import { IngredientSheet } from "@/components/IngredientSheet";
import { ReminderSettings } from "@/components/ReminderSettings";
import { StepList } from "@/components/StepList";
import { Button, ButtonLink, Note, Page, PageTitle, Panel, SectionTitle } from "@/components/ui";
import { noticedIn } from "@/lib/plan";
import { INDICATOR_TEXT, preferenceSummary } from "@/lib/types";

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

/** FR-06, in the order people do it: scan, daily routine, make it your own, reminders. */
export default function RoutinePage() {
  const { routine, details, saveDetails } = useApp();
  const [ingredient, setIngredient] = useState<string | null>(null);
  const plan = details.plan;
  const own = Boolean(plan?.active);
  const use = (active: boolean) => plan && saveDetails({ ...details, plan: { ...plan, active } });

  return (
    <Page>
      <PageTitle
        action={
          <ButtonLink href="/updates" variant="secondary">
            Follow-ups
          </ButtonLink>
        }
      >
        Your routine
      </PageTitle>

      <Part n={1} id="scan" title="Start with your face">
        <ScanStep />
      </Part>

      <Part
        n={2}
        id="daily"
        title="Your daily routine"
        action={
          plan ? (
            <div role="radiogroup" aria-label="Routine in use" className="inline-flex rounded-md bg-sunk p-1">
              {(
                [
                  [false, "Suggested"],
                  [true, "My own"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={label}
                  type="button"
                  role="radio"
                  aria-checked={own === value}
                  onClick={() => use(value)}
                  className={`min-h-11 rounded-md px-5 text-[0.9375rem] font-semibold transition-colors duration-200 ${
                    own === value ? "bg-primary text-on-primary" : "text-muted hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null
        }
      >
        <div className="grid items-start gap-5 md:grid-cols-2">
          <section aria-labelledby="am-title" className="rounded-lg bg-day p-6">
            <div className="mb-6 flex items-center gap-2.5">
              <ColorIcon name="sun" size={28} />
              <h3 id="am-title" className="text-[1.1875rem] font-bold">
                Morning
              </h3>
            </div>
            <StepList steps={routine.morning} period="am" detailed onIngredient={setIngredient} />
          </section>
          <section aria-labelledby="pm-title" className="rounded-lg bg-dusk p-6">
            <div className="mb-6 flex items-center gap-2.5">
              <ColorIcon name="moon" size={28} />
              <h3 id="pm-title" className="text-[1.1875rem] font-bold">
                Evening
              </h3>
            </div>
            <StepList steps={routine.evening} period="pm" detailed onIngredient={setIngredient} />
          </section>
        </div>
        <details className="group mt-4 rounded-lg border border-line bg-surface px-6 py-2">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
            Good to know before you start
            <ChevronDown size={18} strokeWidth={2} aria-hidden className="transition-transform duration-200 group-open:rotate-180" />
          </summary>
          <ul className="grid gap-x-10 gap-y-3 pt-2 pb-5 text-[0.9375rem] leading-relaxed md:grid-cols-2">
            {routine.cautions.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </details>
        <Note className="mt-3">
          {own ? "You put this routine together." : `Suggested by rule set ${routine.ruleVersion}. General product types, not treatments.`}{" "}
          Ticks reset each day.
        </Note>
      </Part>

      <Part n={3} id="own" title="Make it your own">
        <Panel className="flex flex-wrap items-center justify-between gap-5">
          <p className="max-w-[52ch] leading-relaxed">
            {plan
              ? "Change the steps, their order or the products in your own routine."
              : "Start from the suggestion, then add, remove, rename and reorder steps, or pick products from the store."}
          </p>
          <ButtonLink href="/routine/custom">
            <PencilLine size={18} strokeWidth={2} aria-hidden />
            {plan ? "Edit my routine" : "Create my routine"}
          </ButtonLink>
        </Panel>
      </Part>

      <Part n={4} id="reminders" title="Email reminders">
        <ReminderSettings />
      </Part>

      <IngredientSheet id={ingredient} onClose={() => setIngredient(null)} />
    </Page>
  );
}

function Part({ n, id, title, action, children }: { n: number; id: string; title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="mt-10 scroll-mt-6 first-of-type:mt-0">
      <div className="mb-4 flex min-h-12 flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span aria-hidden className="tabular grid size-9 shrink-0 place-items-center rounded-full bg-banner font-bold text-banner-ink">
            {n}
          </span>
          <SectionTitle id={`${id}-title`}>{title}</SectionTitle>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function ScanStep() {
  const { scan, settings, preferences, details, saveDetails } = useApp();
  const signedIn = useAccount().status === "signedIn";
  const allowed = canScan(settings);
  const noticed = scan ? noticedIn(scan) : [];

  return (
    <Panel className="grid gap-6 md:grid-cols-2 md:gap-10">
      <div>
        <h3 className="font-bold">{scan ? `Using your scan from ${fmt.format(scan.timestamp)}` : "Your face scan"}</h3>
        <p className="mt-1.5 leading-relaxed">
          {scan
            ? noticed.length
              ? `Stood out: ${noticed.map((k) => INDICATOR_TEXT[k].title.toLowerCase()).join(", ")}.`
              : "Nothing stood out, so the routine stays simple."
            : allowed
              ? "Scan once and the suggestion takes it into account. It works without a scan too."
              : settings.rulesOnlyMode
                ? "Rules-only mode is on, so scans aren't used."
                : "Photo analysis is off. The routine works without it."}
        </p>
        {scan ? (
          <Note className="mt-1.5">
            {signedIn ? "Saved in your account, so you don't need to scan again." : "Saved in this browser."} Your photo wasn&rsquo;t kept.
          </Note>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-3">
          {allowed ? (
            <ButtonLink href="/scan" variant={scan ? "secondary" : "primary"}>
              <ScanFace size={19} strokeWidth={2} aria-hidden />
              {scan ? "Scan again" : "Scan my face"}
            </ButtonLink>
          ) : (
            <ButtonLink href="/settings" variant="secondary">
              Open settings
            </ButtonLink>
          )}
          {scan && details.scan ? (
            <Button variant="quiet" onClick={() => saveDetails({ ...details, scan: null })}>
              Forget this scan
            </Button>
          ) : null}
        </div>
      </div>
      <div>
        <h3 className="font-bold">Your answers</h3>
        <p className="mt-1.5 leading-relaxed">
          {preferences ? preferenceSummary(preferences) : "Five quick questions fit the routine to your skin. They count for more than the scan."}
        </p>
        <ButtonLink href="/routine/answers" variant={preferences ? "secondary" : "primary"} className="mt-4">
          {preferences ? "Edit my answers" : "Answer 5 questions"}
        </ButtonLink>
      </div>
    </Panel>
  );
}
