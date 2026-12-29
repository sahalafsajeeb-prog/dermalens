"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, ImageUp, SwitchCamera } from "lucide-react";
import { canScan, useApp } from "@/components/AppProvider";
import { FaceGuide } from "@/components/FaceGuide";
import { Button, ButtonLink, PageTitle } from "@/components/ui";
import { GUIDANCE_TEXT, guide, type Guidance } from "@/lib/analysis/guide";
import { canvasFromFile, canvasFromVideo, checkCapture, preloadFaceModel, trackFace } from "@/lib/analysis/pipeline";

type CamState = "off" | "starting" | "on" | "denied" | "unavailable";
interface Live {
  ready: boolean;
  message: string;
  progress: number;
  done: boolean;
}

const LOADING: Live = { ready: false, message: "Getting ready…", progress: 0, done: false };
/** How long every check must keep passing before the photo is taken. */
const HOLD_MS = 500;
const LOOP_GAP_MS = 60;
/** Stay quiet unless the same problem lasts this long; most people never see a prompt. */
const HINT_AFTER_MS = 1500;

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

  // Follow the face and take the photo as soon as it is usable. Hints appear only if someone is stuck.
  useEffect(() => {
    if (cam !== "on") return;
    let active = true;
    const mirrored = facing === "user";
    const scratch = document.createElement("canvas");

    const run = async () => {
      let held = 0;
      let last = performance.now();
      let current: Guidance | null = null;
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
          holding: held > 0,
        });
        held = g === "HOLD" ? held + dt : Math.max(0, held - dt);
        if (g !== current) {
          current = g;
          since = now;
        }
        setLive({
          ready: g === "HOLD",
          message: g !== "HOLD" && now - since >= HINT_AFTER_MS ? GUIDANCE_TEXT[g] : "",
          progress: Math.min(1, held / HOLD_MS),
          done: false,
        });

        if (held >= HOLD_MS && g === "HOLD") {
          const frame = canvasFromVideo(video, mirrored);
          const issues = await checkCapture(frame);
          if (!active) return;
          if (issues.length === 0) {
            setLive({ ready: true, message: "", progress: 1, done: true });
            await sleep(250);
            if (active) submit(frame);
            return;
          }
          // Usually movement blur: try again without leaving the camera.
          setLive({ ready: false, message: issues[0] === "BLURRY" ? "Hold still" : "One more try", progress: 0, done: false });
          await sleep(700);
          held = 0;
          current = null;
          last = performance.now();
        }
        await sleep(LOOP_GAP_MS);
      }
    };
    run().catch(() => {
      if (active) setLive({ ready: false, message: "Tap Take photo", progress: 0, done: false });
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
    <div className="mx-auto max-w-[44rem] px-4 pt-7 pb-12 sm:px-8 lg:pt-9">
      <h1 className="mb-5 text-center text-[clamp(1.875rem,3.2vw,2.5rem)] leading-[1.1] font-extrabold tracking-[-0.025em]">
        Scan your face
      </h1>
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
                  ? "The live camera needs a secure (https) connection. Tap \u201cUpload\u201d: on a phone it lets you take a selfie with your camera."
                  : "No camera could be opened in this browser. You can upload a photo instead."}
              </p>
            ) : (
              <>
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
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Button className="min-h-14 px-8" onClick={capture} disabled={cam !== "on"}>
          <Camera size={19} strokeWidth={2} aria-hidden />
          Take photo
        </Button>
        <Button variant="secondary" className="min-h-14" onClick={() => fileRef.current?.click()}>
          <ImageUp size={19} strokeWidth={2} aria-hidden />
          Upload
        </Button>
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
      <p className="mt-5 text-center text-[0.9375rem] text-muted">
        Your photo stays in this browser.{" "}
        <Link href="/profile#face" className="underline hover:text-ink">
          Enter details by hand
        </Link>
      </p>
    </div>
  );
}
