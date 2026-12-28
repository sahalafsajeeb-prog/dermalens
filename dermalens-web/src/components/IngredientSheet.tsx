"use client";

import { INGREDIENTS_BY_ID } from "@/lib/catalogue";
import { Dialog, SampleMark } from "./ui";

/** Ingredient detail sheet. Unknown ids say so instead of inventing facts (TC-07). */
export function IngredientSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const ingredient = id ? INGREDIENTS_BY_ID[id] : undefined;
  return (
    <Dialog
      open={id != null}
      onClose={onClose}
      variant="sheet"
      labelledBy="ingredient-title"
      title={
        <>
          {ingredient?.name ?? id}
          {ingredient?.isSample ? <SampleMark /> : null}
        </>
      }
    >
      {ingredient ? (
        <div className="space-y-6">
          {ingredient.aliases.length ? (
            <p className="-mt-2 text-[0.9375rem] text-muted">Also listed as {ingredient.aliases.join(", ")}</p>
          ) : null}
          <section>
            <h3 className="font-bold">What it does</h3>
            <p className="mt-1 leading-relaxed">{ingredient.cosmeticPurpose}</p>
          </section>
          <section>
            <h3 className="font-bold">Cautions</h3>
            <p className="mt-1 leading-relaxed">{ingredient.cautions}</p>
          </section>
          <p className="text-[0.9375rem] leading-relaxed text-muted">
            Source note: {ingredient.sourceNote}
          </p>
        </div>
      ) : (
        <p className="leading-relaxed">
          DermaLens has no stored information about this ingredient, so it won&rsquo;t guess. Check the product label or
          ask a pharmacist.
        </p>
      )}
    </Dialog>
  );
}
