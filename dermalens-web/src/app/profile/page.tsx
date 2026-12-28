"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImageUp, LogOut, Trash2 } from "lucide-react";
import { useAccount } from "@/components/AccountProvider";
import { useApp } from "@/components/AppProvider";
import { Avatar, avatarFromFile } from "@/components/Avatar";
import { FaceDetailsForm } from "@/components/FaceDetailsForm";
import { Button, ButtonLink, ConfirmDialog, Field, Note, Page, PageTitle, Panel, SectionTitle, Switch, inputClass } from "@/components/ui";

export default function ProfilePage() {
  const { status, reload } = useAccount();
  const { history } = useApp();

  return (
    <Page>
      <PageTitle>Your profile</PageTitle>
      <div className="grid items-start gap-5 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="space-y-5">
          {status === "signedIn" ? (
            <AccountPanel />
          ) : status === "loading" ? (
            <Panel aria-busy="true">
              <p className="text-muted">Loading your account…</p>
            </Panel>
          ) : status === "error" ? (
            <Panel>
              <SectionTitle>Your account didn&rsquo;t load</SectionTitle>
              <p className="mt-2 text-muted">Check your connection, then try again. Nothing on this device has changed.</p>
              <Button className="mt-5" onClick={reload}>
                Try again
              </Button>
            </Panel>
          ) : (
            <section aria-labelledby="guest-title" className="rounded-[1.5rem] bg-banner p-6 text-banner-ink">
              <SectionTitle id="guest-title">{status === "off" ? "You’re using this as a guest" : "Keep this on every device"}</SectionTitle>
              <p className="mt-2 leading-relaxed">
                {status === "off"
                  ? "Your details are saved on this device only."
                  : "Sign in to add a photo, sync your records and get follow-ups on your routine. As a guest, everything stays on this device."}
              </p>
              {status === "guest" ? (
                <ButtonLink href="/signin" className="mt-5">
                  Sign in or sign up
                </ButtonLink>
              ) : null}
            </section>
          )}
          <Panel aria-labelledby="records-title">
            <SectionTitle id="records-title">Records</SectionTitle>
            <p className="mt-2 text-muted">
              {history.length
                ? `${history.length} saved scan ${history.length === 1 ? "summary" : "summaries"}.`
                : "No saved scan summaries yet."}
            </p>
            <ButtonLink href="/history" variant="secondary" className="mt-4 w-full">
              Open history
            </ButtonLink>
          </Panel>
        </div>
        <Panel aria-labelledby="face-title" id="face" className="sm:p-8">
          <div className="mb-6">
            <SectionTitle id="face-title">Face details</SectionTitle>
          </div>
          {/* Remount once the account has loaded, so the form shows the synced values. */}
          <FaceDetailsForm key={status} />
        </Panel>
      </div>
    </Page>
  );
}

function AccountPanel() {
  const { email, profile, avatarUrl, syncError, reload, updateProfile, setAvatar, signOut, deleteAccount } = useAccount();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(profile?.fullName ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [confirm, setConfirm] = useState<"out" | "delete" | null>(null);

  const attempt = async (work: () => Promise<boolean>, ok: string, failed: string) => {
    setBusy(true);
    setMessage(null);
    const worked = await work().catch(() => false);
    setBusy(false);
    setMessage(worked ? { text: ok } : { text: failed, error: true });
  };

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    const photo = await avatarFromFile(file);
    if (!photo) {
      setMessage({ text: "That photo couldn't be opened. Choose a JPEG, PNG or WebP image.", error: true });
      return;
    }
    await attempt(() => setAvatar(photo), "Photo updated.", "The photo couldn't be saved. Try again.");
  };

  return (
    <Panel aria-labelledby="account-title">
      <h2 id="account-title" className="sr-only">
        Account
      </h2>
      <div className="flex flex-col items-center text-center">
        <Avatar url={avatarUrl} name={profile?.fullName ?? ""} className="size-28 text-[2.75rem]" />
        <p className="mt-3 max-w-full text-[0.9375rem] break-words text-muted">{email}</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Button variant="secondary" disabled={busy} onClick={() => fileRef.current?.click()}>
            <ImageUp size={18} strokeWidth={2} aria-hidden />
            {profile?.avatarUpdatedAt ? "Change photo" : "Add photo"}
          </Button>
          {profile?.avatarUpdatedAt ? (
            <Button variant="danger" disabled={busy} onClick={() => void attempt(() => setAvatar(null), "Photo removed.", "The photo couldn't be removed. Try again.")}>
              Remove
            </Button>
          ) : null}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            void onPhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      <form
        className="mt-6"
        onSubmit={(e) => {
          e.preventDefault();
          void attempt(() => updateProfile({ fullName: name.trim() }), "Name saved.", "Your name couldn't be saved. Try again.");
        }}
      >
        <Field id="full-name" label="Name">
          <input id="full-name" autoComplete="name" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
        </Field>
        <Button type="submit" className="mt-3 w-full" disabled={busy || name.trim() === (profile?.fullName ?? "")}>
          Save name
        </Button>
      </form>

      <div className="mt-4">
        <Switch
          label="Email me routine updates"
          hint="A short check-in on days 3, 7, 14 and 28, then every four weeks. Starts when you start follow-ups."
          checked={profile?.emailUpdates ?? false}
          onChange={(v) => void attempt(() => updateProfile({ emailUpdates: v }), v ? "Email updates are on." : "Email updates are off.", "That couldn't be changed. Try again.")}
        />
      </div>

      <p role="status" className={`min-h-6 text-[0.9375rem] font-semibold ${message?.error ? "text-danger" : "text-primary"}`}>
        {message?.text}
      </p>
      {syncError ? (
        <div className="mt-2 rounded-2xl bg-day p-4">
          <p className="font-semibold">Some changes haven&rsquo;t reached your account.</p>
          <Button variant="quiet" onClick={reload}>
            Try again
          </Button>
        </div>
      ) : null}

      <div className="mt-4 grid gap-2.5">
        <Button variant="secondary" onClick={() => setConfirm("out")}>
          <LogOut size={18} strokeWidth={2} aria-hidden />
          Sign out
        </Button>
        <Button variant="danger" onClick={() => setConfirm("delete")}>
          <Trash2 size={18} strokeWidth={2} aria-hidden />
          Delete account
        </Button>
      </div>
      <Note className="mt-4">Your profile photo is private: only you can see it. It isn&rsquo;t analysed.</Note>

      <ConfirmDialog
        open={confirm === "out"}
        onClose={() => setConfirm(null)}
        title="Sign out?"
        body={
          syncError
            ? "Some recent changes haven't reached your account and will be lost. Your details will be cleared from this device."
            : "Your details will be cleared from this device. They stay in your account for next time."
        }
        confirmLabel="Sign out"
        destructive={syncError}
        onConfirm={() => void signOut().then(() => router.push("/"))}
      />
      <ConfirmDialog
        open={confirm === "delete"}
        onClose={() => setConfirm(null)}
        title="Delete your account?"
        body="Your profile, photo, face details, saved summaries and check-ins will be permanently deleted, here and online. This can't be undone."
        confirmLabel="Delete account"
        destructive
        onConfirm={() =>
          void deleteAccount().then((problem) => {
            if (problem) setMessage({ text: problem, error: true });
            else router.push("/");
          })
        }
      />
    </Panel>
  );
}
