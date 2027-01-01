"use client";

import { useState, type ReactNode } from "react";
import { useApp } from "./AppProvider";
import { Button, Field, Note, inputClass } from "./ui";
import { INGREDIENTS } from "@/lib/catalogue";
import { GOAL_LABEL, MIN_AGE, ageFrom, validBirthYear, type FaceDetails, type Goal } from "@/lib/details";
import {
  BUDGET_LABEL,
  DEFAULT_PREFERENCES,
  FRAGRANCE_LABEL,
  LENGTH_LABEL,
  SENSITIVITY_LABEL,
  SKIN_TYPE_LABEL,
  type Preferences,
} from "@/lib/types";

const SELECTS: { key: keyof Preferences; label: string; options: Record<string, string> }[] = [
  { key: "skinType", label: "Skin type", options: SKIN_TYPE_LABEL },
  { key: "sensitivity", label: "Reaction to new products", options: SENSITIVITY_LABEL },
  { key: "fragrance", label: "Fragrance", options: FRAGRANCE_LABEL },
  { key: "budget", label: "Budget", options: BUDGET_LABEL },
  { key: "routineLength", label: "Routine length", options: LENGTH_LABEL },
];

/** Everything a person can tell DermaLens by hand, with no photo needed. */
export function FaceDetailsForm() {
  const { preferences, details, savePreferences, saveDetails } = useApp();
  const [prefs, setPrefs] = useState<Preferences>(preferences ?? DEFAULT_PREFERENCES);
  const [draft, setDraft] = useState<FaceDetails>(details);
  const [year, setYear] = useState(details.birthYear ? String(details.birthYear) : "");
  const [result, setResult] = useState<"saved" | "badYear" | null>(null);

  const toggle = <T extends string>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  const yearOk = year.trim() === "" || validBirthYear(Number(year));

  return (
    <form
      noValidate
      onChange={() => setResult(null)}
      onSubmit={(e) => {
        e.preventDefault();
        if (!yearOk) {
          setResult("badYear");
          document.getElementById("birth-year")?.focus();
          return;
        }
        savePreferences(prefs);
        saveDetails({ ...details, goals: draft.goals, avoid: draft.avoid, birthYear: year.trim() ? Number(year) : null });
        setResult("saved");
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="birth-year"
          label="Year of birth"
          hint={year.trim() && yearOk ? `Age ${ageFrom(Number(year))} this year` : "Optional. For your records only."}
          error={result === "badYear" ? `Enter a four-digit year. DermaLens is for people aged ${MIN_AGE} or over.` : undefined}
        >
          <input
            id="birth-year"
            inputMode="numeric"
            autoComplete="bday-year"
            maxLength={4}
            value={year}
            onChange={(e) => setYear(e.target.value.replace(/\D/g, ""))}
            aria-invalid={result === "badYear"}
            aria-describedby="birth-year-note"
            className={inputClass}
          />
        </Field>
        {SELECTS.map((s) => (
          <Field key={s.key} id={s.key} label={s.label}>
            <select
              id={s.key}
              value={prefs[s.key]}
              onChange={(e) => setPrefs({ ...prefs, [s.key]: e.target.value } as Preferences)}
              className={inputClass}
            >
              {Object.entries(s.options).map(([v, text]) => (
                <option key={v} value={v}>
                  {text}
                </option>
              ))}
            </select>
          </Field>
        ))}
      </div>

      <Choices legend="What would you like to look after?" hint="For your records. These don't change your routine.">
        {(Object.keys(GOAL_LABEL) as Goal[]).map((g) => (
          <Chip key={g} label={GOAL_LABEL[g]} checked={draft.goals.includes(g)} onChange={() => setDraft({ ...draft, goals: toggle(draft.goals, g) })} />
        ))}
      </Choices>

      <Choices legend="Ingredients to avoid" hint="Product types that usually contain these are left out of your routine.">
        {INGREDIENTS.map((i) => (
          <Chip key={i.id} label={i.name} checked={draft.avoid.includes(i.id)} onChange={() => setDraft({ ...draft, avoid: toggle(draft.avoid, i.id) })} />
        ))}
      </Choices>

      <div className="mt-7 flex flex-wrap items-center gap-4">
        <Button type="submit">Save face details</Button>
        <p role="status" className="font-semibold text-primary">
          {result === "saved" ? "Saved. Your routine is up to date." : ""}
        </p>
      </div>
      <Note className="mt-3">You enter these yourself. A scan may estimate skin type or skin age, but it never changes what you put here.</Note>
    </form>
  );
}

function Choices({ legend, hint, children }: { legend: string; hint: string; children: ReactNode }) {
  return (
    <fieldset className="mt-7">
      <legend className="font-semibold">{legend}</legend>
      <p className="text-[0.9375rem] text-muted">{hint}</p>
      <div className="mt-3 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Chip({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="cursor-pointer">
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span className="inline-flex min-h-11 items-center rounded-md bg-sunk px-4 text-[0.9375rem] font-semibold peer-checked:bg-primary peer-checked:text-on-primary peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">
        {label}
      </span>
    </label>
  );
}
