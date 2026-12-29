"use client";

import { Check, ScanFace } from "lucide-react";
import type { RoutineStep } from "@/lib/types";
import { INGREDIENTS_BY_ID } from "@/lib/catalogue";
import { PRODUCTS_BY_ID } from "@/lib/store";
import { useApp } from "./AppProvider";
import { Pack } from "./Pack";
import { SampleMark } from "./ui";

export type Period = "am" | "pm";
export const stepId = (period: Period, step: RoutineStep) => `${period}-${step.id ?? step.role}`;

/** Ordered steps, each with its pack and a tick for today. */
export function StepList({
  steps,
  period,
  detailed = false,
  onIngredient,
}: {
  steps: RoutineStep[];
  period: Period;
  detailed?: boolean;
  onIngredient?: (id: string) => void;
}) {
  const { doneToday, toggleStep } = useApp();
  return (
    <ol className={detailed ? "space-y-7" : "space-y-1"}>
      {steps.map((s) => {
        const id = stepId(period, s);
        const done = doneToday.includes(id);
        return (
          <li key={id} className="flex gap-3.5">
            {detailed ? (
              <Pack role={s.role} className="h-16 w-[3.2rem] shrink-0" />
            ) : (
              <span className="my-0.5 grid size-11 shrink-0 place-items-center rounded-xl bg-tint">
                <Pack role={s.role} className="h-9" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-start gap-2">
                <div className={`min-w-0 flex-1 ${detailed ? "pt-1" : "self-center"}`}>
                  <h3 className="text-[1.0625rem] leading-snug font-bold">
                    <span className="tabular">{s.number}. </span>
                    {s.title}
                  </h3>
                  {detailed ? (
                    <p className="mt-0.5 text-[0.9375rem] text-muted">
                      {s.custom
                        ? s.productId
                          ? `${PRODUCTS_BY_ID[s.productId].brand} ${PRODUCTS_BY_ID[s.productId].name}`
                          : null
                        : s.category
                        ? s.category.name
                        : "No matching category in the local catalogue. Choose a gentle, fragrance-free option."}
                      {s.category?.isSample ? <SampleMark /> : null}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  aria-pressed={done}
                  aria-label={`${s.title}, done today`}
                  onClick={() => toggleStep(id)}
                  className="group -mr-2 grid size-12 shrink-0 place-items-center rounded-full"
                >
                  <span
                    className={`grid size-7 place-items-center rounded-full border-2 transition-colors duration-200 ${
                      done ? "border-primary bg-primary text-on-primary" : "border-muted text-transparent group-hover:bg-tint"
                    }`}
                  >
                    <Check size={16} strokeWidth={3} aria-hidden />
                  </span>
                </button>
              </div>
              {detailed ? (
                <>
                  {s.reason ? <p className="mt-2 max-w-[60ch] leading-relaxed">{s.reason}</p> : null}
                  {s.fromScan ? (
                    <p className="mt-2 flex max-w-[60ch] gap-2 leading-relaxed font-semibold">
                      <ScanFace size={19} strokeWidth={2} aria-label="From your scan:" role="img" className="mt-1 shrink-0" />
                      {s.fromScan}
                    </p>
                  ) : null}
                  {s.ingredientIds.length && onIngredient ? (
                    <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Typical ingredients">
                      {s.ingredientIds.map((i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => onIngredient(i)}
                          className="min-h-10 rounded-full bg-surface px-3.5 text-[0.875rem] font-semibold hover:bg-primary hover:text-on-primary"
                        >
                          {INGREDIENTS_BY_ID[i]?.name ?? i}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
