"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { ColorIcon } from "@/components/ColorIcon";
import { useApp } from "@/components/AppProvider";
import { IngredientSheet } from "@/components/IngredientSheet";
import { StepPhoto } from "@/components/StepPhoto";
import { Note, PageTitle, SampleMark } from "@/components/ui";
import { CATEGORIES, INGREDIENTS, INGREDIENTS_BY_ID, categoryMatches, ingredientMatches } from "@/lib/catalogue";
import { isCompatible } from "@/lib/routine";
import { DEFAULT_PREFERENCES, ROLE_TITLE } from "@/lib/types";

/** FR-07: ingredients and product types, filterable by the user's answers. */
export default function IngredientsPage() {
  const { preferences } = useApp();
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"ingredients" | "types">("ingredients");
  const [onlyMatching, setOnlyMatching] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  // Prefill from the top-bar search (?q=), without useSearchParams.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (q) setQuery(q.slice(0, 100));
  }, []);

  const ingredients = useMemo(() => INGREDIENTS.filter((i) => ingredientMatches(i, query)), [query]);
  const categories = useMemo(
    () =>
      CATEGORIES.filter(
        (c) => categoryMatches(c, query) && (!onlyMatching || isCompatible(c, preferences ?? DEFAULT_PREFERENCES)),
      ),
    [query, onlyMatching, preferences],
  );
  const empty = view === "ingredients" ? ingredients.length === 0 : categories.length === 0;

  return (
    <div className="mx-auto max-w-[80rem] px-4 pt-7 pb-12 sm:px-8 lg:pt-9">
      <PageTitle lead="General cosmetic descriptions stored on this device, each with cautions and a source note. Not medical advice.">
        Ingredient guide
      </PageTitle>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-[26rem]">
          <span className="sr-only">Search ingredients or product types</span>
          <ColorIcon name="search" size={20} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search, e.g. niacinamide"
            className="min-h-13 w-full rounded-md border border-line bg-surface pr-12 pl-11 text-[1rem] placeholder:text-muted focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-search-cancel-button]:hidden"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-full hover:bg-sunk"
            >
              <X size={18} strokeWidth={2} />
            </button>
          ) : null}
        </label>

        <div role="radiogroup" aria-label="Show" className="inline-flex self-start rounded-md bg-sunk p-1">
          {(
            [
              ["ingredients", `Ingredients (${ingredients.length})`],
              ["types", `Product types (${categories.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={view === id}
              onClick={() => setView(id)}
              className={`tabular min-h-11 rounded-md px-4 text-[0.9375rem] font-semibold transition-colors duration-200 ${
                view === id ? "bg-primary text-on-primary" : "text-muted hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {view === "types" ? (
        <label className="mt-5 flex min-h-12 cursor-pointer items-center gap-3 text-[0.9375rem]">
          <input type="checkbox" checked={onlyMatching} onChange={(e) => setOnlyMatching(e.target.checked)} className="size-5 accent-primary" />
          Only types that suit my answers
          {onlyMatching && !preferences ? <span className="text-muted">(default answers used)</span> : null}
        </label>
      ) : null}

      <div className="mt-8">
        {empty ? (
          <div className="max-w-[44rem] rounded-lg border border-line bg-surface p-6 sm:p-9">
            <p className="font-bold text-[1.45rem] leading-snug">
              {query.trim() ? <>&ldquo;{query.trim()}&rdquo; isn&rsquo;t in the local catalogue</> : "Nothing matches"}
            </p>
            <p className="mt-2 text-[1rem] leading-relaxed text-muted">
              DermaLens only shows information it has stored and won&rsquo;t make up facts. Check the product label or
              ask a pharmacist.
            </p>
            {query.trim() ? (
              <Link
                href={`/ask?q=${encodeURIComponent(`What is ${query.trim()} and what does it do in skincare?`)}`}
                className="mt-5 inline-flex min-h-12 items-center gap-1.5 font-semibold underline decoration-muted hover:decoration-ink"
              >
                Ask Gemini about &ldquo;{query.trim()}&rdquo; instead (goes online)
                <ArrowRight size={16} strokeWidth={2} aria-hidden />
              </Link>
            ) : null}
          </div>
        ) : view === "ingredients" ? (
          <ul className="grid gap-x-3 rounded-lg border border-line bg-surface p-3 md:grid-cols-2 xl:grid-cols-3">
            {ingredients.map((i) => (
              <li key={i.id}>
                <button
                  type="button"
                  onClick={() => setOpen(i.id)}
                  className="flex h-full w-full flex-col rounded-2xl p-4 text-left transition-colors duration-200 hover:bg-tint"
                >
                  <span className="block text-[1.0625rem] font-bold">
                    {i.name}
                    {i.isSample ? <SampleMark /> : null}
                  </span>
                  <span className="mt-1 line-clamp-2 block text-[0.9375rem] leading-relaxed text-muted">{i.cosmeticPurpose}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="space-y-3">
            {categories.map((c) => (
              <li key={c.id} className="grid gap-x-10 gap-y-4 rounded-lg border border-line bg-surface p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                <div className="flex gap-4">
                  <StepPhoto role={c.role} className="size-20" />
                  <div>
                    <h2 className="text-[1.25rem] leading-snug">
                      {c.name}
                      {c.isSample ? <SampleMark /> : null}
                    </h2>
                    <p className="mt-0.5 text-[0.9375rem] text-muted">{ROLE_TITLE[c.role]}</p>
                  </div>
                </div>
                <div>
                  <p className="text-[1rem] leading-relaxed">{c.description}</p>
                  <p className="mt-2 text-[0.9375rem] text-muted">
                    {c.preferenceTags.filter((t) => !t.startsWith("budget-")).join(" · ")}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {c.ingredientIds.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setOpen(id)}
                        className="min-h-10 rounded-md bg-sunk px-3.5 text-[0.875rem] font-semibold hover:bg-primary hover:text-on-primary"
                      >
                        {INGREDIENTS_BY_ID[id]?.name ?? id}
                      </button>
                    ))}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Note className="mt-6 max-w-[60ch]">
        &ldquo;Sample entry&rdquo; marks illustrative items included to show how filtering works. Product types are
        generic. The demo store shows real products, whose current formulas aren&rsquo;t verified.
      </Note>
      <IngredientSheet id={open} onClose={() => setOpen(null)} />
    </div>
  );
}
