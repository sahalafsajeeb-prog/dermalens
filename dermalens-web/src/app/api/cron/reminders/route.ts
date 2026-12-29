import { parseDetails } from "@/lib/details";
import { dueSlots, type Slot } from "@/lib/reminders";
import { getAdmin } from "@/lib/server/admin";
import { cronAllowed, getMailer } from "@/lib/server/mail";
import { reminderEmail, type ReminderRow } from "@/lib/server/reminder-email";

// Called every half hour by Supabase Cron (supabase/reminders.sql), because the free Vercel plan
// only runs jobs daily. Sends each person's morning or evening routine at the time they chose.

export const maxDuration = 60;
const PAGE = 500;
const TIME_BUDGET_MS = 50_000;

export async function GET(request: Request) {
  if (!cronAllowed(request)) return Response.json({ error: "Not allowed." }, { status: 401 });
  const admin = getAdmin();
  const mailer = getMailer();
  if (!admin || !mailer) return Response.json({ error: "Email reminders aren't set up." }, { status: 503 });

  const started = Date.now();
  const now = new Date();
  let sent = 0;
  let failed = 0;
  let after = "00000000-0000-0000-0000-000000000000";

  while (Date.now() - started < TIME_BUDGET_MS) {
    const { data, error } = await admin
      .from("profiles")
      .select("id, full_name, details, preferences")
      .not("details->reminders", "is", null)
      .gt("id", after)
      .order("id")
      .limit(PAGE);
    if (error) return Response.json({ error: "Couldn't read profiles.", sent, failed }, { status: 502 });

    for (const row of data as ReminderRow[]) {
      if (Date.now() - started > TIME_BUDGET_MS) break;
      after = row.id;
      const reminders = parseDetails(row.details)?.reminders;
      if (!reminders || !dueSlots(reminders, {}, now).length) continue;

      const { data: u } = await admin.auth.admin.getUserById(row.id);
      if (!u.user?.email) continue;
      // Kept in app_metadata, which only the server can write.
      const before = (u.user.app_metadata.reminded ?? {}) as Partial<Record<Slot, string>>;
      for (const { slot, date } of dueSlots(reminders, before, now)) {
        // Mark it before sending, so a repeated run can't email someone twice.
        const claim = await admin.auth.admin.updateUserById(row.id, { app_metadata: { reminded: { ...before, [slot]: date } } });
        if (claim.error) {
          failed++;
          continue;
        }
        try {
          await mailer.mail.sendMail({ from: mailer.from, to: u.user.email, ...(await reminderEmail(admin, row, slot, mailer.appUrl)) });
          sent++;
        } catch {
          failed++;
          await admin.auth.admin.updateUserById(row.id, { app_metadata: { reminded: before } });
        }
      }
    }
    if (data.length < PAGE) break;
  }
  return Response.json({ sent, failed });
}
