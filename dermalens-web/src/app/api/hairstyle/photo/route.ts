import { STYLES_BY_ID } from "@/lib/hair";
import { editPhoto, refuse } from "@/lib/server/gemini";
import { REALISTIC } from "@/lib/realistic";

// A realistic picture of one hairstyle on the visitor's own photo. The only route that sends a photo on:
// the page asks for permission first, and nothing is stored or logged here.

const MAX_BASE64 = 1_500_000;

export async function POST(request: Request) {
  if (!REALISTIC) {
    return Response.json({ error: "Realistic pictures are switched off." }, { status: 503 });
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BASE64 + 1_000) {
    return Response.json({ error: "That photo is too large." }, { status: 413 });
  }
  const refused = refuse(request, true);
  if (refused) return refused;
  let body: { style?: unknown; photo?: unknown } | null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const { style, photo } = body ?? {};
  // "/9j/" is how every JPEG starts in base64.
  if (typeof style !== "string" || !Object.hasOwn(STYLES_BY_ID, style) || typeof photo !== "string" || !/^\/9j\/[A-Za-z0-9+/]+=*$/.test(photo) || photo.length > MAX_BASE64) {
    return Response.json({ error: "Choose a style and scan your face first." }, { status: 400 });
  }
  const s = STYLES_BY_ID[style];
  return editPhoto(
    `Edit this photo so the same person has this hairstyle: ${s.name}, ${s.length.toLowerCase()} length. ${s.ask}
Change only the hair. Keep the face, expression, skin (including marks and texture), body, clothes, background, lighting and framing exactly as they are. Keep the person's own hair colour. Do not beautify, slim, smooth or change the age of the person. Realistic photograph, no text.`,
    photo,
  );
}
