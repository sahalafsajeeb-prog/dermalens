"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Button, Note, PageTitle, Radio } from "@/components/ui";
import {
  BUDGET_LABEL,
  DEFAULT_PREFERENCES,
  FRAGRANCE_LABEL,
  LENGTH_LABEL,
  SENSITIVITY_LABEL,
  SKIN_TYPE_LABEL,
  type Preferences,
} from "@/lib/types";

const SKIN_HINT: Record<Preferences["skinType"], string> = {
  OILY: "Shiny all over by midday",
  DRY: "Tight or flaky",
  COMBINATION: "Shiny in some areas, dry in others",
  NORMAL: "Comfortable, neither oily nor dry",
  NOT_SURE: "We'll keep things gentle and simple",
};

/** FR-05: self-reported answers, the main input to the routine. */
export default function AnswersPage() {
  const { preferences, savePreferences } = useApp();
  const router = useRouter();
  const [draft, setDraft] = useState<Preferences>(preferences ?? DEFAULT_PREFERENCES);
  const set = <K extends keyof Preferences>(k: K, v: Preferences[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const questions: {
    key: keyof Preferences;
    title: string;
    options: Record<string, string>;
    hints?: Record<string, string>;
  }[] = [
    { key: "skinType", title: "How does your skin usually feel by midday?", options: SKIN_TYPE_LABEL, hints: SKIN_HINT },
    { key: "sensitivity", title: "How often do new products sting, itch or turn your skin red?", options: SENSITIVITY_LABEL },
    { key: "fragrance", title: "Fragrance in products", options: FRAGRANCE_LABEL },
    { key: "budget", title: "Budget", options: BUDGET_LABEL },
    { key: "routineLength", title: "How many steps do you want?", options: LENGTH_LABEL },
  ];

  return (
    <div className="mx-auto max-w-[80rem] px-4 pt-7 pb-12 sm:px-8 lg:pt-9">
      <Link href="/routine" className="-ml-2 mb-6 inline-flex min-h-12 items-center gap-2 px-2 text-[0.9375rem] text-muted hover:text-ink">
        <ArrowLeft size={18} strokeWidth={2} aria-hidden />
        Routine
      </Link>
      <PageTitle lead="Answer from your own experience. Your answers always count for more than a scan.">
        About your skin
      </PageTitle>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          savePreferences(draft);
          router.push("/routine");
        }}
        className="max-w-[44rem]"
      >
        {questions.map((q, qi) => (
          <fieldset key={q.key} className="mb-5 rounded-lg border border-line bg-surface p-5 sm:p-7">
            <legend className="float-left mb-3 flex w-full gap-3 px-3.5 text-[1.25rem] leading-snug font-bold">
              <span aria-hidden className="tabular text-primary">
                {qi + 1}
              </span>
              {q.title}
            </legend>
            <div className="clear-both grid gap-1">
              {Object.entries(q.options).map(([value, label]) => (
                <Radio
                  key={value}
                  name={q.key}
                  label={label}
                  hint={q.hints?.[value]}
                  checked={draft[q.key] === value}
                  onChange={() => set(q.key, value as Preferences[typeof q.key])}
                />
              ))}
            </div>
            {q.key === "fragrance" && draft.sensitivity !== "NOT_SENSITIVE" && draft.fragrance === "NO_PREFERENCE" ? (
              <Note className="mt-3 px-3.5">Because you reported sensitivity, fragrance-free options will be used anyway.</Note>
            ) : null}
          </fieldset>
        ))}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" className="min-h-14 px-8 text-[1rem]">
            Save and see my routine
          </Button>
        </div>
      </form>
    </div>
  );
}
