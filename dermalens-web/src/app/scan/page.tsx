"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Camera, Check, ImageUp, PencilLine, SwitchCamera } from "lucide-react";
import { canScan, useApp } from "@/components/AppProvider";
import { FaceGuide, type GuideTone } from "@/components/FaceGuide";
import { Button, ButtonLink, Note, PageTitle } from "@/components/ui";
import { guidanceText, guide, type Guidance } from "@/lib/analysis/guide";
import { canvasFromFile, canvasFromVideo, checkCapture, preloadFaceModel, trackFace } from "@/lib/analysis/pipeline";
import { ISSUE_TEXT } from "@/lib/types";

type CamState = "off" | "starting" | "on" | "denied" | "unavailable";
interface Live {
  tone: GuideTone;
  message: string;
  progress: number;
  done: boolean;
}

const LOADING: Live = { tone: "searching", message: "Getting face detection ready…", progress: 0, done: false };
/** How long every check must keep passing before the photo is taken. */
const HOLD_MS = 1300;
const LOOP_GAP_MS = 60;
/** A new instruction must persist this long before it replaces the old one, so the text doesn't flicker. */
const SETTLE_MS = 220;

const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

export default function ScanPage() {
  const { settings, startAnalysis } = useApp();
  const router = useRouter();
  const allowed = canScan(settings);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const request = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const [cam, setCam] = useState<CamState>("off");
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [cameraCount, setCameraCount] = useState(0);
  const [live, setLive] = useState<Live>(LOADING);

  const stop = useCallback(() => {
    request.current++; // a camera still opening is closed as soon as it arrives
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const start = useCallback(
    async (mode: "user" | "environment") => {
      stop();
      const id = request.current;
      if (!navigator.mediaDevices?.getUserMedia) {
        setCam("unavailable");
        return;
      }
      setCam("starting");
      setLive(LOADING);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 960 } },
          audio: false,
        });
        if (id !== request.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        if (id !== request.current) return;
        setCam("on");
        const devices = await navigator.mediaDevices.enumerateDevices();
        setCameraCount(devices.filter((d) => d.kind === "videoinput").length);
      } catch (e) {
        if (id !== request.current) return;
        const name = e instanceof DOMException ? e.name : "";
        setCam(name === "NotAllowedError" || name === "SecurityError" ? "denied" : "unavailable");
      }
    },
    [stop],
  );

  const submit = useCallback(
    (canvas: HTMLCanvasElement) => {
      stop();
      startAnalysis(async () => canvas);
      router.push("/scan/result");
    },
    [stop, startAnalysis, router],
  );

  // Consent was given earlier, so the camera opens with the page; the browser still asks permission.
  // It is released whenever this screen is left.
  useEffect(() => {
    if (!allowed) return;
    preloadFaceModel();
    const id = window.setTimeout(() => void start("user"), 0);
    return () => {
      window.clearTimeout(id);
      stop();
      setCam("off");
      setFacing("user");
    };
  }, [allowed, start, stop]);

  // Follow the face, say what to change, and take the photo once everything has passed for a moment.
  useEffect(() => {
    if (cam !== "on") return;
    let active = true;
    const mirrored = facing === "user";
    const scratch = document.createElement("canvas");

    const run = async () => {
      let held = 0;
      let last = performance.now();
      let shown: Guidance | null = null;
      let candidate: Guidance | null = null;
      let since = 0;
      while (active) {
        const video = videoRef.current;
        if (!video?.videoWidth || !video.clientWidth) {
          await sleep(100);
          last = performance.now();
          continue;
        }
        const { faces, light } = await trackFace(video, scratch);
        if (!active) return;
        const now = performance.now();
        const dt = Math.min(now - last, 250);
        last = now;

        const g = guide(faces, light, {
          frameW: scratch.width,
          frameH: scratch.height,
          viewW: video.clientWidth,
          viewH: video.clientHeight,
          videoW: video.videoWidth,
          videoH: video.videoHeight,
          mirrored,
          holding: held > 0,
        });
        held = g === "HOLD" ? held + dt : Math.max(0, held - dt * 3);
        if (g !== candidate) {
          candidate = g;
          since = now;
        }
        if (shown === null || now - since >= SETTLE_MS || g === "HOLD") shown = g;
        setLive({
          tone: shown === "HOLD" ? "ready" : shown === "NO_FACE" ? "searching" : "adjust",
          message: guidanceText(shown, mirrored),
          progress: Math.min(1, held / HOLD_MS),
          done: false,
        });

        if (held >= HOLD_MS && g === "HOLD") {
          const frame = canvasFromVideo(video, mirrored);
          const issues = await checkCapture(frame);
          if (!active) return;
          if (issues.length === 0) {
            setLive({ tone: "ready", message: "Photo taken", progress: 1, done: true });
            await sleep(450);
            if (active) submit(frame);
            return;
          }
          // Say why, then let the person try again without leaving the camera.
          setLive({ tone: "adjust", message: ISSUE_TEXT[issues[0]].title, progress: 0, done: false });
          await sleep(1600);
          held = 0;
          shown = null;
          last = performance.now();
        }
        await sleep(LOOP_GAP_MS);
      }
    };
    run().catch(() => {
      if (active) setLive({ tone: "adjust", message: "Automatic photo isn’t available. Use Take photo now.", progress: 0, done: false });
    });
    return () => {
      active = false;
    };
  }, [cam, facing, submit]);
  if (!allowed) {
    return (
      <div className="mx-auto max-w-[76rem] px-4 pt-7 pb-12 sm:px-8 lg:pt-9">
        <PageTitle lead="Photo analysis is switched off, so the camera isn't used. Your routine and the ingredient guide still work.">
          Photos are off
        </PageTitle>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/settings">Open settings</ButtonLink>
          <ButtonLink href="/routine" variant="secondary">
            See my routine
          </ButtonLink>
        </div>
      </div>
    );
  }

  const capture = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    submit(canvasFromVideo(v, facing === "user"));
  };

  const onFile = (file: File | undefined) => {
    if (!file) return; // picker cancelled: nothing happens (TC-01)
    stop();
    startAnalysis(() => canvasFromFile(file));
    router.push("/scan/result");
  };

  return (
    <div className="mx-auto max-w-[76rem] px-4 pt-7 pb-12 sm:px-8 lg:pt-9">
      <Link href="/" className="-ml-2 mb-6 inline-flex min-h-12 items-center gap-2 px-2 text-[0.9375rem] text-muted hover:text-ink">
        <ArrowLeft size={18} strokeWidth={2} aria-hidden />
        Home
      </Link>
      <div className="grid gap-10 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] md:gap-10">
        <div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-[1.5rem] bg-[#2a3620] sm:aspect-[4/3]">
            <video
              ref={videoRef}
              playsInline
              muted
              aria-label="Camera preview"
              className={`absolute inset-0 size-full object-cover ${facing === "user" ? "-scale-x-100" : ""} ${
                cam === "on" ? "opacity-100" : "opacity-0"
              } transition-opacity duration-200`}
            />
            {cam === "on" ? (
              <FaceGuide {...live} />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 p-8 text-center text-white">
                {cam === "denied" ? (
                  <p className="max-w-[30ch] text-[1rem] leading-relaxed">
                    Camera access is blocked for this site. You can allow it in your browser&rsquo;s site settings, or
                    upload a photo instead.
                  </p>
                ) : cam === "unavailable" ? (
                  <p className="max-w-[32ch] text-[1rem] leading-relaxed">
                    {typeof window !== "undefined" && !window.isSecureContext
                      ? "The live camera needs a secure (https) connection. Tap \u201cUpload a photo instead\u201d: on a phone it lets you take a selfie with your camera."
                      : "No camera could be opened in this browser. You can upload a photo instead."}
                  </p>
                ) : (
                  <>
                    <p className="max-w-[32ch] text-[1rem] leading-relaxed text-white">
                      The camera runs only while this page is open. Frames stay in this browser and nothing is recorded.
                    </p>
                    <Button
                      onClick={() => start(facing)}
                      disabled={cam === "starting"}
                      variant="inverse"
                    >
                      <Camera size={18} strokeWidth={2} aria-hidden />
                      {cam === "starting" ? "Opening camera…" : "Start camera"}
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <div>
          <PageTitle lead="Fit your face inside the circle and follow the prompts. When it fills with green, the photo is taken for you.">
            Scan your face
          </PageTitle>
          <div className="flex flex-col gap-3">
            <Button className="min-h-14 text-[1rem]" onClick={capture} disabled={cam !== "on"}>
              <Camera size={19} strokeWidth={2} aria-hidden />
              Take photo now
            </Button>
            <Button variant="secondary" className="min-h-14" onClick={() => fileRef.current?.click()}>
              <ImageUp size={19} strokeWidth={2} aria-hidden />
              Upload a photo instead
            </Button>
            <ButtonLink href="/profile#face" variant="secondary" className="min-h-14">
              <PencilLine size={19} strokeWidth={2} aria-hidden />
              Enter face details by hand
            </ButtonLink>
            {cam === "on" && cameraCount > 1 ? (
              <Button
                variant="quiet"
                onClick={() => {
                  const next = facing === "user" ? "environment" : "user";
                  setFacing(next);
                  void start(next);
                }}
              >
                <SwitchCamera size={18} strokeWidth={2} aria-hidden />
                Switch camera
              </Button>
            ) : null}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                onFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>

          <div className="mt-7 rounded-[1.5rem] bg-surface p-6">
          <h2 className="text-[1.25rem] font-bold">For a usable photo</h2>
          <ul className="mt-3 space-y-2.5">
            {[
              "Soft, even daylight from the front",
              "Glasses off, hair pulled back",
              "Neutral expression, phone or laptop at eye level",
              "No filters or beauty mode. Make-up changes results.",
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <Check size={19} strokeWidth={2.5} aria-hidden className="mt-0.5 shrink-0 text-primary" />
                {t}
              </li>
            ))}
          </ul>
          </div>
          <Note className="mt-4">
            The photo is analysed in this browser and discarded when you leave the result. It is never uploaded or saved.
          </Note>
        </div>
      </div>
    </div>
  );
}
