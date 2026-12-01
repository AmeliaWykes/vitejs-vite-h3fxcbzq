-- Runs the send-reminders function every minute. The shared secret lives in
-- Supabase Vault (name: reminders_cron_secret) and in the function's secrets.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
-- select vault.create_secret('<secret>', 'reminders_cron_secret');
select cron.schedule('send-medication-reminders', '* * * * *', $job$
  select net.http_post(
    url := 'https://ctlpbuoqgfxjfrysumzf.supabase.co/functions/v1/send-reminders',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'reminders_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
$job$);
