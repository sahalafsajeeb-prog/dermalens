"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Check, Heart, Sparkle } from "lucide-react";
import { canScan, useApp } from "@/components/AppProvider";
import { FaceCamera } from "@/components/FaceCamera";
import { HairDrawing, HairOnPhoto } from "@/components/HairDrawing";
import { Button, ButtonLink, Note, Page, PageTitle, Panel, SectionTitle } from "@/components/ui";
import { canvasFromFile, measureFace } from "@/lib/analysis/pipeline";
import {
  HAIR_LENGTH_LABEL,
  HAIR_TYPE_LABEL,
  SHAPES,
  SHAPE_TEXT,
  estimateShape,
  suggestStyles,
  type FaceFit,
  type FaceShape,
  type HairChoices,
  type HairLength,
  type HairType,
} from "@/lib/hair";
import { ISSUE_TEXT, type QualityIssue } from "@/lib/types";

interface Shot {
  url: string;
  width: number;
  height: number;
  fit: FaceFit;
  near: FaceShape | null;
}

/** Hairstyle ideas from the outline of the face. The photo lives only on this page and is dropped on leaving. */
export default function HairstylePage() {
  const { settings, details, saveDetails } = useApp();
  const hair = details.hair;
  const allowed = canScan(settings);
  const [shot, setShot] = useState<Shot | null>(null);
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState<QualityIssue | null>(null);
  const visit = useRef(0);

  const save = useCallback(
    (patch: Partial<HairChoices>) => {
      const base = details.hair ?? { shape: "OVAL", type: null, length: null, saved: [] };
      saveDetails({ ...details, hair: { ...base, ...patch } });
    },
    [details, saveDetails],
  );
  // The camera needs callbacks that never change while it is open.
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  useEffect(
    () => () => {
      visit.current++;
      setShot(null);
      setScanning(false);
      setBusy(false);
      setIssue(null);
    },
    [],
  );

  const read = useCallback(async (load: () => Promise<HTMLCanvasElement | null>) => {
    const id = ++visit.current;
    setBusy(true);
    setIssue(null);
    let problem: QualityIssue | null = "UNSUPPORTED_IMAGE";
    try {
      const photo = await load();
      const found = photo ? await measureFace(photo) : null;
      if (id !== visit.current) return;
      if (photo && found && "fit" in found) {
        const { shape, near } = estimateShape(found.fit.ratios);
        setShot({ url: photo.toDataURL("image/jpeg", 0.9), width: photo.width, height: photo.height, fit: found.fit, near });
        setScanning(false);
        saveRef.current({ shape });
        problem = null;
      } else if (found && "issues" in found) problem = found.issues[0];
    } catch {
      problem = "LANDMARKS_UNAVAILABLE";
    }
    if (id !== visit.current) return;
    setBusy(false);
    setIssue(problem);
  }, []);
  const onCapture = useCallback((photo: HTMLCanvasElement) => void read(async () => photo), [read]);
  const onFile = useCallback((file: File) => void read(() => canvasFromFile(file)), [read]);

  if (hair && !scanning) {
    return (
      <Results
        hair={hair}
        shot={shot}
        save={save}
        onScan={allowed ? () => { setShot(null); setIssue(null); setScanning(true); } : null}
      />
    );
  }

  return (
    <Page>
      <PageTitle lead="Scan your face, or pick your face shape.">Find a hairstyle</PageTitle>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {!allowed ? (
          <Panel>
            <p className="leading-relaxed">Photos are off, so the camera isn&rsquo;t used. Picking your face shape works just as well.</p>
            <ButtonLink href="/settings" variant="secondary" className="mt-4">
              Open settings
            </ButtonLink>
          </Panel>
        ) : busy || issue ? (
          <Panel role="status" className="grid min-h-72 place-content-center justify-items-center gap-3 text-center">
            {busy ? (
              <p className="text-[1.1875rem] font-bold">Measuring your face shape…</p>
            ) : issue ? (
              <>
                <p className="text-[1.1875rem] font-bold">{ISSUE_TEXT[issue].title}</p>
                <p className="max-w-[40ch] leading-relaxed">{ISSUE_TEXT[issue].instruction}</p>
                <Button className="mt-2" onClick={() => setIssue(null)}>
                  <Camera size={19} strokeWidth={2} aria-hidden />
                  Try again
                </Button>
              </>
            ) : null}
          </Panel>
        ) : (
          <div>
            <FaceCamera onCapture={onCapture} onFile={onFile} />
            <Note className="mt-4 text-center">Pull your hair back. Your photo stays in this browser.</Note>
          </div>
        )}
        <section aria-labelledby="shape-title">
          <SectionTitle id="shape-title">Pick your face shape</SectionTitle>
          <ul className="mt-4 grid grid-cols-3 gap-3">
            {SHAPES.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => {
                    visit.current++;
                    setBusy(false);
                    setShot(null);
                    setScanning(false);
                    save({ shape: s });
                  }}
                  className="w-full rounded-[1.25rem] bg-hair px-2 pt-4 pb-3 text-center font-bold text-hair-ink transition-colors duration-200 hover:bg-hair-deep"
                >
                  <HairDrawing shape={s} className="mx-auto mb-2 h-24" />
                  {SHAPE_TEXT[s].name}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Page>
  );
}

function Results({ hair, shot, save, onScan }: { hair: HairChoices; shot: Shot | null; save: (p: Partial<HairChoices>) => void; onScan: (() => void) | null }) {
  const matches = suggestStyles(hair.shape, hair.type, hair.length);
  const [picked, setPicked] = useState<string | null>(null);
  const [drawn, setDrawn] = useState(true);
  const current = matches.find((m) => m.style.id === picked) ?? matches[0];
  const { style, reason } = current;
  const saved = hair.saved.includes(style.id);
  const top = useRef<HTMLDivElement>(null);

  return (
    <Page>
      <PageTitle
        action={
          onScan ? (
            <Button variant="secondary" onClick={onScan}>
              <Camera size={19} strokeWidth={2} aria-hidden />
              {shot ? "Scan again" : "Scan my face"}
            </Button>
          ) : null
        }
      >
        Hairstyles for you
      </PageTitle>

      <div ref={top} className="grid scroll-mt-4 items-start gap-6 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-10">
        <figure className="mx-auto w-full max-w-[22rem]">
          {shot ? (
            <div className="rounded-[1.25rem] bg-side p-3 shadow-[0_14px_28px_-14px_rgb(34_43_23_/_0.55)]">
              <div className="rounded-xl bg-white p-3">
                <HairOnPhoto {...shot} styleId={drawn ? style.id : null} alt={drawn ? `Your photo with ${style.name.toLowerCase()} drawn over it` : "Your photo"} />
              </div>
            </div>
          ) : (
            <div className="grid place-items-end justify-center rounded-[1.75rem] bg-hair px-6 pt-8">
              <HairDrawing styleId={style.id} shape={hair.shape} className="h-72" />
            </div>
          )}
          {shot ? (
            <figcaption className="mt-3 flex items-center justify-between gap-3">
              <Note>A drawing, to compare shapes.</Note>
              <Button variant="quiet" aria-pressed={!drawn} onClick={() => setDrawn((d) => !d)}>
                {drawn ? "Hide style" : "Show style"}
              </Button>
            </figcaption>
          ) : null}
        </figure>

        <div className="min-w-0">
          <Panel aria-labelledby="style-title">
            <h2 id="style-title" aria-live="polite" className="text-[1.625rem] leading-tight font-extrabold tracking-[-0.02em]">
              {style.name}
            </h2>
            <p className="mt-2 text-[1.0625rem] leading-relaxed">{reason ?? `Fits your hair, though it isn't a usual pick for a ${SHAPE_TEXT[hair.shape].name.toLowerCase()} face.`}</p>
            <dl className="mt-4 space-y-3 leading-relaxed">
              <div>
                <dt className="font-bold">Ask for</dt>
                <dd>{style.ask}</dd>
              </div>
              <div>
                <dt className="font-bold">Upkeep</dt>
                <dd>{style.care}</dd>
              </div>
            </dl>
            <Advice key={`${style.id}-${hair.shape}-${hair.type}`} style={style.id} shape={hair.shape} type={hair.type}>
              <Button
                variant={saved ? "secondary" : "primary"}
                aria-pressed={saved}
                onClick={() => save({ saved: saved ? hair.saved.filter((s) => s !== style.id) : [...hair.saved, style.id] })}
              >
                <Heart size={19} strokeWidth={2} fill={saved ? "currentColor" : "none"} aria-hidden />
                {saved ? "Saved" : "Save this style"}
              </Button>
            </Advice>
          </Panel>

          <div className="mt-6 space-y-5">
            <Chips
              label="Face shape"
              value={hair.shape}
              options={SHAPES.map((s) => [s, SHAPE_TEXT[s].name])}
              onChange={(shape) => save({ shape })}
              note={
                shot
                  ? `${SHAPE_TEXT[hair.shape].look} ${shot.near && shot.near !== hair.shape ? `It was close to ${SHAPE_TEXT[shot.near].name.toLowerCase()}. ` : ""}An estimate from your photo, so change it if it looks wrong.`
                  : SHAPE_TEXT[hair.shape].look
              }
            />
            <Chips<HairType | null>
              label="Your hair"
              value={hair.type}
              options={[[null, "Any"], ...(Object.entries(HAIR_TYPE_LABEL) as [HairType, string][])]}
              onChange={(type) => save({ type })}
            />
            <Chips<HairLength | null>
              label="Length you want"
              value={hair.length}
              options={[[null, "Any"], ...(Object.entries(HAIR_LENGTH_LABEL) as [HairLength, string][])]}
              onChange={(length) => save({ length })}
            />
          </div>
        </div>
      </div>

      <section aria-labelledby="styles-title" className="mt-10">
        <SectionTitle id="styles-title">
          {matches.length} {matches.length === 1 ? "style" : "styles"}, best match first
        </SectionTitle>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {matches.map((m) => {
            const on = m.style.id === style.id;
            return (
              <li key={m.style.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setPicked(m.style.id);
                    setDrawn(true);
                    top.current?.scrollIntoView({ block: "start" });
                  }}
                  className={`relative flex size-full flex-col items-center rounded-[1.5rem] px-3 pt-5 pb-4 text-center text-hair-ink transition-colors duration-200 ${
                    on ? "bg-hair-deep" : "bg-hair hover:bg-hair-deep"
                  }`}
                >
                  <HairDrawing styleId={m.style.id} shape={hair.shape} className="h-36" />
                  <span className="mt-3 leading-snug font-bold">{m.style.name}</span>
                  {on ? (
                    <span className="absolute top-3 right-3 grid size-8 place-items-center rounded-full bg-[#435a22] text-white">
                      <Check size={18} strokeWidth={3} aria-hidden />
                    </span>
                  ) : hair.saved.includes(m.style.id) ? (
                    <Heart size={20} strokeWidth={2} fill="currentColor" aria-label="Saved" className="absolute top-4 right-4" />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </Page>
  );
}

function Chips<T extends string | null>({ label, value, options, onChange, note }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void; note?: string }) {
  return (
    <div role="radiogroup" aria-label={label}>
      <p className="mb-2 font-bold" aria-hidden>
        {label}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, text]) => (
          <button
            key={text}
            type="button"
            role="radio"
            aria-checked={v === value}
            onClick={() => onChange(v)}
            className={`min-h-12 rounded-full px-5 font-semibold transition-colors duration-200 ${v === value ? "bg-primary text-on-primary" : "bg-surface hover:bg-tint"}`}
          >
            {text}
          </button>
        ))}
      </div>
      {note ? <Note className="mt-2 max-w-[60ch]">{note}</Note> : null}
    </div>
  );
}

/** Optional online advice. Sends three choices from our own lists, never the photo or its measurements. */
function Advice({ style, shape, type, children }: { style: string; shape: FaceShape; type: HairType | null; children: React.ReactNode }) {
  const [state, setState] = useState<{ busy?: boolean; answer?: string; error?: string }>({});
  const get = async () => {
    setState({ busy: true });
    try {
      const res = await fetch("/api/hairstyle", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ style, shape, type }),
      });
      const data = (await res.json()) as { answer?: string; error?: string };
      setState(data.answer ? { answer: data.answer } : { error: data.error ?? "No advice came back. Try again." });
    } catch {
      setState({ error: "Couldn't reach the server. Check your connection and try again." });
    }
  };
  return (
    <>
      <div className="mt-6 flex flex-wrap gap-3">
        {children}
        {state.answer ? null : (
          <Button variant="secondary" disabled={state.busy} onClick={() => void get()}>
            <Sparkle size={19} strokeWidth={2} aria-hidden />
            {state.busy ? "Asking AI…" : "Get AI styling tips"}
          </Button>
        )}
      </div>
      <div aria-live="polite">
        {state.answer ? (
          <div className="fade-in mt-5 rounded-2xl bg-sunk p-5">
            <p className="leading-relaxed whitespace-pre-line">{state.answer}</p>
            <Note className="mt-3">Written by Google Gemini. It can be wrong.</Note>
          </div>
        ) : state.error ? (
          <p className="mt-4 font-semibold text-danger">{state.error}</p>
        ) : (
          <Note className="mt-3">AI tips send your face shape and hair type to Google Gemini, never your photo.</Note>
        )}
      </div>
    </>
  );
}
