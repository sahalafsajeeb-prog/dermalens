import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isEntry } from "@/lib/backup";
import { EMPTY_DETAILS, parseDetails, parsePreferences } from "@/lib/details";
import { button, emailHtml, escapeHtml, paragraph } from "@/lib/email";
import { latestScan, routineInUse, suggestRoutine } from "@/lib/plan";
import { localNow, type Slot } from "@/lib/reminders";

import { shelfNotices } from "@/lib/shelf";

export interface ReminderRow {
  id: string;
  full_name: string;
  details: unknown;
  preferences: unknown;
}

/** One reminder: the steps of the routine this person is using, in order. */
export async function reminderEmail(admin: SupabaseClient, row: ReminderRow, slot: Slot, appUrl: string) {
  const details = parseDetails(row.details) ?? EMPTY_DETAILS;
  const last = await admin.from("records").select("data").eq("user_id", row.id).order("created_at", { ascending: false }).limit(5);
  if (last.error) throw last.error;
  const history = last.data.map((r) => r.data as unknown).filter(isEntry);
  const routine = routineInUse(suggestRoutine(parsePreferences(row.preferences), details, latestScan(details, history)), details);

  const word = slot === "am" ? "morning" : "evening";
  const steps = (slot === "am" ? routine.morning : routine.evening).map((s) => {
    return s.productName && s.productName !== s.title ? `${s.title} (${s.productName})` : s.title;
  });
  // Products to patch test or replace. Once a day is enough, so only in the morning unless that email is off.
  const notes =
    slot === "am" || !details.reminders?.am
      ? shelfNotices(details.shelf, localNow(details.reminders?.tz ?? "Asia/Kolkata").date).map((n) => `${n.title}. ${n.body}`)
      : [];
  const name = row.full_name.replace(/\s+/g, " ").trim();
  const hello = name ? `Good ${word}, ${name}.` : `Good ${word}.`;
  const settings = `${appUrl}/routine#reminders`;
  return {
    subject: `Your ${word} routine`,
    text: [
      hello,
      `Your ${word} routine:`,
      steps.map((s, i) => `${i + 1}. ${s}`).join("\n"),
      `Tick it off: ${appUrl}/routine`,
      ...(notes.length ? [`Your products:\n${notes.map((n) => `- ${n}`).join("\n")}`] : []),
      "Stop using anything that stings, burns or causes a rash.",
      `You asked for these reminders. Change the time or turn them off: ${settings}`,
    ].join("\n\n"),
    html: emailHtml({
      preview: escapeHtml(steps.join(", ")),
      title: `Your ${word} routine`,
      content:
        paragraph(escapeHtml(hello)) +
        steps.map((s, i) => paragraph(`<strong>${i + 1}.</strong> ${escapeHtml(s)}`)).join("") +
        button("Tick it off", `${appUrl}/routine`) +
        (notes.length ? paragraph("<strong>Your products</strong>") + notes.map((n) => paragraph(escapeHtml(n))).join("") : "") +
        paragraph("Stop using anything that stings, burns or causes a rash."),
      footer: `You asked for these reminders. <a href="${escapeHtml(settings)}" style="color:#435a22;">Change the time or turn them off</a>.`,
      siteUrl: appUrl,
    }),
    list: { unsubscribe: { url: settings, comment: "Change or turn off reminders" } },
  };
}
