-- Sends the branded waiting list email every two minutes to anyone new.
-- Uses the same cron secret as the medication reminders.
select cron.unschedule('send-waitlist-emails') where exists (select 1 from cron.job where jobname = 'send-waitlist-emails');
select cron.schedule('send-waitlist-emails', '*/2 * * * *', $job$
  select net.http_post(
    url := 'https://ctlpbuoqgfxjfrysumzf.supabase.co/functions/v1/waitlist-email',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'reminders_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 20000
  );
$job$);
