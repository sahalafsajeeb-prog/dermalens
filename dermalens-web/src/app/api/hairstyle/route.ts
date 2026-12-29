import { HAIR_TYPE_LABEL, SHAPE_TEXT, STYLES_BY_ID, type FaceShape, type HairType } from "@/lib/hair";
import { askGemini, refuse } from "@/lib/server/gemini";

// Personal styling advice from Gemini. Only choices from our own lists are accepted, so no photo,
// measurement or free text can be sent on.

const SYSTEM = `You are the hairstyle helper inside DermaLens, a student prototype.
- Give practical styling advice for the one hairstyle named, for this face shape and hair type.
- Cover, in this order: how to adapt the cut to the face shape, how to style it at home, and one thing to tell the hairdresser.
- Never guess or mention gender, age, ethnicity, attractiveness or health. Never criticise the person's face. Say nothing about hair loss or scalp conditions.
- Do not name brands. Do not claim to have seen a photo.
- Plain text without markdown or bullet symbols. Three short paragraphs, at most 110 words in total, in plain British English.`;

export async function POST(request: Request) {
  const refused = refuse(request);
  if (refused) return refused;
  let body: { style?: unknown; shape?: unknown; type?: unknown } | null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const { style, shape, type } = body ?? {};
  if (typeof style !== "string" || !Object.hasOwn(STYLES_BY_ID, style) || typeof shape !== "string" || !Object.hasOwn(SHAPE_TEXT, shape)) {
    return Response.json({ error: "Choose a face shape and a style first." }, { status: 400 });
  }
  const s = STYLES_BY_ID[style];
  const hair = typeof type === "string" && Object.hasOwn(HAIR_TYPE_LABEL, type) ? HAIR_TYPE_LABEL[type as HairType].toLowerCase() : "not given";
  return askGemini(
    SYSTEM,
    `Hairstyle: ${s.name} (${s.length.toLowerCase()}). ${s.ask}\nFace shape: ${SHAPE_TEXT[shape as FaceShape].name.toLowerCase()}.\nHair type: ${hair}.`,
  );
}
