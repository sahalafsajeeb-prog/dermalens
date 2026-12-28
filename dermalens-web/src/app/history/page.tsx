"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useAccount } from "@/components/AccountProvider";
import { useApp } from "@/components/AppProvider";
import { Button, ButtonLink, ConfirmDialog, Page, PageTitle, Panel, SectionTitle } from "@/components/ui";
import { INDICATOR_TEXT, type HistoryEntry, type IndicatorKind } from "@/lib/types";

const fmtDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const fmtTime = new Intl.DateTimeFormat(undefined, { timeStyle: "short" });
const KINDS = Object.keys(INDICATOR_TEXT) as IndicatorKind[];

/** Summaries are stored as text ("Colour variation: Some (4.2 ΔE)"); split one back into its parts. */
function reading(entry: HistoryEntry, kind: IndicatorKind): { band: string; detail: string } {
  const prefix = `${INDICATOR_TEXT[kind].title}: `;
  const line = entry.indicators.find((l) => l.startsWith(prefix))?.slice(prefix.length);
  if (!line) return { band: "Not reported", detail: "" };
  const m = /^([^(]+?)\s*\((.*)\)$/.exec(line);
  const band = m ? m[1] : line;
  return { band: band.charAt(0).toUpperCase() + band.slice(1), detail: m ? m[2] : "" };
}

/** FR-08: table of opt-in text summaries, with delete one / delete all. */
export default function HistoryPage() {
  const { history, deleteHistoryEntry, deleteAllHistory } = useApp();
  const place = useAccount().status === "signedIn" ? "your account and this device" : "this browser";
  const [pending, setPending] = useState<HistoryEntry | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);

  return (
    <Page>
      <PageTitle
        lead={`Text summaries you chose to save, kept in ${place}. Scan photos are never saved.`}
        action={
          history.length ? (
            <Button variant="danger" onClick={() => setConfirmAll(true)}>
              <Trash2 size={18} strokeWidth={2} aria-hidden />
              Delete all
            </Button>
          ) : null
        }
      >
        History
      </PageTitle>

      {history.length === 0 ? (
        <Panel className="max-w-[44rem] sm:p-9">
          <SectionTitle>No saved summaries</SectionTitle>
          <p className="mt-2 max-w-[56ch] leading-relaxed text-muted">
            After a scan you can choose to save a short text summary here. Nothing is saved unless you ask.
          </p>
          <ButtonLink href="/scan" className="mt-6">
            Go to scan
          </ButtonLink>
        </Panel>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_18rem]">
          <Panel className="py-2 md:px-3">
            <table className="block w-full text-left md:table">
              <thead className="sr-only md:not-sr-only md:table-header-group">
                <tr className="text-[0.875rem] text-muted">
                  <th scope="col" className="px-3 py-4 font-semibold">Date</th>
                  {KINDS.map((k) => (
                    <th key={k} scope="col" className="px-3 py-4 font-semibold">
                      {INDICATOR_TEXT[k].title}
                    </th>
                  ))}
                  <th scope="col">
                    <span className="sr-only">Delete</span>
                  </th>
                </tr>
              </thead>
              <tbody className="block md:table-row-group">
                {history.map((e) => (
                  <tr key={e.id} className="relative block border-line py-4 not-first:border-t md:table-row md:border-t">
                    <th scope="row" className="block pr-12 pb-2 font-normal md:table-cell md:px-3 md:py-4 md:align-top">
                      <time dateTime={new Date(e.timestamp).toISOString()}>
                        <span className="tabular block font-bold whitespace-nowrap">{fmtDate.format(e.timestamp)}</span>
                        <span className="tabular block text-[0.875rem] text-muted">{fmtTime.format(e.timestamp)}</span>
                      </time>
                      <span className="block text-[0.8125rem] text-muted">{e.algorithmVersion}</span>
                    </th>
                    {KINDS.map((k) => {
                      const r = reading(e, k);
                      return (
                        <td key={k} className="flex justify-between gap-6 py-1.5 md:table-cell md:px-3 md:py-4 md:align-top">
                          <span aria-hidden className="text-[0.9375rem] text-muted md:hidden">
                            {INDICATOR_TEXT[k].title}
                          </span>
                          <span className="max-w-[24ch] text-right md:text-left">
                            <span className="block font-bold">{r.band}</span>
                            <span className="tabular block text-[0.875rem] leading-snug text-muted">{r.detail}</span>
                          </span>
                        </td>
                      );
                    })}
                    <td className="absolute top-2 -right-3 md:static md:table-cell md:w-14 md:py-2 md:align-top">
                      <button
                        type="button"
                        onClick={() => setPending(e)}
                        aria-label={`Delete summary from ${fmtDate.format(e.timestamp)}, ${fmtTime.format(e.timestamp)}`}
                        className="grid size-12 place-items-center rounded-full text-muted hover:bg-sunk hover:text-danger"
                      >
                        <Trash2 size={19} strokeWidth={2} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
          <aside aria-labelledby="compare" className="rounded-[1.5rem] bg-tint p-6">
            <SectionTitle id="compare">Comparing dates</SectionTitle>
            <p className="mt-2 leading-relaxed">
              These values are uncalibrated. Light, camera and make-up all change them, so a different result on another
              day doesn&rsquo;t mean your skin changed.
            </p>
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={pending != null}
        onClose={() => setPending(null)}
        title="Delete this summary?"
        body={`It will be removed from ${place}. This can't be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={() => pending && deleteHistoryEntry(pending.id)}
      />
      <ConfirmDialog
        open={confirmAll}
        onClose={() => setConfirmAll(false)}
        title="Delete all summaries?"
        body={`Every saved summary will be removed from ${place}. This can't be undone.`}
        confirmLabel="Delete all"
        destructive
        onConfirm={deleteAllHistory}
      />
    </Page>
  );
}
