// npm run emails: writes the two sign-in emails to paste into Supabase > Authentication > Emails.
import { mkdirSync, writeFileSync } from "node:fs";
import { codeBox, emailHtml, paragraph } from "../src/lib/email.ts";

const siteUrl = process.env.APP_URL || "https://dermalens-flax.vercel.app";
const footer = "Didn&#39;t ask for this? You can ignore this email. Never share your code; DermaLens will never ask you for it.";
const emails = {
  "confirm-sign-up": {
    title: "Welcome to DermaLens",
    content: paragraph("Enter this code to finish creating your account:"),
  },
  "magic-link-or-otp": {
    title: "Your sign-in code",
    content: paragraph("Enter this code to sign in to DermaLens:"),
  },
};

const out = new URL("../supabase/templates/", import.meta.url);
mkdirSync(out, { recursive: true });
for (const [name, e] of Object.entries(emails)) {
  const content = e.content + codeBox("{{ .Token }}") + paragraph("The code expires soon and works only once.");
  writeFileSync(new URL(`${name}.html`, out), emailHtml({ preview: "Your code is {{ .Token }}", title: e.title, content, footer, siteUrl }));
}
console.log("Wrote supabase/templates");
