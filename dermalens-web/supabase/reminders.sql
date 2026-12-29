-- Sends routine reminders: calls the site every half hour. Run in Supabase > SQL Editor.
-- First replace PASTE_CRON_SECRET_HERE with the same CRON_SECRET you set on Vercel. Never commit the real value.
-- Safe to run again. To stop: select cron.unschedule('dermalens-reminders');

create extension if not exists pg_cron;
create extension if not exists pg_net;

delete from vault.secrets where name = 'dermalens_cron_secret';
select vault.create_secret('PASTE_CRON_SECRET_HERE', 'dermalens_cron_secret');

select cron.schedule('dermalens-reminders', '*/30 * * * *', $$
  select net.http_get(
    url := 'https://dermalens-flax.vercel.app/api/cron/reminders',
    headers := jsonb_build_object(
      'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'dermalens_cron_secret')
    ),
    timeout_milliseconds := 60000
  );
$$);

-- Check it after the next half hour: status_code should be 200.
-- select created, status_code, content from net._http_response order by created desc limit 5;
