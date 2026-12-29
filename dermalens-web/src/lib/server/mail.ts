import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

/** Null until the mail settings are on the server (see ACCOUNTS-SETUP.md). */
export function getMailer(): { mail: Transporter; from: string; appUrl: string } | null {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, APP_URL } = process.env;
  if (!SMTP_HOST || !MAIL_FROM || !APP_URL) return null;
  const port = Number(SMTP_PORT || 465);
  const mail = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
    connectionTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return { mail, from: MAIL_FROM, appUrl: APP_URL.replace(/\/$/, "") };
}

export function cronAllowed(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  return Boolean(secret) && request.headers.get("authorization") === `Bearer ${secret}`;
}
