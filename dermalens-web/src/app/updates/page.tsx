"use client";

import { useState } from "react";
import { useAccount } from "@/components/AccountProvider";
import { Button, ButtonLink, ConfirmDialog, Field, Note, Page, PageTitle, Panel, Radio, SectionTitle, inputClass } from "@/components/ui";
import { CLINICIAN_NOTE } from "@/lib/routine";
import {
  FEEL_LABEL,
  FOLLOWED_LABEL,
  addDays,
  daysBetween,
  followUpText,
  localDate,
  nextDue,
  type Feel,
  type Followed,
} from "@/lib/followups";

const fmt = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" });
const show = (date: string) => fmt.format(new Date(`${date}T00:00:00Z`));

/** Routine follow-ups: what is due now, what comes next, and past answers. */
export default function UpdatesPage() {
  const { status, profile, checkIns, dueDay, updateProfile, reload } = useAccount();
  const [confirm, setConfirm] = useState(false);
  const [failed, setFailed] = useState(false);

  if (status === "loading") {
    return (
      <Page>
        <PageTitle lead="Loading your account…">Updates</PageTitle>
      </Page>
    );
  }
  if (status !== "signedIn" || !profile) {
    return (
      <Page>
        <PageTitle
          lead={
            status === "error"
              ? "Your account didn't load. Check your connection, then try again."
              : status === "off"
                ? "Follow-ups need an account, and accounts aren't available yet."
                : "Sign in to get a short check-in as you settle into your routine."
          }
        >
          Updates
        </PageTitle>
        {status === "error" ? (
          <Button onClick={reload}>Try again</Button>
        ) : status === "guest" ? (
          <ButtonLink href="/signin">Sign in or sign up</ButtonLink>
        ) : (
          <ButtonLink href="/routine">See my routine</ButtonLink>
        )}
      </Page>
    );
  }

  const today = localDate();
  const start = profile.routineStartedAt;
  const begin = async () => setFailed(!(await updateProfile({ routineStartedAt: today })));

  if (!start) {
    return (
      <Page>
        <PageTitle lead="Start on the day you begin your routine. You'll get a check-in on days 3, 7, 14 and 28, then every four weeks.">
          Updates
        </PageTitle>
        <Button className="min-h-14 px-8" onClick={() => void begin()}>
          I&rsquo;m starting my routine today
        </Button>
        {failed ? (
          <p role="alert" className="mt-4 font-semibold text-danger">
            That couldn&rsquo;t be saved. Try again.
          </p>
        ) : null}
      </Page>
    );
  }

  const elapsed = Math.max(0, daysBetween(start, today));
  const next = nextDue(elapsed);
  const past = checkIns
    .slice()
    .sort((a, b) => b.routineStartedAt.localeCompare(a.routineStartedAt) || b.day - a.day);

  return (
    <Page>
      <PageTitle lead={`Day ${elapsed} of your routine, started ${show(start)}.`}>Updates</PageTitle>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-5">
          {dueDay !== null ? (
            <CheckInForm key={`${start}-${dueDay}`} start={start} day={dueDay} />
          ) : (
            <Panel>
              <SectionTitle>You&rsquo;re up to date</SectionTitle>
              <p className="mt-2 text-muted">There&rsquo;s nothing to answer right now.</p>
            </Panel>
          )}
          {past.length ? (
            <Panel aria-labelledby="past-title">
              <SectionTitle id="past-title">Past check-ins</SectionTitle>
              <ul className="mt-2 divide-y divide-line">
                {past.map((c) => (
                  <li key={`${c.routineStartedAt}-${c.day}`} className="py-4">
                    <p className="font-bold">
                      Day {c.day} <span className="font-normal text-muted">· {show(addDays(c.routineStartedAt, c.day))}</span>
                    </p>
                    <p className="mt-0.5">
                      Followed it: {FOLLOWED_LABEL[c.followed].toLowerCase()}. Skin felt: {FEEL_LABEL[c.feel].toLowerCase()}.
                    </p>
                    {c.note ? <p className="mt-1 break-words text-muted">{c.note}</p> : null}
                    {c.feel === "irritated" ? <Irritated /> : null}
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>
        <aside className="space-y-5">
          <section aria-labelledby="next-title" className="rounded-[1.5rem] bg-tint p-6">
            <SectionTitle id="next-title">Next check-in</SectionTitle>
            <p className="mt-2 leading-relaxed">
              Day {next}, on {show(addDays(start, next))}.
            </p>
            <p className="mt-2 text-[0.9375rem]">
              {profile.emailUpdates ? "You'll get an email too." : "Want an email as well? Turn it on in your profile."}
            </p>
            <ButtonLink href="/profile" variant="quiet" className="mt-2 -ml-6">
              Email settings
            </ButtonLink>
          </section>
          <Button variant="secondary" className="w-full" onClick={() => setConfirm(true)}>
            Restart from today
          </Button>
          {failed ? (
            <p role="alert" className="font-semibold text-danger">
              That couldn&rsquo;t be saved. Try again.
            </p>
          ) : null}
          <Note>{CLINICIAN_NOTE}</Note>
        </aside>
      </div>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Restart your follow-ups?"
        body="Today becomes day 0 and the check-ins begin again. Your past answers are kept."
        confirmLabel="Restart"
        onConfirm={() => void begin()}
      />
    </Page>
  );
}

function Irritated() {
  return (
    <p className="mt-3 rounded-2xl bg-day p-4 leading-relaxed">
      Stop using the product that stings, burns or causes a rash. If it doesn&rsquo;t settle, or it worries you, see a
      pharmacist or doctor.
    </p>
  );
}

function CheckInForm({ start, day }: { start: string; day: number }) {
  const { saveCheckIn } = useAccount();
  const [followed, setFollowed] = useState<Followed | null>(null);
  const [feel, setFeel] = useState<Feel | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const text = followUpText(day);

  return (
    <Panel aria-labelledby="due-title" className="sm:p-8">
      <SectionTitle id="due-title">{text.title}</SectionTitle>
      <p className="mt-2 max-w-[60ch] leading-relaxed">{text.body}</p>
      <form
        className="mt-6 space-y-6"
        onChange={() => setError("")}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!followed || !feel) {
            setError("Choose an answer to both questions.");
            return;
          }
          setBusy(true);
          setError("");
          const saved = await saveCheckIn({ routineStartedAt: start, day, followed, feel, note: note.trim() }).catch(() => false);
          setBusy(false);
          if (!saved) setError("Your answer couldn't be saved. Try again.");
        }}
      >
        <fieldset>
          <legend className="mb-1 font-semibold">How often did you follow it?</legend>
          {(Object.keys(FOLLOWED_LABEL) as Followed[]).map((v) => (
            <Radio key={v} name="followed" label={FOLLOWED_LABEL[v]} checked={followed === v} onChange={() => setFollowed(v)} />
          ))}
        </fieldset>
        <fieldset>
          <legend className="mb-1 font-semibold">How has your skin felt?</legend>
          {(Object.keys(FEEL_LABEL) as Feel[]).map((v) => (
            <Radio key={v} name="feel" label={FEEL_LABEL[v]} checked={feel === v} onChange={() => setFeel(v)} />
          ))}
        </fieldset>
        {feel === "irritated" ? <Irritated /> : null}
        <Field id="note" label="Anything to remember?" hint="Optional">
          <textarea id="note" rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className={`${inputClass} py-3`} />
        </Field>
        {error ? (
          <p role="alert" className="font-semibold text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="min-h-14 px-8" disabled={busy}>
          {busy ? "Saving…" : "Save check-in"}
        </Button>
      </form>
    </Panel>
  );
}
