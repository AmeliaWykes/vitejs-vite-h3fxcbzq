-- News and tips emails: written and sent by moderators in the app (Account → News emails),
-- only to people who said yes. Every email has a one-tap unsubscribe link.

-- Saved emails: drafts, and a record of every one sent.
create table if not exists public.news_emails (
  id uuid primary key default gen_random_uuid(),
  subject text not null default '' check (length(subject) <= 150),
  picture text check (picture is null or picture in ('hero', 'medication', 'appointments', 'together', 'community', 'calm', 'welcome', 'welcome-partner')),
  body text not null default '' check (length(body) <= 5000),
  button_label text check (button_label is null or length(button_label) <= 40),
  button_url text check (button_url is null or button_url ~ '^https://'),
  status text not null default 'draft' check (status in ('draft', 'sending', 'sent')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz,
  sent_count integer
);
alter table public.news_emails enable row level security;
drop policy if exists "moderators manage news emails" on public.news_emails;
create policy "moderators manage news emails" on public.news_emails
  for all using (public.forum_is_mod()) with check (public.forum_is_mod());
revoke all on public.news_emails from anon;

-- Unsubscribe links: a private random code per person. Only the email service can read these.
create table if not exists public.marketing_tokens (
  user_id uuid primary key references auth.users (id) on delete cascade,
  token uuid not null unique default gen_random_uuid()
);
alter table public.marketing_tokens enable row level security;
revoke all on public.marketing_tokens from anon, authenticated;

alter table public.tester_requests
  add column if not exists unsubscribe_token uuid not null default gen_random_uuid();
create unique index if not exists tester_requests_unsubscribe_token on public.tester_requests (unsubscribe_token);

-- Unsubscribing from an email link is recorded too.
alter table public.marketing_consent_log drop constraint if exists marketing_consent_log_source_check;
alter table public.marketing_consent_log add constraint marketing_consent_log_source_check
  check (source in ('signup', 'account', 'unsubscribe'));

-- Used by the email service when someone taps Unsubscribe. Returns true if the code matched.
create or replace function public.unsubscribe_with_token(p_token uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  uid uuid;
begin
  select user_id into uid from public.marketing_tokens where token = p_token;
  if uid is not null then
    perform set_config('hb.marketing_change', 'on', true);
    update public.profiles set marketing_opt_in = false, marketing_updated_at = now() where id = uid;
    insert into public.marketing_consent_log (user_id, opted_in, wording, source)
    values (uid, false, 'Unsubscribe link in a news email', 'unsubscribe');
    return true;
  end if;
  update public.tester_requests set marketing_opt_in = false where unsubscribe_token = p_token;
  return found;
end $$;
revoke all on function public.unsubscribe_with_token(uuid) from public, anon, authenticated;
grant execute on function public.unsubscribe_with_token(uuid) to service_role;
