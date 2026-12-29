"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { IngredientSheet } from "@/components/IngredientSheet";
import { AddToBag, DEMO_NOTE, ProductPhoto, StoreBar } from "@/components/Store";
import { Button, Note, Page } from "@/components/ui";
import { INGREDIENTS_BY_ID } from "@/lib/catalogue";
import { rupees, suitsAnswers, type Product } from "@/lib/store";
import { ROLE_TITLE } from "@/lib/types";

const FRAGRANCE: Record<Product["fragrance"], string> = {
  none: "None listed",
  listed: "Contains fragrance",
  unknown: "Not known, check the pack",
};

export function ProductDetail({ product: p }: { product: Product }) {
  const { bag, setQuantity, preferences, details } = useApp();
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);
  const conflict = preferences && !suitsAnswers(p, preferences, details.avoid);

  return (
    <Page>
      <StoreBar back={{ href: "/store", label: "Store" }} />
      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        <ProductPhoto product={p} className="aspect-square w-full max-w-[34rem] !rounded-[1.75rem] !p-6" eager />
        <div>
          <p className="text-[1.0625rem] font-semibold text-muted">{p.brand}</p>
          <h1 className="mt-1 text-[clamp(1.75rem,3vw,2.375rem)] leading-[1.12] font-extrabold tracking-[-0.025em]">{p.name}</h1>
          <p className="tabular mt-4 text-[1.75rem] leading-none font-extrabold">
            {rupees(p.price)} <span className="text-[0.9375rem] font-normal text-muted">demo price</span>
          </p>
          <p className="mt-5 max-w-[56ch] text-[1.0625rem] leading-relaxed">{p.about}</p>
          {conflict ? (
            <p className="mt-4 rounded-2xl bg-banner px-5 py-3.5 leading-relaxed text-banner-ink">
              This may not suit the answers you gave. Check the ingredients first.
            </p>
          ) : null}
          <div className="mt-6 flex flex-wrap gap-3">
            <AddToBag product={p} className="min-h-14 px-8" />
            <Button
              variant="secondary"
              className="min-h-14 px-8"
              onClick={() => {
                if (!bag[p.id]) setQuantity(p.id, 1);
                router.push("/store/bag");
              }}
            >
              Buy now
            </Button>
          </div>

          <dl className="mt-8 divide-y divide-line border-y border-line [&_dd]:mt-1 [&_dd]:leading-relaxed [&_div]:py-4 [&_dt]:font-semibold">
            <div>
              <dt>Routine step</dt>
              <dd>{ROLE_TITLE[p.role]}</dd>
            </div>
            <div>
              <dt>How to use</dt>
              <dd>{p.use}</dd>
            </div>
            <div>
              <dt>Fragrance</dt>
              <dd>{FRAGRANCE[p.fragrance]}</dd>
            </div>
            <div>
              <dt>Includes</dt>
              <dd className="flex flex-wrap gap-2 pt-1">
                {p.ingredientIds.map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setOpen(id)}
                    className="min-h-11 rounded-full bg-sunk px-4 text-[0.9375rem] font-semibold hover:bg-primary hover:text-on-primary"
                  >
                    {INGREDIENTS_BY_ID[id]?.name ?? id}
                  </button>
                ))}
              </dd>
            </div>
          </dl>
          <Note className="mt-5">
            Patch test anything new. Ingredients come from a community database and formulas change, so check the pack. {DEMO_NOTE}{" "}
            <Link href={`https://world.openbeautyfacts.org/product/${p.code}`} target="_blank" rel="noreferrer" className="underline">
              Photo and data: Open Beauty Facts, CC BY-SA
            </Link>
          </Note>
        </div>
      </div>
      <IngredientSheet id={open} onClose={() => setOpen(null)} />
    </Page>
  );
}
