-- Email history: a record of every email the app sends, for the Email history page in Moderator tools.
-- Records which email, who to, when, whether it was delivered, and whether they tapped a link in it.
-- No open tracking. Only moderators can read it; the email service writes it.

create table if not exists public.email_log (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('welcome', 'waitlist', 'invite', 'reminder', 'features', 'news')),
  subject text not null default '',
  news_id uuid references public.news_emails (id) on delete set null,
  to_email text not null,
  first_name text,
  user_id uuid references auth.users (id) on delete cascade,
  tester_request_id uuid references public.tester_requests (id) on delete cascade,
  resend_id text,
  status text not null default 'sending'
    check (status in ('sending', 'sent', 'delivered', 'delayed', 'bounced', 'complained', 'failed')),
  links jsonb not null default '[]'::jsonb,
  clicked_at timestamptz,
  click_count integer not null default 0,
  sent_at timestamptz not null default now(),
  status_checked_at timestamptz,
  from_records boolean not null default false
);
create index if not exists email_log_sent_at on public.email_log (sent_at desc);
create index if not exists email_log_email on public.email_log (lower(to_email));
create index if not exists email_log_pending on public.email_log (status, sent_at) where status in ('sent', 'delayed');

alter table public.email_log enable row level security;
drop policy if exists "moderators read email history" on public.email_log;
create policy "moderators read email history" on public.email_log
  for select using (public.forum_is_mod());
revoke all on public.email_log from anon;
revoke insert, update, delete on public.email_log from authenticated;
grant select on public.email_log to authenticated;

-- Earlier sends we already have dates for (statuses from before this aren't known).
insert into public.email_log (kind, subject, to_email, first_name, tester_request_id, status, sent_at, from_records)
select 'waitlist', 'You''re on the Hatch & Bloom waiting list', t.email, t.first_name, t.id, 'sent', t.waitlisted_at, true
from public.tester_requests t
where t.waitlisted_at is not null
  and not exists (select 1 from public.email_log l where l.tester_request_id = t.id and l.kind = 'waitlist' and l.from_records);

insert into public.email_log (kind, subject, to_email, first_name, tester_request_id, status, sent_at, from_records)
select 'reminder', 'A quick reminder about your Hatch & Bloom invitation', t.email, t.first_name, t.id, 'sent', t.reminded_at, true
from public.tester_requests t
where t.reminded_at is not null
  and not exists (select 1 from public.email_log l where l.tester_request_id = t.id and l.kind = 'reminder' and l.from_records);

-- Keep records for two years, then delete them.
select cron.unschedule('tidy-email-history') where exists (select 1 from cron.job where jobname = 'tidy-email-history');
select cron.schedule('tidy-email-history', '17 3 * * *', $$delete from public.email_log where sent_at < now() - interval '2 years'$$);
