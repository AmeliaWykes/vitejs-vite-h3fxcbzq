-- Welcome email for new accounts. The tester-email function sends it a little
-- after sign-up and notes the time here, so it only ever goes once.
-- Everyone who already has an account is marked as done, so they don't get one.

alter table public.profiles add column if not exists welcome_sent_at timestamptz;
update public.profiles set welcome_sent_at = now() where welcome_sent_at is null;

-- Every 10 minutes. Uses the same secret as the medication reminders.
select cron.schedule('send-welcome-emails', '*/10 * * * *', $job$
  select net.http_post(
    url := 'https://ctlpbuoqgfxjfrysumzf.supabase.co/functions/v1/tester-email',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'reminders_cron_secret')
    ),
    body := '{"kind":"welcome"}'::jsonb,
    timeout_milliseconds := 60000
  );
$job$);
