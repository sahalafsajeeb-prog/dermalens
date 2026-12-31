"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { AddressForm } from "@/components/AddressForm";
import { ColorIcon } from "@/components/ColorIcon";
import { DEMO_NOTE, ProductPhoto, Quantity, StoreBar } from "@/components/Store";
import { Button, ButtonLink, Note, Page, PageTitle, Panel, SectionTitle } from "@/components/ui";
import { addressLines } from "@/lib/address";
import { PRODUCTS_BY_ID, bagLines, bagTotal, rupees } from "@/lib/store";

export default function BagPage() {
  const { ready, bag, orders, address, placeDemoOrder } = useApp();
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
          {orders[0] ? (
            <dl className="mt-4 grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-1.5">
              <dt className="text-muted">Order</dt>
              <dd className="tabular font-semibold">{orders[0].id}</dd>
              <dt className="text-muted">Payment</dt>
              <dd className="font-semibold">Cash on delivery</dd>
              <dt className="text-muted">Cash due</dt>
              <dd className="tabular font-semibold">{rupees(orders[0].total)}</dd>
              {orders[0].address ? (
                <>
                  <dt className="text-muted">Deliver to</dt>
                  <dd>
                    {addressLines(orders[0].address).map((l, i) => (
                      <span key={i} className="block break-words first:font-semibold">
                        {l}
                      </span>
                    ))}
                  </dd>
                </>
              ) : null}
            </dl>
          ) : null}
          <p className="mt-4 leading-relaxed">This is a demo, so nothing will be delivered and no cash will be collected. The order and address are saved in this browser only.</p>
          <ButtonLink href="/store" className="mt-5">
            Keep browsing
          </ButtonLink>
        </div>
      ) : (
        <PageTitle>Your bag</PageTitle>
      )}

      {lines.length ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <div className="grid gap-6">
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
            {ready ? (
              <AddressForm
                id="delivery"
                saved={address}
                onSubmit={(to) => {
                  placeDemoOrder(to);
                  setPlaced(true);
                  window.scrollTo({ top: 0 });
                }}
              />
            ) : null}
          </div>
          <Panel aria-label="Order total" className="lg:sticky lg:top-44">
            <p className="flex items-baseline justify-between gap-4 text-[1.25rem] font-bold">
              Total <span className="tabular">{rupees(bagTotal(bag))}</span>
            </p>
            <div className="mt-5 flex items-center gap-4 rounded-md border border-primary bg-tint p-4">
              <ColorIcon name="cash" size={36} />
              <p className="leading-snug">
                <span className="block text-[0.875rem] text-muted">Payment method</span>
                <span className="block font-bold">Cash on delivery</span>
                <span className="block text-[0.9375rem]">
                  <span className="tabular">{rupees(bagTotal(bag))}</span> due at the door, no card
                </span>
              </p>
            </div>
            <Button type="submit" form="delivery" className="mt-5 min-h-14 w-full">
              Place demo order
            </Button>
            <Note className="mt-4">{DEMO_NOTE} No cash is collected, and you won&rsquo;t be asked for a card.</Note>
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
                  {o.address ? (
                    <span className="block text-[0.9375rem] text-muted">
                      To {o.address.name}, {o.address.city} {o.address.pin}
                    </span>
                  ) : null}
                </span>
                <span className="text-right">
                  <span className="tabular block font-bold">{rupees(o.total)}</span>
                  {o.payment === "COD" ? <span className="block text-[0.875rem] text-muted">Cash on delivery</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </Page>
  );
}
