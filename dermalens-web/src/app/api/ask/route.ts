import { askGemini, refuse } from "@/lib/server/gemini";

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

export async function POST(request: Request) {
  const refused = refuse(request);
  if (refused) return refused;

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
  return askGemini(SYSTEM_INSTRUCTION, prompt);
}
