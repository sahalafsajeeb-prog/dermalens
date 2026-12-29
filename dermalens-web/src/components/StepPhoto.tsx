import Image from "next/image";
import { PRODUCTS_BY_ID, productPhoto } from "@/lib/store";
import type { StepRole } from "@/lib/types";

const FILE: Record<StepRole | "OTHER", string> = {
  CLEANSER: "cleanser",
  HYDRATING_SERUM: "hydrating-serum",
  TREATMENT_SERUM: "treatment-serum",
  MOISTURISER: "moisturiser",
  SUNSCREEN: "sunscreen",
  OTHER: "other",
};

/** A square photo for a routine step: the chosen store product, or an unbranded one of its type. */
export function StepPhoto({ role, productId, className = "" }: { role: StepRole | "OTHER"; productId?: string | null; className?: string }) {
  return (
    <span className={`block aspect-square shrink-0 overflow-hidden rounded-2xl bg-white ${className}`}>
      <Image
        src={productId ? productPhoto(PRODUCTS_BY_ID[productId]) : `/photos/steps/${FILE[role]}.webp`}
        alt=""
        width={320}
        height={320}
        unoptimized
        className={`size-full ${productId ? "object-contain p-1" : "object-cover"}`}
      />
    </span>
  );
}
