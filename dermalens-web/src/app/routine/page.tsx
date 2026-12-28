"use client";

import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { IngredientSheet } from "@/components/IngredientSheet";
import { StepList } from "@/components/StepList";
import { ButtonLink, Note, Page, PageTitle, SectionTitle } from "@/components/ui";
import { preferenceSummary } from "@/lib/types";

/** FR-06: morning and evening side by side, numbered steps with reasons, ingredient sheet, cautions. */
export default function RoutinePage() {
  const { routine, preferences } = useApp();
  const [ingredient, setIngredient] = useState<string | null>(null);

  return (
    <Page>
      <PageTitle
        lead={
          preferences
            ? preferenceSummary(preferences)
            : "A gentle routine that suits most people. Answer five questions to tailor it."
        }
        action={
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/routine/answers" variant={preferences ? "secondary" : "primary"}>
              {preferences ? "Edit my answers" : "Answer 5 questions"}
            </ButtonLink>
            <ButtonLink href="/updates" variant="secondary">
              Follow-ups
            </ButtonLink>
          </div>
        }
      >
        Your routine
      </PageTitle>

      <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_18rem]">
        <section aria-labelledby="am-title" className="rounded-[1.5rem] bg-day p-6">
          <div className="mb-6 flex items-center gap-2.5">
            <Sun size={24} strokeWidth={2} aria-hidden />
            <SectionTitle id="am-title">Morning</SectionTitle>
          </div>
          <StepList steps={routine.morning} period="am" detailed onIngredient={setIngredient} />
        </section>
        <section aria-labelledby="pm-title" className="rounded-[1.5rem] bg-dusk p-6">
          <div className="mb-6 flex items-center gap-2.5">
            <Moon size={24} strokeWidth={2} aria-hidden />
            <SectionTitle id="pm-title">Evening</SectionTitle>
          </div>
          <StepList steps={routine.evening} period="pm" detailed onIngredient={setIngredient} />
        </section>
        <aside aria-labelledby="good-to-know" className="px-2 py-6 md:col-span-2 xl:col-span-1">
          <SectionTitle id="good-to-know">Good to know</SectionTitle>
          <ul className="mt-4 grid gap-x-8 gap-y-4 text-[0.9375rem] leading-relaxed md:grid-cols-2 xl:grid-cols-1">
            {routine.cautions.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </aside>
      </div>
      <Note className="mt-6">
        Rule set {routine.ruleVersion}. These are general product types, not specific brands or treatments. Ticks reset
        each day.
      </Note>
      <IngredientSheet id={ingredient} onClose={() => setIngredient(null)} />
    </Page>
  );
}
