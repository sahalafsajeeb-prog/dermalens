"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { AddToBag, DEMO_NOTE, ProductPhoto, StoreBar } from "@/components/Store";
import { Note, Page, PageTitle } from "@/components/ui";
import { PRODUCTS, rupees, suitsAnswers } from "@/lib/store";
import type { StepRole } from "@/lib/types";

const TYPES: { id: string; label: string; roles: StepRole[] }[] = [
  { id: "all", label: "All", roles: ["CLEANSER", "HYDRATING_SERUM", "TREATMENT_SERUM", "MOISTURISER", "SUNSCREEN"] },
  { id: "cleansers", label: "Cleansers", roles: ["CLEANSER"] },
  { id: "serums", label: "Serums", roles: ["HYDRATING_SERUM", "TREATMENT_SERUM"] },
  { id: "moisturisers", label: "Moisturisers", roles: ["MOISTURISER"] },
  { id: "sunscreens", label: "Sunscreens", roles: ["SUNSCREEN"] },
];

export default function StorePage() {
  const { preferences, details } = useApp();
  const [type, setType] = useState("all");
  const [query, setQuery] = useState("");
  const [onlySuitable, setOnlySuitable] = useState(false);
  const roles = TYPES.find((t) => t.id === type)!.roles;
  const q = query.trim().toLowerCase();
  const shown = PRODUCTS.filter(
    (p) =>
      roles.includes(p.role) &&
      `${p.brand} ${p.name}`.toLowerCase().includes(q) &&
      (!onlySuitable || !preferences || suitsAnswers(p, preferences, details.avoid)),
  );

  return (
    <Page>
      <StoreBar back={{ href: "/", label: "Home" }} />
      <PageTitle lead="Everyday skincare for each step of a simple routine.">Store</PageTitle>

      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div role="radiogroup" aria-label="Product type" className="flex flex-wrap gap-2">
          {TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={type === t.id}
              onClick={() => setType(t.id)}
              className={`min-h-12 rounded-md px-5 text-[0.9375rem] font-semibold transition-colors duration-200 ${
                type === t.id ? "bg-primary text-on-primary" : "bg-sunk hover:bg-line"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <label className="relative block w-full sm:max-w-[22rem]">
          <span className="sr-only">Search products</span>
          <Search size={18} strokeWidth={2} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products or brands"
            className="min-h-12 w-full rounded-md border border-line bg-surface pr-5 pl-11 placeholder:text-muted"
          />
        </label>
      </div>
      {preferences ? (
        <label className="mt-3 inline-flex min-h-12 cursor-pointer items-center gap-3 text-[0.9375rem]">
          <input type="checkbox" checked={onlySuitable} onChange={(e) => setOnlySuitable(e.target.checked)} className="size-5 accent-primary" />
          Only products that suit my answers
        </label>
      ) : null}

      {shown.length ? (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((p, i) => (
            <li key={p.id} className="flex flex-col rounded-lg border border-line bg-surface p-3 text-center sm:p-4">
              <Link href={`/store/${p.id}`} className="group flex-1">
                <ProductPhoto product={p} className="aspect-square" eager={i < 4} />
                <span className="mt-3 block text-[0.875rem] text-muted">{p.brand}</span>
                <span className="block leading-snug font-bold group-hover:underline">{p.name}</span>
              </Link>
              <span className="tabular mt-2 text-[1.125rem] font-bold text-primary">{rupees(p.price)}</span>
              <AddToBag product={p} className="mt-3 w-full !px-2" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 text-[1.0625rem]">No products match. Try another type or search.</p>
      )}
      <Note className="mt-7 max-w-[70ch]">
        {DEMO_NOTE} Product photos:{" "}
        <a href="https://world.openbeautyfacts.org" target="_blank" rel="noreferrer" className="underline">
          Open Beauty Facts
        </a>{" "}
        contributors,{" "}
        <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer" className="underline">
          CC BY-SA
        </a>
        , cropped and resized, some with the background removed.
      </Note>
    </Page>
  );
}
