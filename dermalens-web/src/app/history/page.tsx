"use client";

import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { useAccount } from "@/components/AccountProvider";
import { useApp } from "@/components/AppProvider";
import { Progress } from "@/components/Progress";
import { Button, ButtonLink, ConfirmDialog, Page, PageTitle, Panel, SectionTitle } from "@/components/ui";
import { snapshots } from "@/lib/analysis/report";
import { BAND_LABEL, INDICATOR_TEXT, bandLabel, type Band, type HistoryEntry, type IndicatorKind } from "@/lib/types";

const fmtDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const fmtTime = new Intl.DateTimeFormat(undefined, { timeStyle: "short" });
const KINDS = Object.keys(INDICATOR_TEXT) as IndicatorKind[];

/** Summaries are stored as text ("Texture: Some (1.4 L*)"); split one line back into its parts. */
function reading(line: string): { title: string; band: string; detail: string } {
  const [, title, band, detail] = /^(.+?): (Less|Some|More) \((.*)\)$/.exec(line) ?? [];
  if (!title) return { title: line.split(": ")[0], band: "Not measured", detail: "" };
  const kind = KINDS.find((k) => INDICATOR_TEXT[k].title === title);
  return { title, band: kind ? bandLabel(kind, band as Band) : BAND_LABEL[band as Band], detail };
}

/** FR-08: list of opt-in text summaries, with delete one / delete all. */
export default function HistoryPage() {
  const { history, deleteHistoryEntry, deleteAllHistory } = useApp();
  const place = useAccount().status === "signedIn" ? "your account and this device" : "this browser";
  const [pending, setPending] = useState<HistoryEntry | null>(null);
  const comparable = useMemo(() => snapshots(history), [history]);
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
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="min-w-0 space-y-5">
            {comparable.length > 1 ? (
              <div className="rounded-lg border border-line bg-surface p-6">
                <Progress current={comparable[0]} currentLabel="Newest" earlier={comparable.slice(1)} />
              </div>
            ) : null}
            <ul className="space-y-5">
              {history.map((e) => (
                <li key={e.id} className="relative rounded-lg border border-line bg-surface p-6">
                  <h2 className="pr-14">
                    <time dateTime={new Date(e.timestamp).toISOString()} className="tabular">
                      <span className="font-bold">{fmtDate.format(e.timestamp)}</span>{" "}
                      <span className="text-[0.9375rem] text-muted">{fmtTime.format(e.timestamp)}</span>
                    </time>
                  </h2>
                  <dl className="mt-3 grid gap-x-10 sm:grid-cols-2">
                    {e.indicators.map((line) => {
                      const r = reading(line);
                      return (
                        <div key={line} className="flex justify-between gap-6 border-t border-line py-2.5">
                          <dt>{r.title}</dt>
                          <dd className="text-right">
                            <span className="block font-bold">{r.band}</span>
                            <span className="tabular block text-[0.875rem] leading-snug text-muted">{r.detail}</span>
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                  <p className="mt-2 text-[0.8125rem] text-muted">{e.algorithmVersion}</p>
                  <button
                    type="button"
                    onClick={() => setPending(e)}
                    aria-label={`Delete summary from ${fmtDate.format(e.timestamp)}, ${fmtTime.format(e.timestamp)}`}
                    className="absolute top-3 right-3 grid size-12 place-items-center rounded-full text-muted hover:bg-sunk hover:text-danger"
                  >
                    <Trash2 size={19} strokeWidth={2} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <aside aria-labelledby="compare" className="rounded-lg bg-tint p-6">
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
