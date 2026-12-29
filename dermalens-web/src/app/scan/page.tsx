"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { canScan, useApp } from "@/components/AppProvider";
import { FaceCamera } from "@/components/FaceCamera";
import { ButtonLink, PageTitle } from "@/components/ui";
import { canvasFromFile } from "@/lib/analysis/pipeline";

export default function ScanPage() {
  const { settings, startAnalysis } = useApp();
  const router = useRouter();
  const onCapture = useCallback(
    (photo: HTMLCanvasElement) => {
      startAnalysis(async () => photo);
      router.push("/scan/result");
    },
    [startAnalysis, router],
  );
  const onFile = useCallback(
    (file: File) => {
      startAnalysis(() => canvasFromFile(file));
      router.push("/scan/result");
    },
    [startAnalysis, router],
  );

  if (!canScan(settings)) {
    return (
      <div className="mx-auto max-w-[120rem] px-4 pt-7 pb-12 sm:px-8 lg:pt-9">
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


  return (
    <div className="mx-auto max-w-[44rem] px-4 pt-7 pb-12 sm:px-8 lg:pt-9">
      <h1 className="mb-5 text-center text-[clamp(1.875rem,3.2vw,2.5rem)] leading-[1.1] font-extrabold tracking-[-0.025em]">
        Scan your face
      </h1>
      <FaceCamera onCapture={onCapture} onFile={onFile} />
      <p className="mt-5 text-center text-[0.9375rem] text-muted">
        Your photo stays in this browser.{" "}
        <Link href="/profile#face" className="underline hover:text-ink">
          Enter details by hand
        </Link>
      </p>
    </div>
  );
}
