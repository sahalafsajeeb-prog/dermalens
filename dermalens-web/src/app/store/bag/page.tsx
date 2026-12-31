"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { DEMO_NOTE, ProductPhoto, Quantity, StoreBar } from "@/components/Store";
import { Button, ButtonLink, Note, Page, PageTitle, Panel, SectionTitle } from "@/components/ui";
import { PRODUCTS_BY_ID, bagLines, bagTotal, rupees } from "@/lib/store";

export default function BagPage() {
  const { bag, orders, placeDemoOrder } = useApp();
  const [placed, setPlaced] = useState(false);
  const lines = bagLines(bag);

  // Next keeps visited pages alive while hidden, so forget the confirmation on leaving.
  useEffect(() => () => setPlaced(false), []);

  return (
    <Page>
      <StoreBar back={{ href: "/store", label: "Store" }} />
      {placed && !lines.length ? (
        <div role="status" className="fade-in mb-10 rounded-lg bg-tint p-7">
          <span className="grid size-12 place-items-center rounded-full bg-primary text-on-primary">
            <Check size={26} strokeWidth={3} aria-hidden />
          </span>
          <h1 className="mt-4 text-[1.75rem] leading-tight">Demo order placed</h1>
          <p className="mt-2 leading-relaxed">No money was taken and nothing will be delivered. It is saved in this browser only.</p>
          <ButtonLink href="/store" className="mt-5">
            Keep browsing
          </ButtonLink>
        </div>
      ) : (
        <PageTitle>Your bag</PageTitle>
      )}

      {lines.length ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <ul className="divide-y divide-line rounded-lg border border-line bg-surface px-5">
            {lines.map(({ product: p, quantity }) => (
              <li key={p.id} className="flex flex-wrap items-center gap-4 py-4">
                <Link href={`/store/${p.id}`} className="flex min-w-[14rem] flex-1 items-center gap-4 hover:underline">
                  <ProductPhoto product={p} className="size-24 shrink-0" />
                  <span>
                    <span className="block text-[0.875rem] text-muted">{p.brand}</span>
                    <span className="block leading-snug font-bold">{p.name}</span>
                  </span>
                </Link>
                <Quantity product={p} />
                <span className="tabular ml-auto min-w-20 text-right font-bold">{rupees(p.price * quantity)}</span>
              </li>
            ))}
          </ul>
          <Panel aria-label="Order total">
            <p className="flex items-baseline justify-between gap-4 text-[1.25rem] font-bold">
              Total <span className="tabular">{rupees(bagTotal(bag))}</span>
            </p>
            <Button
              className="mt-5 min-h-14 w-full"
              onClick={() => {
                placeDemoOrder();
                setPlaced(true);
                window.scrollTo({ top: 0 });
              }}
            >
              Place demo order
            </Button>
            <Note className="mt-4">{DEMO_NOTE} You won&rsquo;t be asked for an address or card.</Note>
          </Panel>
        </div>
      ) : placed ? null : (
        <div>
          <p className="text-[1.0625rem]">Your bag is empty.</p>
          <ButtonLink href="/store" className="mt-5">
            Browse the store
          </ButtonLink>
        </div>
      )}

      {orders.length ? (
        <section aria-labelledby="orders-title" className="mt-12">
          <SectionTitle id="orders-title">Demo orders</SectionTitle>
          <ul className="mt-4 divide-y divide-line rounded-lg border border-line bg-surface px-6">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
                <span>
                  <span className="font-semibold">
                    {new Date(o.timestamp).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                  </span>
                  <span className="block text-[0.9375rem] text-muted">
                    {o.lines.map((l) => `${l.quantity} × ${PRODUCTS_BY_ID[l.id]?.name ?? "Removed product"}`).join(", ")}
                  </span>
                </span>
                <span className="tabular font-bold">{rupees(o.total)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Page>
  );
}
