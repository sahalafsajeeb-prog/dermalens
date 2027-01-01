"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from "lucide-react";
import { ColorIcon } from "@/components/ColorIcon";
import { useApp } from "@/components/AppProvider";
import { AlertList } from "@/components/RoutineTools";
import { StepPhoto } from "@/components/StepPhoto";
import { Button, Note, Page, PageTitle, inputClass } from "@/components/ui";
import { routineAlerts } from "@/lib/checks";
import { MAX_STEPS, MAX_STEP_NAME, type CustomStep } from "@/lib/details";
import { routineInUse } from "@/lib/plan";
import type { Slot } from "@/lib/reminders";
import type { ShelfItem } from "@/lib/shelf";
import { PRODUCTS, PRODUCTS_BY_ID, suitsAnswers } from "@/lib/store";
import { DEFAULT_PREFERENCES, ROLE_TITLE, type RoutineStep, type StepRole } from "@/lib/types";

const ADD: [CustomStep["role"], string][] = [
  ["CLEANSER", "Cleanser"],
  ["HYDRATING_SERUM", "Hydrating serum"],
  ["TREATMENT_SERUM", "Niacinamide serum"],
  ["MOISTURISER", "Moisturiser"],
  ["SUNSCREEN", "Sunscreen"],
  ["OTHER", "Something else"],
];

type Draft = Record<Slot, CustomStep[]>;
const newId = () => Math.random().toString(36).slice(2, 10);

/** Build a routine by hand. Starts from the suggestion; nothing changes until it is saved. */
export default function CustomRoutinePage() {
  const { ready, details } = useApp();
  const [visit, setVisit] = useState(0);
  // Next keeps visited pages alive while hidden, so each visit starts from what is saved.
  useEffect(() => () => setVisit((v) => v + 1), []);
  if (!ready) return null;
  return <Editor key={`${visit}-${details.plan ? "own" : "new"}`} />;
}

function Editor() {
  const { suggested, preferences, details, saveDetails } = useApp();
  const router = useRouter();
  const fromSuggestion = (steps: RoutineStep[]): CustomStep[] =>
    steps.map((s) => ({ id: newId(), role: s.role, name: s.title, productId: null }));
  const [draft, setDraft] = useState<Draft>(() =>
    details.plan
      ? { am: details.plan.am, pm: details.plan.pm }
      : { am: fromSuggestion(suggested.morning), pm: fromSuggestion(suggested.evening) },
  );
  const [error, setError] = useState("");
  const change = (slot: Slot, steps: CustomStep[]) => {
    setError("");
    setDraft((d) => ({ ...d, [slot]: steps }));
  };

  const save = () => {
    if (!draft.am.length || !draft.pm.length) {
      setError("Keep at least one step in the morning and one in the evening.");
      return;
    }
    if ([...draft.am, ...draft.pm].some((s) => !s.name.trim())) {
      setError("Give every step a name.");
      return;
    }
    const tidy = (steps: CustomStep[]) => steps.map((s) => ({ ...s, name: s.name.trim() }));
    saveDetails({ ...details, plan: { active: true, am: tidy(draft.am), pm: tidy(draft.pm) } });
    router.push("/routine");
  };

  const alerts = routineAlerts(routineInUse(suggested, { ...details, plan: { active: true, ...draft } }), preferences);
  const untested = details.shelf.filter((s) => s.patch !== "passed" && [...draft.am, ...draft.pm].some((x) => x.shelfId === s.id)).map((s) => s.name);
  const conflicts = [...draft.am, ...draft.pm]
    .filter((s) => s.productId && !suitsAnswers(PRODUCTS_BY_ID[s.productId], preferences ?? DEFAULT_PREFERENCES, details.avoid))
    .map((s) => PRODUCTS_BY_ID[s.productId!].name);
  const sun = draft.am.findIndex((s) => s.role === "SUNSCREEN");
  const hints = [
    sun === -1 && draft.am.length ? "There's no sunscreen in the morning. SPF 30 or higher is the step that protects your skin most." : null,
    sun !== -1 && sun < draft.am.length - 1 ? "Sunscreen works best as the last morning step." : null,
    draft.pm.some((s) => s.role === "SUNSCREEN") ? "You don't need sunscreen in the evening." : null,
    untested.length ? `Patch test before using: ${untested.join(", ")}.` : null,
    conflicts.length ? `May not suit your answers: ${[...new Set(conflicts)].join(", ")}.` : null,
  ].filter((h) => h !== null);

  return (
    <Page>
      <Link href="/routine" className="-ml-2 mb-4 inline-flex min-h-12 items-center gap-2 px-2 text-[0.9375rem] text-muted hover:text-ink">
        <ArrowLeft size={18} strokeWidth={2} aria-hidden />
        Routine
      </Link>
      <PageTitle lead="Add, remove, rename and reorder. Choosing a product is optional.">Make your own routine</PageTitle>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Column slot="am" shelf={details.shelf} steps={draft.am} onChange={(s) => change("am", s)} />
        <Column slot="pm" shelf={details.shelf} steps={draft.pm} onChange={(s) => change("pm", s)} />
      </div>

      <div className="mt-5 empty:hidden">
        <AlertList alerts={alerts} />
      </div>
      {hints.length ? (
        <ul role="status" className="mt-5 space-y-1.5 rounded-lg bg-banner px-6 py-4 text-banner-ink">
          {hints.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      ) : null}
      {error ? (
        <p role="alert" className="mt-5 font-semibold text-danger">
          {error}
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap gap-3">
        <Button className="min-h-14 px-8" onClick={save}>
          Save and use this routine
        </Button>
        <Button
          variant="secondary"
          className="min-h-14"
          onClick={() => {
            setError("");
            setDraft({ am: fromSuggestion(suggested.morning), pm: fromSuggestion(suggested.evening) });
          }}
        >
          Start from the generated routine
        </Button>
        <Button variant="quiet" className="min-h-14" onClick={() => setDraft({ am: [], pm: [] })}>
          Start from nothing
        </Button>
      </div>
      <Note className="mt-4 max-w-[62ch]">
        Introduce one new product at a time and patch test it first. If you use a prescribed cream, follow your doctor&rsquo;s order.
      </Note>
    </Page>
  );
}

function Column({ slot, shelf, steps, onChange }: { slot: Slot; shelf: ShelfItem[]; steps: CustomStep[]; onChange: (s: CustomStep[]) => void }) {
  const morning = slot === "am";
  const title = morning ? "Morning" : "Evening";
  const patch = (id: string, p: Partial<CustomStep>) => onChange(steps.map((s) => (s.id === id ? { ...s, ...p } : s)));
  const move = (i: number, by: number) => {
    const next = [...steps];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };
  const icon = "grid size-12 place-items-center rounded-full hover:bg-sunk disabled:opacity-30";

  return (
    <section aria-labelledby={`${slot}-edit`} className={`rounded-lg p-4 sm:p-6 ${morning ? "bg-day" : "bg-dusk"}`}>
      <h2 id={`${slot}-edit`} className="mb-4 flex items-center gap-2.5 px-2 text-[1.3125rem]">
        <ColorIcon name={morning ? "sun" : "moon"} size={28} />
        {title}
      </h2>
      {steps.length ? null : <p className="px-2">No steps yet. Add the first one below.</p>}
      <ol className="space-y-3">
        {steps.map((s, i) => {
          const options = PRODUCTS.filter((p) => p.role === s.role);
          const mine = shelf.filter((x) => x.role === s.role || x.id === s.shelfId);
          return (
            <li key={s.id} className="rounded-2xl bg-surface p-3 sm:p-4">
              <div className="flex items-center gap-3">
                <StepPhoto role={s.role} productId={s.productId ?? shelf.find((x) => x.id === s.shelfId)?.productId} className="size-14" />
                <input
                  value={s.name}
                  maxLength={MAX_STEP_NAME}
                  onChange={(e) => patch(s.id, { name: e.target.value })}
                  aria-label={`${title} step ${i + 1} name`}
                  placeholder="Name this step"
                  className={`${inputClass} min-w-0 font-semibold`}
                />
              </div>
              {options.length || mine.length ? (
                <select
                  value={mine.some((x) => x.id === s.shelfId) ? `mine:${s.shelfId}` : (s.productId ?? "")}
                  onChange={(e) => {
                    const own = e.target.value.startsWith("mine:") ? e.target.value.slice(5) : undefined;
                    patch(s.id, { shelfId: own, productId: own ? null : e.target.value || null });
                  }}
                  aria-label={`Product for ${s.name || `step ${i + 1}`}`}
                  className={`${inputClass} mt-2`}
                >
                  <option value="">No product chosen</option>
                  {mine.length ? (
                    <optgroup label="My products">
                      {mine.map((x) => (
                        <option key={x.id} value={`mine:${x.id}`}>
                          {x.name}
                        </option>
                      ))}
                    </optgroup>
                  ) : null}
                  {options.length ? (
                    <optgroup label="From the store">
                      {options.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.brand} {p.name}
                        </option>
                      ))}
                    </optgroup>
                  ) : null}
                </select>
              ) : null}
              <div className="mt-1 flex justify-end">
                <button type="button" className={icon} disabled={i === 0} aria-label={`Move ${s.name} up`} onClick={() => move(i, -1)}>
                  <ArrowUp size={19} strokeWidth={2} />
                </button>
                <button type="button" className={icon} disabled={i === steps.length - 1} aria-label={`Move ${s.name} down`} onClick={() => move(i, 1)}>
                  <ArrowDown size={19} strokeWidth={2} />
                </button>
                <button type="button" className={`${icon} text-danger`} aria-label={`Remove ${s.name}`} onClick={() => onChange(steps.filter((x) => x.id !== s.id))}>
                  <Trash2 size={19} strokeWidth={2} />
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      {steps.length < MAX_STEPS ? (
        <div className="mt-4" role="group" aria-label={`Add a ${title.toLowerCase()} step`}>
          <p className="mb-2 px-2 font-semibold">Add a step</p>
          <div className="flex flex-wrap gap-2">
            {ADD.map(([role, label]) => (
              <button
                key={role}
                type="button"
                onClick={() => onChange([...steps, { id: newId(), role, name: role === "OTHER" ? "" : ROLE_TITLE[role as StepRole], productId: null }])}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-surface pr-4 pl-3 text-[0.9375rem] font-semibold hover:bg-tint"
              >
                <Plus size={16} strokeWidth={2.5} aria-hidden />
                {label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="mt-4 px-2 text-[0.9375rem]">That&rsquo;s the most steps you can add.</p>
      )}
    </section>
  );
}
