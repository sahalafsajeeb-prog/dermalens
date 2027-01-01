import { COLOUR, MAIN, SHORT, concerns, estimateSkinType, overall, scoreWord, scoresOf, severity, whereSeen, zoneSummaries } from "./analysis/report";
import type { AnalysisResult } from "./types";

// Draws the report as a picture to keep or share. Made in the browser, and never includes the photo.

const W = 1080;
const INK = "#1f1318";
const MUTED = "#6e5862";

export async function reportImage(result: AnalysisResult, when: string): Promise<Blob | null> {
  await document.fonts.ready;
  const style = getComputedStyle(document.documentElement);
  const family = (name: string) => `${style.getPropertyValue(name) || getComputedStyle(document.body).getPropertyValue(name) || "system-ui"}`.trim();
  const body = getComputedStyle(document.body).fontFamily;
  const display = family("--font-display").includes("var(") ? body : family("--font-display");
  const noticed = concerns(result);
  const zones = zoneSummaries(result);
  const scores = scoresOf(result);
  const total = overall(scores);
  const type = estimateSkinType(result);

  const c = document.createElement("canvas");
  c.width = W;
  c.height = 1120 + Math.max(1, noticed.length) * 74 + zones.length * 54;
  const g = c.getContext("2d");
  if (!g) return null;
  const text = (s: string, x: number, y: number, size: number, colour = INK, weight = 400, align: CanvasTextAlign = "left") => {
    g.font = `${weight} ${size}px ${weight === 700 && size >= 34 ? display : body}`;
    g.fillStyle = colour;
    g.textAlign = align;
    g.fillText(s, x, y);
  };

  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, W, c.height);
  g.fillStyle = "#9d4e60";
  g.fillRect(0, 0, W, 14);
  text("DermaLens", 64, 92, 36, "#9d4e60", 700);
  text("Skin analysis report", 64, 156, 50, INK, 700);
  text(when, 64, 200, 26, MUTED);

  g.fillStyle = "#f6ecef";
  g.fillRect(64, 236, W - 128, 120);
  text("Overall", 96, 284, 24, MUTED);
  text(total === null ? "Not enough measured" : `${total}/100  ${scoreWord(total)}`, 96, 330, 38, INK, 700);
  text("Skin type estimate", 590, 284, 24, MUTED);
  text(type?.label ?? "Not estimated", 590, 330, 38, INK, 700);

  MAIN.forEach((k, i) => {
    const x = 64 + ((i % 3) + 0.5) * ((W - 128) / 3);
    const y = 470 + Math.floor(i / 3) * 236;
    const s = scores[k];
    g.lineWidth = 14;
    g.lineCap = "round";
    g.strokeStyle = "#ebe3e5";
    g.beginPath();
    g.arc(x, y, 66, 0, 2 * Math.PI);
    g.stroke();
    if (s !== undefined && s > 0) {
      g.strokeStyle = COLOUR[k];
      g.beginPath();
      g.arc(x, y, 66, -Math.PI / 2, -Math.PI / 2 + (s / 100) * 2 * Math.PI);
      g.stroke();
    }
    text(s === undefined ? "–" : String(s), x, y + 16, 46, INK, 700, "center");
    text(SHORT[k], x, y + 110, 26, INK, 700, "center");
    text(s === undefined ? "Not measured" : scoreWord(s), x, y + 142, 24, MUTED, 400, "center");
  });

  let y = 930;
  text("Key concerns", 64, y, 34, INK, 700);
  y += 54;
  if (!noticed.length) {
    text("Nothing stood out in this photo.", 64, y, 26);
    y += 74;
  }
  for (const i of noticed) {
    const where = whereSeen(result, i);
    g.fillStyle = COLOUR[i.kind];
    g.beginPath();
    g.arc(74, y - 9, 10, 0, 2 * Math.PI);
    g.fill();
    text(SHORT[i.kind], 102, y, 27, INK, 700);
    if (where) text(where, 102, y + 32, 22, MUTED);
    text(severity(i), W - 64, y, 26, INK, 700, "right");
    y += 74;
  }
  y += 24;
  text("By area", 64, y, 34, INK, 700);
  y += 50;
  for (const z of zones) {
    text(z.label, 64, y, 27);
    text(z.score === null ? "Not measured" : `${z.score}/100  ${scoreWord(z.score)}`, W - 64, y, 26, INK, 700, "right");
    y += 54;
  }
  text("Experimental estimates from one photo. Not a medical diagnosis.", 64, c.height - 40, 23, MUTED);

  return new Promise((done) => c.toBlob(done, "image/png"));
}

export function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
