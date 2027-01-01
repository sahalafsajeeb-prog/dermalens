"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { ShelfNotices } from "@/components/ShelfNotices";
import { StepPhoto } from "@/components/StepPhoto";
import { Button, ConfirmDialog, Field, Note, Page, PageTitle, Panel, SectionTitle, Tag, inputClass } from "@/components/ui";
import { localDate } from "@/lib/followups";
import {
  ACTIVE_LABEL,
  MAX_SHELF,
  MAX_SHELF_NAME,
  MAX_WEEKS,
  USUAL_WEEKS,
  activesInName,
  activesInProduct,
  finishDate,
  shelfNotices,
  type Active,
  type ShelfItem,
} from "@/lib/shelf";
import { PRODUCTS, PRODUCTS_BY_ID } from "@/lib/store";

const KIND: Record<ShelfItem["role"], string> = {
  CLEANSER: "Cleanser",
  HYDRATING_SERUM: "Hydrating serum",
  TREATMENT_SERUM: "Treatment or active serum",
  MOISTURISER: "Moisturiser",
  SUNSCREEN: "Sunscreen",
  OTHER: "Something else",
};

const fmt = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" });
const show = (d: string) => fmt.format(new Date(`${d}T00:00:00Z`));
const blank = (): ShelfItem => ({
  id: Math.random().toString(36).slice(2, 10),
  name: "",
  role: "CLEANSER",
  productId: null,
  actives: [],
  opened: null,
  weeks: USUAL_WEEKS.CLEANSER,
  patch: "needed",
});

/** The products someone owns. Feeds the combination check and the patch test and replacement reminders. */
export default function ProductsPage() {
  const { details, saveDetails } = useApp();
  const [editing, setEditing] = useState<ShelfItem | null>(null);
  const [removing, setRemoving] = useState<ShelfItem | null>(null);
  // Next keeps visited pages alive while hidden, so a half-filled form shouldn't be waiting on return.
  useEffect(() => () => setEditing(null), []);
  const { shelf } = details;
  const today = localDate();
  const notices = shelfNotices(shelf, today);

  const remove = (id: string) => {
    const unlink = <T extends { shelfId?: string }>(steps: T[]) => steps.map((s) => (s.shelfId === id ? { ...s, shelfId: undefined } : s));
    saveDetails({
      ...details,
      shelf: shelf.filter((s) => s.id !== id),
      plan: details.plan && { ...details.plan, am: unlink(details.plan.am), pm: unlink(details.plan.pm) },
    });
  };

  return (
    <Page>
      <Link href="/routine" className="-ml-2 mb-4 inline-flex min-h-12 items-center gap-2 px-2 text-[0.9375rem] text-muted hover:text-ink">
        <ArrowLeft size={18} aria-hidden />
        Routine
      </Link>
      <PageTitle
        lead="Add what you own to get combination warnings, patch test reminders and a nudge before something runs out."
        action={
          !editing && shelf.length && shelf.length < MAX_SHELF ? (
            <Button onClick={() => setEditing(blank())}>
              <Plus size={18} strokeWidth={2.5} aria-hidden /> Add a product
            </Button>
          ) : null
        }
      >
        My products
      </PageTitle>

      {editing ? (
        <ItemForm
          key={editing.id}
          item={editing}
          isNew={!shelf.some((s) => s.id === editing.id)}
          today={today}
          onCancel={() => setEditing(null)}
          onSave={(item) => {
            saveDetails({ ...details, shelf: shelf.some((s) => s.id === item.id) ? shelf.map((s) => (s.id === item.id ? item : s)) : [...shelf, item] });
            setEditing(null);
          }}
        />
      ) : null}

      {!shelf.length && !editing ? (
        <Panel className="max-w-[44rem]">
          <SectionTitle>No products yet</SectionTitle>
          <p className="mt-2 leading-relaxed text-muted">Start with the ones you use most days.</p>
          <Button className="mt-5" onClick={() => setEditing(blank())}>
            <Plus size={18} strokeWidth={2.5} aria-hidden /> Add a product
          </Button>
        </Panel>
      ) : null}

      <ul role="list" className="grid items-start gap-5 lg:grid-cols-2">
        {shelf.map((s) => {
          const finish = finishDate(s);
          const needs = notices.some((n) => n.item.id === s.id);
          return (
            <li key={s.id} className="rounded-lg border border-line bg-surface p-5">
              <div className="flex gap-4">
                <StepPhoto role={s.role} productId={s.productId} className="size-20" />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[1.125rem] leading-snug break-words">{s.name}</h2>
                  <p className="text-[0.9375rem] text-muted">{KIND[s.role]}</p>
                  {s.actives.length ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {s.actives.map((a) => (
                        <Tag key={a}>{ACTIVE_LABEL[a]}</Tag>
                      ))}
                    </div>
                  ) : null}
                  <p className="mt-2 text-[0.9375rem]">
                    {s.opened ? `Opened ${show(s.opened)}. ${finish && !needs ? `Should last until about ${show(finish)}.` : ""}` : "Not opened yet."}
                  </p>
                </div>
              </div>
              <ShelfNotices only={s.id} />
              <div className="mt-2 flex justify-end gap-2">
                <Button variant="quiet" aria-label={`Edit ${s.name}`} onClick={() => setEditing(s)}>
                  Edit
                </Button>
                <Button variant="quiet" className="text-danger" aria-label={`Remove ${s.name}`} onClick={() => setRemoving(s)}>
                  Remove
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {shelf.length >= MAX_SHELF ? <Note className="mt-4">That&rsquo;s the most products you can add. Remove one to add another.</Note> : null}
      <Note className="mt-6 max-w-[70ch]">
        Reminders show here, on your routine page, and in your routine emails if you turned those on. How long a product lasts is a guess from when you
        opened it, so check the pack for its use-by date too.
      </Note>

      <ConfirmDialog
        open={removing != null}
        onClose={() => setRemoving(null)}
        title="Remove this product?"
        body={`${removing?.name ?? ""} and its reminders will be removed. Steps in your own routine stay.`}
        confirmLabel="Remove"
        destructive
        onConfirm={() => removing && remove(removing.id)}
      />
    </Page>
  );
}

function ItemForm({ item, isNew, today, onSave, onCancel }: { item: ShelfItem; isNew: boolean; today: string; onSave: (s: ShelfItem) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(item);
  const [weeks, setWeeks] = useState(String(item.weeks));
  const [errors, setErrors] = useState<{ name?: string; opened?: string; weeks?: string }>({});
  const set = (patch: Partial<ShelfItem>) => {
    setErrors({});
    setDraft((d) => ({ ...d, ...patch }));
  };
  const setRole = (role: ShelfItem["role"]) => {
    // Follow the usual length for the type until the person changes it.
    if (Number(weeks) === USUAL_WEEKS[draft.role]) setWeeks(String(USUAL_WEEKS[role]));
    set({ role });
  };
  // Ticks strong ingredients it can read in the name. They can still be unticked.
  const setName = (name: string) =>
    set({ name, actives: [...new Set([...draft.actives.filter((a) => !activesInName(draft.name).includes(a)), ...activesInName(name)])] });

  return (
    <Panel aria-labelledby="form-title" className="mb-6 max-w-[48rem] sm:p-8">
      <SectionTitle id="form-title">{isNew ? "Add a product" : "Edit product"}</SectionTitle>
      <form
        noValidate
        className="mt-5 space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          const n = Number(weeks);
          const found = {
            ...(draft.name.trim() ? {} : { name: "Enter the product's name." }),
            ...(draft.opened && draft.opened > today ? { opened: "Choose today or an earlier date." } : {}),
            ...(Number.isInteger(n) && n >= 1 && n <= MAX_WEEKS ? {} : { weeks: `Enter a whole number from 1 to ${MAX_WEEKS}.` }),
          };
          setErrors(found);
          const first = Object.keys(found)[0];
          if (first) document.getElementById(`item-${first}`)?.focus();
          else onSave({ ...draft, name: draft.name.trim(), weeks: n });
        }}
      >
        {isNew ? (
          <Field id="item-store" label="Fill in from the store" hint="Optional. Or type your own below.">
            <select
              id="item-store"
              value={draft.productId ?? ""}
              className={inputClass}
              onChange={(e) => {
                const p = PRODUCTS_BY_ID[e.target.value];
                if (!p) return set({ productId: null });
                setWeeks(String(USUAL_WEEKS[p.role]));
                set({ productId: p.id, role: p.role, name: `${p.brand} ${p.name}`.slice(0, MAX_SHELF_NAME).trim(), actives: [...new Set([...activesInProduct(p.id), ...activesInName(p.name)])] });
              }}
            >
              <option value="">Not from the store</option>
              {PRODUCTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.brand} {p.name}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="item-name" label="Name" error={errors.name}>
            <input id="item-name" value={draft.name} maxLength={MAX_SHELF_NAME} aria-invalid={Boolean(errors.name)} aria-describedby="item-name-note" onChange={(e) => setName(e.target.value)} className={inputClass} />
          </Field>
          <Field id="item-role" label="Type">
            <select id="item-role" value={draft.role} onChange={(e) => setRole(e.target.value as ShelfItem["role"])} className={inputClass}>
              {Object.entries(KIND).map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <fieldset>
          <legend className="font-semibold">Strong ingredients in it</legend>
          <p className="text-[0.9375rem] text-muted">Check the label. These are the ones that can clash.</p>
          <div className="mt-2 grid gap-x-6 sm:grid-cols-2">
            {(Object.keys(ACTIVE_LABEL) as Active[]).map((a) => (
              <label key={a} className="flex min-h-12 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={draft.actives.includes(a)}
                  onChange={(e) => set({ actives: e.target.checked ? [...draft.actives, a] : draft.actives.filter((x) => x !== a) })}
                  className="size-5 accent-primary"
                />
                {ACTIVE_LABEL[a]}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="item-opened" label="Opened on" hint="Leave empty if it's still sealed." error={errors.opened}>
            <input id="item-opened" type="date" max={today} value={draft.opened ?? ""} aria-invalid={Boolean(errors.opened)} aria-describedby="item-opened-note" onChange={(e) => set({ opened: e.target.value || null })} className={inputClass} />
          </Field>
          <Field id="item-weeks" label="Lasts about (weeks)" hint="Our guess for this type. Change it if you know better." error={errors.weeks}>
            <input
              id="item-weeks"
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_WEEKS}
              value={weeks}
              aria-invalid={Boolean(errors.weeks)}
              aria-describedby="item-weeks-note"
              onChange={(e) => {
                setErrors({});
                setWeeks(e.target.value);
              }}
              className={inputClass}
            />
          </Field>
        </div>
        {isNew ? (
          <label className="flex min-h-12 cursor-pointer items-start gap-3">
            <input type="checkbox" checked={draft.patch === "needed"} onChange={(e) => set({ patch: e.target.checked ? "needed" : "passed" })} className="mt-0.5 size-5 shrink-0 accent-primary" />
            <span>
              <span className="font-semibold">This is new to me</span>
              <span className="block text-[0.9375rem] text-muted">We&rsquo;ll remind you to patch test it first.</span>
            </span>
          </label>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Button type="submit">{isNew ? "Add product" : "Save changes"}</Button>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
    </Panel>
  );
}
