-- Phone notification subscriptions and a log of reminders already sent.
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index push_subscriptions_user on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
create policy "see own phones" on public.push_subscriptions for select using (user_id = auth.uid());
create policy "add own phone" on public.push_subscriptions for insert with check (user_id = auth.uid());
create policy "update own phone" on public.push_subscriptions for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "remove own phone" on public.push_subscriptions for delete using (user_id = auth.uid());

-- Only the reminder service (service role) uses this; no policies means no app access.
create table public.reminders_sent (
  id text primary key,
  sent_at timestamptz not null default now()
);
alter table public.reminders_sent enable row level security;
