import { getAdmin } from "@/lib/server/admin";
import { getMailer } from "@/lib/server/mail";
import { reminderEmail, type ReminderRow } from "@/lib/server/reminder-email";

const LIMIT = 3;
const WINDOW_MS = 10 * 60_000;
const recent = new Map<string, number[]>();

/** Sends the signed-in person one reminder now, to their own address only. */
export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return Response.json({ error: "Sign in first." }, { status: 401 });
  const admin = getAdmin();
  const mailer = getMailer();
  if (!admin || !mailer) return Response.json({ error: "Email isn't set up on this site yet, so reminders can't be sent." }, { status: 503 });

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user?.email) return Response.json({ error: "Your sign-in has expired. Sign in again, then retry." }, { status: 401 });

  const now = Date.now();
  const sent = (recent.get(data.user.id) ?? []).filter((t) => now - t < WINDOW_MS);
  if (sent.length >= LIMIT) return Response.json({ error: "Please wait a few minutes before sending another." }, { status: 429 });
  if (recent.size > 5_000) recent.clear();
  recent.set(data.user.id, [...sent, now]);

  const slot = new URL(request.url).searchParams.get("slot") === "pm" ? "pm" : "am";
  const row = await admin.from("profiles").select("id, full_name, details, preferences").eq("id", data.user.id).single();
  if (row.error) return Response.json({ error: "Your routine couldn't be loaded. Try again." }, { status: 502 });
  try {
    const message = await reminderEmail(admin, row.data as ReminderRow, slot, mailer.appUrl);
    await mailer.mail.sendMail({ from: mailer.from, to: data.user.email, ...message });
  } catch {
    return Response.json({ error: "The email couldn't be sent. Try again later." }, { status: 502 });
  }
  return Response.json({ ok: true });
}
