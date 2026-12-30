import "server-only";

// The only place that talks to Google Gemini. The API key never reaches the browser. Only text is
// sent, except by editPhoto, which the hairstyle page calls after asking for permission.

// Simple in-memory limit per visitor, so a shared link can't drain the Gemini key.
const PER_MINUTE = 6;
const PER_DAY = 60;
// Each picture costs money, so far fewer are allowed.
const PICTURES_PER_DAY = 10;
const hits = new Map<string, number[]>();

function rateLimited(visitor: string, perDay = PER_DAY): boolean {
  const now = Date.now();
  const recent = (hits.get(visitor) ?? []).filter((t) => now - t < 86_400_000);
  if (recent.length >= perDay || recent.filter((t) => now - t < 60_000).length >= PER_MINUTE) {
    hits.set(visitor, recent);
    return true;
  }
  recent.push(now);
  hits.set(visitor, recent);
  if (hits.size > 5_000) hits.clear();
  return false;
}

/** Refuses requests from other sites, from visitors over the limit, or when no key is set. Null means go ahead. */
export function refuse(request: Request, picture = false): Response | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return Response.json({ error: "AI answers aren't set up: GEMINI_API_KEY is missing on the server." }, { status: 503 });
  }

  // Only this site's own pages may use the proxy (also behind a tunnel or proxy).
  const origin = request.headers.get("origin");
  if (origin) {
    const allowed = [request.headers.get("host"), request.headers.get("x-forwarded-host")].filter(Boolean);
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {}
    if (!allowed.includes(originHost)) return Response.json({ error: "Not allowed." }, { status: 403 });
  }

  const visitor =
    request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (picture ? rateLimited(`picture ${visitor}`, PICTURES_PER_DAY) : rateLimited(visitor)) {
    return Response.json({ error: "That's a lot of requests in a short time. Please wait a little and try again." }, { status: 429 });
  }
  return null;
}

export async function askGemini(system: string, prompt: string): Promise<Response> {
  const key = process.env.GEMINI_API_KEY ?? "";
  // Preferred model first; if it is overloaded or retired, fall back to the next one.
  const models = [...new Set([process.env.GEMINI_MODEL, "gemini-3.5-flash", "gemini-3.5-flash-lite"].filter(Boolean))] as string[];
  const payload = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.4, maxOutputTokens: 2048 },
  });

  let res: Response | null = null;
  let model = models[0];
  for (const m of models) {
    model = m;
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: payload,
        signal: AbortSignal.timeout(30_000),
      });
    } catch {
      res = null;
      continue;
    }
    if (res.ok || ![404, 500, 503].includes(res.status)) break;
  }

  if (!res) {
    return Response.json({ error: "Couldn't reach Gemini. Check your internet connection and try again." }, { status: 502 });
  }
  if (!res.ok) {
    const status = res.status === 429 ? 429 : 502;
    const message =
      res.status === 429
        ? "Gemini's usage limit was reached. Wait a minute and try again."
        : res.status === 400 || res.status === 401 || res.status === 403
          ? "Gemini rejected the request. The API key may be invalid or not enabled for this model."
          : "Gemini is busy right now. Try again shortly.";
    return Response.json({ error: message }, { status });
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
    promptFeedback?: { blockReason?: string };
  };
  const candidate = data.candidates?.[0];
  const answer = (candidate?.content?.parts ?? [])
    .filter((p) => !p.thought && p.text)
    .map((p) => p.text)
    .join("")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^#+\s*/gm, "")
    .replace(/^\s*[*\-•]\s+/gm, "")
    .trim();

  if (!answer) {
    const blocked = data.promptFeedback?.blockReason || candidate?.finishReason === "SAFETY";
    return Response.json(
      { error: blocked ? "Gemini declined to answer that question. Try rephrasing it." : "Gemini returned an empty answer. Try again." },
      { status: 502 },
    );
  }
  return Response.json({ answer, model });
}
/** Asks Gemini to edit one JPEG (base64). Nothing is kept or logged here. */
export async function editPhoto(prompt: string, photo: string): Promise<Response> {
  const model = process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image";
  let res: Response;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY ?? "" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }, { inlineData: { mimeType: "image/jpeg", data: photo } }] }],
        generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "4:5" } },
      }),
      signal: AbortSignal.timeout(55_000),
    });
  } catch {
    return Response.json({ error: "Couldn't reach Gemini. Try again." }, { status: 502 });
  }
  if (!res.ok) {
    const text = await res.text();
    const unpaid = res.status === 429 && /limit: 0\b/.test(text);
    return Response.json(
      {
        error: unpaid
          ? "Realistic pictures need billing turned on for the Gemini key."
          : res.status === 429
            ? "Gemini's usage limit was reached. Wait a minute and try again."
            : "Gemini couldn't make this picture. Try again later.",
      },
      { status: res.status === 429 ? 429 : 502 },
    );
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { thought?: boolean; inlineData?: { mimeType?: string; data?: string } }[] } }[];
  };
  const image = data.candidates?.[0]?.content?.parts?.find((p) => !p.thought && p.inlineData?.data)?.inlineData;
  if (!image?.data || !/^image\/(png|jpeg|webp)$/.test(image.mimeType ?? "")) {
    return Response.json({ error: "Gemini didn't return a picture for this photo. Try another style." }, { status: 502 });
  }
  return Response.json({ image: `data:${image.mimeType};base64,${image.data}` });
}
