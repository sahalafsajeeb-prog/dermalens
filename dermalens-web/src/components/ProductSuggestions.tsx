"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useApp } from "@/components/AppProvider";
import { AddToBag, DEMO_NOTE, ProductPhoto } from "@/components/Store";
import { Note, SectionTitle } from "@/components/ui";
import { rupees } from "@/lib/store";
import { suggestProducts } from "@/lib/suggest";
import type { AnalysisResult } from "@/lib/types";

export function ProductSuggestions({ result }: { result: AnalysisResult }) {
  const { preferences, details } = useApp();
  const items = useMemo(() => suggestProducts(result, preferences, details.avoid), [result, preferences, details.avoid]);
  return (
    <section aria-labelledby="suggest-title" className="mt-10">
      <div className="flex items-center justify-between gap-4">
        <SectionTitle id="suggest-title">Suggested products</SectionTitle>
        <Link href="/store" className="inline-flex min-h-12 items-center font-semibold underline">
          See the store
        </Link>
      </div>
      {items.length ? (
        <ul className="mt-2 divide-y divide-line rounded-[1.5rem] bg-surface px-5">
          {items.map(({ product, reason }) => (
            <li key={product.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
              <Link href={`/store/${product.id}`} className="flex min-w-[15rem] flex-1 items-center gap-4 hover:underline">
                <ProductPhoto product={product} className="size-24 shrink-0" />
                <span>
                  <span className="block text-[0.875rem] text-muted">{product.brand}</span>
                  <span className="block leading-snug font-bold">{product.name}</span>
                  <span className="mt-1 block text-[0.875rem] leading-snug text-muted">{reason}</span>
                </span>
              </Link>
              <span className="ml-auto flex items-center gap-4">
                <span className="tabular font-bold">{rupees(product.price)}</span>
                <AddToBag product={product} className="px-5" />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 leading-relaxed">No product in the store fits what you asked to avoid.</p>
      )}
      <Note className="mt-3">
        Matched to this photo and {preferences ? "your answers" : "gentle defaults, as you haven't answered the skin questions"}. Your
        routine still comes only from your answers. {DEMO_NOTE}
      </Note>
    </section>
  );
}
