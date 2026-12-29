"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Button } from "@/components/ui";
import { MAX_QUANTITY, bagCount, productPhoto, type Product } from "@/lib/store";

/** Always on white, because the photos are. */
export function ProductPhoto({ product, className = "", eager = false }: { product: Product; className?: string; eager?: boolean }) {
  return (
    <span className={`block overflow-hidden rounded-2xl bg-white p-3 ${className}`}>
      <Image
        src={productPhoto(product)}
        alt={`${product.brand} ${product.name}`}
        width={600}
        height={600}
        unoptimized
        loading={eager ? "eager" : "lazy"}
        className="size-full object-contain"
      />
    </span>
  );
}

export function AddToBag({ product, className = "" }: { product: Product; className?: string }) {
  const { bag, setQuantity } = useApp();
  const n = bag[product.id] ?? 0;
  return (
    <Button
      variant={n ? "secondary" : "primary"}
      className={`whitespace-nowrap ${className}`}
      disabled={n >= MAX_QUANTITY}
      onClick={() => setQuantity(product.id, n + 1)}
      aria-label={`Add ${product.brand} ${product.name} to bag${n ? `, ${n} in bag` : ""}`}
    >
      {n ? <Check size={18} strokeWidth={2.5} aria-hidden /> : <Plus size={18} strokeWidth={2.5} aria-hidden />}
      {n ? `${n} in bag` : "Add to bag"}
    </Button>
  );
}

export function Quantity({ product }: { product: Product }) {
  const { bag, setQuantity } = useApp();
  const n = bag[product.id] ?? 0;
  const step = "grid size-12 place-items-center rounded-full hover:bg-line disabled:opacity-40";
  return (
    <div className="inline-flex items-center rounded-full bg-sunk" role="group" aria-label={`Quantity of ${product.name}`}>
      <button type="button" className={step} aria-label={n === 1 ? "Remove" : "One fewer"} onClick={() => setQuantity(product.id, n - 1)}>
        <Minus size={18} strokeWidth={2.5} />
      </button>
      <span aria-live="polite" className="tabular min-w-6 text-center font-bold">
        {n}
      </span>
      <button type="button" className={step} aria-label="One more" disabled={n >= MAX_QUANTITY} onClick={() => setQuantity(product.id, n + 1)}>
        <Plus size={18} strokeWidth={2.5} />
      </button>
    </div>
  );
}

/** Way back, demo notice and bag, at the top of every store page. */
export function StoreBar({ back }: { back?: { href: string; label: string } }) {
  const { bag, analysis } = useApp();
  const count = bagCount(bag);
  const to = analysis.status === "completed" ? { href: "/scan/result", label: "Back to my result" } : back;
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      {to ? (
        <Link href={to.href} className="-ml-2 inline-flex min-h-12 items-center gap-2 px-2 text-[0.9375rem] font-semibold hover:underline">
          <ArrowLeft size={18} strokeWidth={2} aria-hidden />
          {to.label}
        </Link>
      ) : (
        <span />
      )}
      <div className="flex items-center gap-3">
        <span className="rounded-full bg-banner px-3.5 py-1.5 text-[0.875rem] font-bold text-banner-ink">Demo store</span>
        <Link
          href="/store/bag"
          className="inline-flex min-h-12 items-center gap-2 rounded-full bg-surface px-5 font-bold hover:bg-tint"
        >
          <ShoppingBag size={19} strokeWidth={2} aria-hidden />
          Bag{count ? ` (${count})` : ""}
        </Link>
      </div>
    </div>
  );
}

export const DEMO_NOTE =
  "This is a student demo. Nothing is sold, prices are made up, and none of these brands is connected with DermaLens.";
