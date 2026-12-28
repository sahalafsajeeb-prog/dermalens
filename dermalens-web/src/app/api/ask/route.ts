// Server-side proxy to Google Gemini. The API key never reaches the browser.
// Only the typed question (and, if the visitor opts in, their routine answers) is sent. Never a photo.

const MAX_QUESTION = 600;
const MAX_CONTEXT = 800;

const SYSTEM_INSTRUCTION = `You are the "Ask" helper inside DermaLens, a student prototype that gives general, cosmetic skincare guidance. It is not a medical device.

Rules you must always follow:
- Give general cosmetic information only: what ingredients and product types do, how to use them gently, how to order routine steps, patch testing.
- Never diagnose. Never name, suggest or guess a skin disease or condition (for example acne, rosacea, eczema, melasma, psoriasis, infection or skin cancer) as applying to the person, even if they describe symptoms.
- Never recommend prescription medicines, specific doses or treatments, and never suggest stopping prescribed treatment.
- If the person describes anything persistent, changing, painful, bleeding, spreading, a mole, or something worrying, tell them kindly to see a doctor, pharmacist or dermatologist, and do not speculate about the cause.
- Never infer age, sex, ethnicity or skin tone. Do not ask for photos or personal details.
- Do not recommend brands or specific products; describe product types instead.
- Be honest when evidence is limited or you are unsure.
- Answer in plain text without markdown: no headings, bold, tables or bullet symbols. Use short paragraphs, at most about 180 words, in calm, plain British English.`;

type AskBody = { question?: unknown; context?: unknown };

// Simple in-memory limit per visitor, so a shared link can't drain the Gemini key.
const PER_MINUTE = 6;
const PER_DAY = 60;
const hits = new Map<string, number[]>();

function rateLimited(visitor: string): boolean {
  const now = Date.now();
  const recent = (hits.get(visitor) ?? []).filter((t) => now - t < 86_400_000);
  if (recent.length >= PER_DAY || recent.filter((t) => now - t < 60_000).length >= PER_MINUTE) {
    hits.set(visitor, recent);
    return true;
  }
  recent.push(now);
  hits.set(visitor, recent);
  if (hits.size > 5_000) hits.clear();
  return false;
}

export async function POST(request: Request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return Response.json({ error: "The Ask feature isn't set up: GEMINI_API_KEY is missing on the server." }, { status: 503 });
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
  if (rateLimited(visitor)) {
    return Response.json({ error: "That's a lot of questions in a short time. Please wait a little and try again." }, { status: 429 });
  }

  let body: AskBody;
  try {
    body = (await request.json()) as AskBody;
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const question = typeof body.question === "string" ? body.question.trim() : "";
  const context = typeof body.context === "string" ? body.context.trim().slice(0, MAX_CONTEXT) : "";
  if (!question) return Response.json({ error: "Please type a question." }, { status: 400 });
  if (question.length > MAX_QUESTION) {
    return Response.json({ error: `Please keep questions under ${MAX_QUESTION} characters.` }, { status: 400 });
  }

  const prompt = context
    ? `About me (self-reported in the app): ${context}\n\nMy question: ${question}`
    : question;

  // Preferred model first; if it is overloaded or retired, fall back to the next one.
  const models = [...new Set([process.env.GEMINI_MODEL, "gemini-3.5-flash", "gemini-3.5-flash-lite"].filter(Boolean))] as string[];
  const payload = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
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
