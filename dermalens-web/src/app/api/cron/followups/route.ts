import nodemailer from "nodemailer";
import { button, emailHtml, escapeHtml, paragraph } from "@/lib/email";
import { daysBetween, followUpText, latestDue } from "@/lib/followups";
import { getAdmin } from "@/lib/server/admin";

// Run once a day by Vercel Cron (vercel.json). Emails people who asked for routine updates.

export const maxDuration = 60;

/** Don't send a check-in that is already several days old, for example after an outage. */
const LATE_DAYS = 2;
const PAGE = 500;
const TIME_BUDGET_MS = 50_000;

interface Row {
  id: string;
  full_name: string;
  routine_started_at: string;
  emailed_day: number | null;
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Not allowed." }, { status: 401 });
  }
  const admin = getAdmin();
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, APP_URL } = process.env;
  if (!admin || !SMTP_HOST || !MAIL_FROM || !APP_URL) {
    return Response.json({ error: "Email updates aren't set up." }, { status: 503 });
  }

  const started = Date.now();
  const port = Number(SMTP_PORT || 465);
  const mail = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
    connectionTimeout: 10_000,
    socketTimeout: 15_000,
  });
  const today = new Date().toISOString().slice(0, 10);
  let sent = 0;
  let failed = 0;
  let after = "00000000-0000-0000-0000-000000000000";

  while (Date.now() - started < TIME_BUDGET_MS) {
    const { data, error } = await admin
      .from("profiles")
      .select("id, full_name, routine_started_at, emailed_day")
      .eq("email_updates", true)
      .not("routine_started_at", "is", null)
      .gt("id", after)
      .order("id")
      .limit(PAGE);
    if (error) return Response.json({ error: "Couldn't read profiles.", sent, failed }, { status: 502 });
    const rows = data as Row[];

    for (const row of rows) {
      if (Date.now() - started > TIME_BUDGET_MS) break;
      after = row.id;
      const elapsed = daysBetween(row.routine_started_at, today);
      const day = latestDue(elapsed);
      if (day === null || elapsed - day > LATE_DAYS || row.emailed_day === day) continue;

      const answered = await admin
        .from("checkins")
        .select("day")
        .eq("user_id", row.id)
        .eq("routine_started_at", row.routine_started_at)
        .eq("day", day);
      if (answered.error || answered.data.length) continue;

      // Mark it before sending, so a repeated run can't email someone twice.
      const claim = await admin.from("profiles").update({ emailed_day: day }).eq("id", row.id);
      if (claim.error) continue;
      try {
        const { data: u } = await admin.auth.admin.getUserById(row.id);
        if (!u.user?.email) continue;
        const text = followUpText(day);
        const name = row.full_name.replace(/\s+/g, " ").trim();
        await mail.sendMail({
          from: MAIL_FROM,
          to: u.user.email,
          subject: `DermaLens: ${text.title}`,
          text: [
            name ? `Hello ${name},` : "Hello,",
            text.body,
            `Check in: ${APP_URL}/updates`,
            "DermaLens gives general cosmetic guidance, not a diagnosis. See a doctor, pharmacist or dermatologist about any skin concern that is persistent, changing, painful, bleeding or worrying.",
            `You asked for these emails. To stop them, turn off email updates in your profile: ${APP_URL}/profile`,
          ].join("\n\n"),
          html: emailHtml({
            preview: escapeHtml(text.body),
            title: escapeHtml(text.title),
            content:
              paragraph(name ? `Hello ${escapeHtml(name)},` : "Hello,") +
              paragraph(escapeHtml(text.body)) +
              paragraph("Two quick questions will keep your record up to date.") +
              button("Answer your check-in", `${APP_URL}/updates`) +
              paragraph("See a doctor, pharmacist or dermatologist about any skin concern that is persistent, changing, painful, bleeding or worrying."),
            footer: `You asked for these emails. <a href="${escapeHtml(APP_URL)}/profile" style="color:#435a22;">Turn them off in your profile</a>.`,
            siteUrl: APP_URL,
          }),
          list: { unsubscribe: { url: `${APP_URL}/profile`, comment: "Turn off email updates" } },
        });
        sent++;
      } catch {
        failed++;
        await admin.from("profiles").update({ emailed_day: row.emailed_day }).eq("id", row.id);
      }
    }
    if (rows.length < PAGE) break;
  }
  return Response.json({ sent, failed });
}
