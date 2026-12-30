"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Download, PencilLine, Trash2, Upload } from "lucide-react";
import { useAccount } from "@/components/AccountProvider";
import { useApp } from "@/components/AppProvider";
import { Logo } from "@/components/Logo";
import { Button, ButtonLink, ConfirmDialog, Page, PageTitle, Panel, SectionTitle, Switch } from "@/components/ui";
import { ALGORITHM_VERSION } from "@/lib/analysis/engine";
import { parseBackup, serialiseBackup } from "@/lib/backup";
import { RULE_VERSION } from "@/lib/routine";
import type { TextSize, Theme } from "@/lib/types";
import { UPLOADS } from "@/lib/realistic";

// Swatches show each theme's own colours, so they can't use the live tokens.
const THEMES: { id: Theme; label: string; canvas: string; side: string; banner: string }[] = [
  { id: "light", label: "Light", canvas: "#f1f4ea", side: "#2a3620", banner: "#ffd65c" },
  { id: "dark", label: "Dark", canvas: "#212819", side: "#0f130a", banner: "#c3da8e" },
  { id: "blush", label: "Blush", canvas: "#fbf1ee", side: "#54271f", banner: "#f9bda9" },
];
const SIZES: { id: TextSize; label: string; sample: string }[] = [
  { id: "normal", label: "Normal", sample: "text-[1rem]" },
  { id: "large", label: "Large", sample: "text-[1.25rem]" },
];

export default function SettingsPage() {
  const { settings, updateSettings, preferences, details, history, restore, deleteAllHistory, deleteAllData } = useApp();
  const place = useAccount().status === "signedIn" ? "your account and this browser" : "this browser";
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [askAdult, setAskAdult] = useState(false);
  const [confirmHistory, setConfirmHistory] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);

  const download = () => {
    const url = URL.createObjectURL(new Blob([serialiseBackup({ preferences, details, history })], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "dermalens-backup.json";
    a.click();
    URL.revokeObjectURL(url);
    setMessage({ text: "Backup downloaded. It contains your answers and saved summaries." });
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    const backup = parseBackup(await file.text().catch(() => ""));
    if (!backup) {
      setMessage({ text: "That file isn’t a DermaLens backup. Choose the dermalens-backup.json you downloaded.", error: true });
      return;
    }
    restore(backup);
    setMessage({
      text: `Restored ${backup.preferences ? "your answers and " : ""}${backup.history.length} ${backup.history.length === 1 ? "summary" : "summaries"}.`,
    });
  };

  return (
    <Page>
      <PageTitle>Settings and privacy</PageTitle>
      <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Panel aria-labelledby="appearance">
          <SectionTitle id="appearance">Appearance</SectionTitle>
          <fieldset className="mt-4">
            <legend className="mb-2 font-semibold">Theme</legend>
            <div className="grid grid-cols-3 gap-3">
              {THEMES.map((t) => (
                <label key={t.id} className="cursor-pointer text-center">
                  <input
                    type="radio"
                    name="theme"
                    className="peer sr-only"
                    checked={settings.theme === t.id}
                    onChange={() => updateSettings({ theme: t.id })}
                  />
                  <span
                    aria-hidden
                    className="flex h-16 overflow-hidden rounded-2xl border-3 border-line peer-checked:border-primary peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-primary"
                    style={{ background: t.canvas }}
                  >
                    <span className="w-1/4" style={{ background: t.side }} />
                    <span className="m-2 h-5 flex-1 rounded-md" style={{ background: t.banner }} />
                  </span>
                  <span className="mt-1.5 block text-[0.9375rem] peer-checked:font-bold">{t.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-6">
            <legend className="mb-2 font-semibold">Text size</legend>
            <div className="grid grid-cols-2 gap-1 rounded-full bg-sunk p-1">
              {SIZES.map((s) => (
                <label key={s.id} className="cursor-pointer">
                  <input
                    type="radio"
                    name="text-size"
                    className="peer sr-only"
                    checked={settings.textSize === s.id}
                    onChange={() => updateSettings({ textSize: s.id })}
                  />
                  <span className="flex min-h-12 items-center justify-center gap-2 rounded-full font-semibold peer-checked:bg-primary peer-checked:text-on-primary peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">
                    <span aria-hidden className={s.sample}>
                      A
                    </span>
                    {s.label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-4">
            <Switch
              label="Reduce motion"
              hint="Turns off transitions. DermaLens also follows your system setting."
              checked={settings.reduceMotion}
              onChange={(v) => updateSettings({ reduceMotion: v })}
            />
          </div>
        </Panel>

        <Panel aria-labelledby="photo-settings">
          <SectionTitle id="photo-settings">Photo analysis</SectionTitle>
          <div className="mt-2">
            <Switch
              label="Allow photo analysis"
              hint="Uses the camera or an uploaded photo, processed in this browser only. Adults only."
              checked={settings.photoAnalysisAllowed}
              onChange={(on) => {
                if (!on) updateSettings({ photoAnalysisAllowed: false });
                else if (settings.adultConfirmed) updateSettings({ photoAnalysisAllowed: true });
                else setAskAdult(true);
              }}
            />
            <Switch
              label="Rules-only mode"
              hint="Skip photo analysis entirely. Your routine then ignores any past scan."
              checked={settings.rulesOnlyMode}
              onChange={(v) => updateSettings({ rulesOnlyMode: v })}
            />
          </div>
        </Panel>

        <Panel aria-labelledby="data-settings" className="md:col-span-2 xl:col-span-1">
          <SectionTitle id="data-settings">Your data</SectionTitle>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-1">
            <Button variant="secondary" onClick={download}>
              <Download size={18} strokeWidth={2} aria-hidden />
              Download a backup
            </Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              <Upload size={18} strokeWidth={2} aria-hidden />
              Restore a backup
            </Button>
            <ButtonLink href="/routine/answers" variant="secondary">
              <PencilLine size={18} strokeWidth={2} aria-hidden />
              Edit skin answers
            </ButtonLink>
            <Button variant="danger" onClick={() => setConfirmHistory(true)}>
              <Trash2 size={18} strokeWidth={2} aria-hidden />
              Delete saved summaries
            </Button>
            <Button variant="danger" onClick={() => setConfirmAll(true)}>
              <Trash2 size={18} strokeWidth={2} aria-hidden />
              Delete all data
            </Button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              void upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <p aria-live="polite" className={`text-[0.9375rem] leading-relaxed ${message ? "mt-4" : ""} ${message?.error ? "text-danger" : "text-muted"}`}>
            {message?.text}
          </p>
        </Panel>
      </div>

      <div className="mt-12 grid gap-10 px-2 md:grid-cols-2">
        <section aria-labelledby="privacy-facts">
          <SectionTitle id="privacy-facts">How your data is handled</SectionTitle>
          <ul className="mt-4 max-w-[62ch] space-y-3 leading-relaxed">
            {[
              `Scan and hairstyle photos are processed in this browser. They are ${UPLOADS}.`,
              "The photo stays in memory and is discarded when you leave the result. It is kept only while you try hairstyles or look at suggested products in the store.",
              "The store is a demo. Your bag and demo orders stay in this browser, and no payment details are asked for.",
              "Text summaries are saved only when you choose. As a guest, your data stays in this browser.",
              "If you sign in, your name, profile photo, face details, face shape and saved hairstyles, answers, saved summaries and check-ins are stored online with Supabase, where only your account can open them.",
              "The face and hair models and their runtime are served from this site. Photo analysis calls no outside service.",
              "On the optional Ask page, your typed question is sent to Google Gemini when you press Ask.",
              "No face recognition, identity, face templates, advertising or analytics.",
            ].map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="about">
          <h2 id="about" className="text-[1.375rem]">
            <span className="sr-only">About </span>
            <Logo />
          </h2>
          <div className="mt-4 max-w-[62ch] space-y-3 leading-relaxed text-muted">
            <p>
              DermaLens web 0.1, a student prototype and companion to the Android app.
              <br />
              <span className="tabular">
                Image rules {ALGORITHM_VERSION} · routine rules {RULE_VERSION}
              </span>
            </p>
            <p>
              Face detection uses MediaPipe Face Landmarker (Apache-2.0), bundled with the site, only to find where a
              face is. It doesn&rsquo;t classify skin. Colour and contrast measurements use fixed, uncalibrated
              thresholds and have not been validated across skin tones or lighting. DermaLens is not a medical device and
              does not diagnose.
            </p>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={askAdult}
        onClose={() => setAskAdult(false)}
        title="Confirm your age"
        body="Photo analysis is for adults only. Please confirm you are 18 or older."
        confirmLabel="I am 18 or older"
        onConfirm={() => updateSettings({ adultConfirmed: true, photoAnalysisAllowed: true })}
      />
      <ConfirmDialog
        open={confirmHistory}
        onClose={() => setConfirmHistory(false)}
        title="Delete all saved summaries?"
        body={`Every saved summary will be removed from ${place}. This can't be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={deleteAllHistory}
      />
      <ConfirmDialog
        open={confirmAll}
        onClose={() => setConfirmAll(false)}
        title="Delete all data?"
        body={`Summaries, answers and face details will be removed from ${place}. Settings are reset and you'll see the consent screen again. To remove an account completely, use Delete account in your profile. This can't be undone.`}
        confirmLabel="Delete everything"
        destructive
        onConfirm={() => {
          deleteAllData();
          router.replace("/welcome");
        }}
      />
    </Page>
  );
}
