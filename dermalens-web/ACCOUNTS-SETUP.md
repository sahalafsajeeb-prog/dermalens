# Turning on accounts, sign-in codes and follow-up emails

Without these steps the app still works in guest mode. Keep every key out of chat, screenshots and Git.

## 1. Create the Supabase project

1. Sign in at https://supabase.com/dashboard and create a new project.
2. Open **SQL Editor**, paste all of [`supabase/schema.sql`](supabase/schema.sql) and press **Run**.

## 2. Connect an email sender

Supabase's own sender only emails members of your Supabase team, about 2 an hour. For everyone else, add an SMTP account in **Authentication > Emails > SMTP Settings**. Any provider works. For Gmail:

| Setting | Value |
|---|---|
| Host | `smtp.gmail.com` |
| Port | `465` |
| Username and sender email | your Gmail address |
| Password | a Google **app password**, not your normal password (needs 2-Step Verification) |

Recipients will see this address, so consider making a separate one for the project.

## 3. Send codes instead of links

Supabase unlocks template editing only after step 2. Until then its emails contain a sign-in link, which the app also accepts.

In **Authentication > Emails > Templates**, change **both** of these:

- **Confirm sign up:** paste [`supabase/templates/confirm-sign-up.html`](supabase/templates/confirm-sign-up.html), subject `Your DermaLens code`
- **Magic link or OTP:** paste [`supabase/templates/magic-link-or-otp.html`](supabase/templates/magic-link-or-otp.html), subject `Your DermaLens sign-in code`

To change the design, edit `src/lib/email.ts`, run `npm run emails` and paste again.

Both are needed: new people get the first one, returning people get the second.

In **Authentication > URL Configuration**, set **Site URL** to the live address, and add `<live address>/signin` and `http://localhost:3001/signin` under **Redirect URLs**.

## 4. Add the keys

Copy the names from `.env.example` into `.env.local` and fill them in. `.env.local` may already hold your Gemini key: add to it, don't replace it. The Supabase values are in **Project Settings > API Keys**.

`SUPABASE_SECRET_KEY` can read everyone's data. Never put `NEXT_PUBLIC_` in front of it.

Rebuild after changing keys: `npm run build`, then start the app again.

## 5. On Vercel

Add the same names in **Settings > Environment Variables**, set `APP_URL` to the live address, then redeploy. `vercel.json` runs the follow-up email job once a day at about 04:00 UTC (09:30 in India). It runs only on Vercel, not on your PC.

## 6. Routine reminders

Reminders are sent every half hour by Supabase, because Vercel's free plan only runs daily jobs.

1. Do step 5 first. `CRON_SECRET` can be any long random text without spaces.
2. Open [`supabase/reminders.sql`](supabase/reminders.sql), copy it into **SQL Editor**, replace `PASTE_CRON_SECRET_HERE` with your `CRON_SECRET`, and press **Run**.
3. On the site, sign in, open **Routine > Email reminders**, turn one on and press **Send me one now**.

## Check it works

1. Sign up with your own email, enter the code, and add a profile photo.
2. In Supabase, open **Table Editor > profiles**: there should be one row.
3. Sign out and in again: your details should come back.
