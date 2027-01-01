"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { DEMO_NOTE, ProductPhoto } from "@/components/Store";
import { ButtonLink, Note, SectionTitle, Tag } from "@/components/ui";
import { rupees } from "@/lib/store";
import { suggestFor } from "@/lib/suggest";
import type { AnalysisResult, StepRole } from "@/lib/types";

const TABS: { id: string; label: string; roles: StepRole[] }[] = [
  { id: "cleanse", label: "Cleanse", roles: ["CLEANSER"] },
  { id: "treat", label: "Treat", roles: ["TREATMENT_SERUM", "HYDRATING_SERUM"] },
  { id: "moisturise", label: "Moisturise", roles: ["MOISTURISER"] },
  { id: "protect", label: "Protect", roles: ["SUNSCREEN"] },
];

export function Recommendations({ result, className = "" }: { result: AnalysisResult; className?: string }) {
  const { preferences, details } = useApp();
  const [tab, setTab] = useState(0);
  const [at, setAt] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const items = useMemo(
    () => suggestFor(TABS[tab].roles, result, preferences, details.avoid).slice(0, 5),
    [tab, result, preferences, details.avoid],
  );
  const item = items[at];

  const open = (i: number) => {
    setTab(i);
    setAt(0);
  };
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = (tab + step + TABS.length) % TABS.length;
    open(next);
    tabs.current[next]?.focus();
  };
  const turn = (step: number) => setAt((at + step + items.length) % items.length);
  const arrow = "grid size-12 shrink-0 place-items-center rounded-full border border-line hover:bg-sunk disabled:opacity-35";

  return (
    <section aria-labelledby="suggest-title" className={className}>
      <SectionTitle id="suggest-title">Personalised recommendations</SectionTitle>
      <p className="mt-1 text-[0.9375rem] text-muted">Matched to this photo and {preferences ? "your answers" : "gentle defaults"}</p>

      <div role="tablist" aria-label="Product type" onKeyDown={onKey} className="mt-4 grid grid-cols-4 rounded-md bg-sunk">
        {TABS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === i}
            aria-controls="suggest-panel"
            tabIndex={tab === i ? 0 : -1}
            onClick={() => open(i)}
            className={`min-h-12 border-b-2 px-1 text-[0.875rem] font-semibold sm:text-[0.9375rem] ${
              tab === i ? "border-primary bg-tint text-primary" : "border-transparent hover:bg-line"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id="suggest-panel" aria-labelledby={`tab-${TABS[tab].id}`} className="mt-5">
        {item ? (
          <>
            <div className="flex items-center gap-2 sm:gap-4">
              <button type="button" className={`${arrow} max-sm:hidden`} aria-label="Previous product" disabled={items.length < 2} onClick={() => turn(-1)}>
                <ChevronLeft size={20} />
              </button>
              <div className="flex flex-1 flex-col items-center gap-5 sm:min-h-64 sm:flex-row">
                <ProductPhoto key={item.product.id} product={item.product} eager className="size-44 shrink-0" />
                <div className="w-full">
                  <p className="text-[0.875rem] text-muted">{item.product.brand}</p>
                  <h3 className="text-[1.125rem] leading-snug font-bold">{item.product.name}</h3>
                  <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted">{item.reason}</p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <Tag>{item.product.suits.length === 4 ? "For all skin types" : `For ${item.product.suits.join(", ")} skin`}</Tag>
                    {item.product.fragrance === "none" ? <Tag>Fragrance-free</Tag> : null}
                    <Tag tone="plain">{rupees(item.product.price)}</Tag>
                  </div>
                  <div className="mt-4">
                    <ButtonLink href={`/store/${item.product.id}`} className="px-5 whitespace-nowrap">
                      View product
                    </ButtonLink>
                  </div>
                </div>
              </div>
              <button type="button" className={`${arrow} max-sm:hidden`} aria-label="Next product" disabled={items.length < 2} onClick={() => turn(1)}>
                <ChevronRight size={20} />
              </button>
            </div>
            <div className="mt-4 flex items-center justify-center gap-4">
              <button type="button" className={`${arrow} sm:hidden`} aria-label="Previous product" disabled={items.length < 2} onClick={() => turn(-1)}>
                <ChevronLeft size={20} />
              </button>
              <p aria-live="polite" className="tabular text-[0.875rem] text-muted">
                {at + 1} of {items.length}
              </p>
              <button type="button" className={`${arrow} sm:hidden`} aria-label="Next product" disabled={items.length < 2} onClick={() => turn(1)}>
                <ChevronRight size={20} />
              </button>
            </div>
          </>
        ) : (
          <p className="leading-relaxed">No product of this type in the store fits your answers.</p>
        )}
      </div>
      <Note className="mt-3">
        {DEMO_NOTE}{" "}
        <Link href="/store" className="font-semibold underline">
          See the store
        </Link>
      </Note>
    </section>
  );
}
