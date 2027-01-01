"use client";

import { ButtonLink, Button } from "@/components/ui";
import { useApp } from "@/components/AppProvider";
import type { CustomStep } from "@/lib/details";
import { localDate } from "@/lib/followups";
import { lastsLonger, shelfNotices, type ShelfItem } from "@/lib/shelf";

/** Patch test and replacement reminders, each with the buttons that settle it. */
export function ShelfNotices({ only }: { only?: string }) {
  const { details, saveDetails } = useApp();
  const today = localDate();
  const notices = shelfNotices(details.shelf, today).filter((n) => !only || n.item.id === only);
  const save = (item: ShelfItem) => saveDetails({ ...details, shelf: details.shelf.map((s) => (s.id === item.id ? item : s)) });
  const drop = (id: string) => {
    // The step stays, so a moisturiser that reacted doesn't leave them with no moisturiser step.
    const without = (steps: CustomStep[]) => steps.map((s) => (s.shelfId === id ? { ...s, shelfId: undefined } : s));
    const plan = details.plan && { ...details.plan, am: without(details.plan.am), pm: without(details.plan.pm) };
    saveDetails({ ...details, shelf: details.shelf.filter((s) => s.id !== id), plan });
  };
  if (!notices.length) return null;

  return (
    <ul role="list" className={only ? "" : "divide-y divide-line"}>
      {notices.map(({ item, kind, title, body }) => (
        <li key={item.id} className={only ? "mt-4 rounded-md bg-tint p-4" : "py-4 first:pt-0 last:pb-0"}>
          <h3 className="font-bold">{title}</h3>
          <p className="mt-0.5 max-w-[60ch] leading-relaxed">{body}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            {kind === "patch-start" ? (
              <>
                <Button onClick={() => save({ ...item, patch: today })}>Start patch test</Button>
                <Button variant="quiet" onClick={() => save({ ...item, patch: "passed" })}>
                  Already tested
                </Button>
              </>
            ) : kind === "patch-running" ? (
              <Button variant="secondary" onClick={() => drop(item.id)}>
                It reacted, remove it
              </Button>
            ) : kind === "patch-check" ? (
              <>
                <Button onClick={() => save({ ...item, patch: "passed", opened: item.opened ?? today })}>No reaction, start using it</Button>
                <Button variant="secondary" onClick={() => drop(item.id)}>
                  It reacted, remove it
                </Button>
              </>
            ) : (
              <>
                <Button onClick={() => save({ ...item, opened: today })}>I opened a new one</Button>
                <Button variant="secondary" onClick={() => save(lastsLonger(item, today))}>
                  Still going
                </Button>
                <ButtonLink href="/store" variant="quiet">
                  Browse the store
                </ButtonLink>
              </>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
