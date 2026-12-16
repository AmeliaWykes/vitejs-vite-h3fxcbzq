-- Optional marketing emails: an unticked box at sign-up, on the waiting
-- list, and a switch in Account. Nobody is opted in unless they choose it.
-- We keep a record of each choice (when, and the exact wording shown) as
-- proof of consent.

alter table public.profiles
  add column if not exists marketing_opt_in boolean not null default false,
  add column if not exists marketing_updated_at timestamptz;

create table if not exists public.marketing_consent_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  opted_in boolean not null,
  wording text not null,
  source text not null check (source in ('signup', 'account')),
  created_at timestamptz not null default now()
);
alter table public.marketing_consent_log enable row level security;
drop policy if exists "see own consent log" on public.marketing_consent_log;
create policy "see own consent log" on public.marketing_consent_log
  for select using (auth.uid() = user_id);

-- Sign-up: copy the choice from the sign-up form into the profile.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  opt boolean := coalesce((new.raw_user_meta_data ->> 'marketing_opt_in')::boolean, false);
begin
  insert into public.profiles (id, display_name, marketing_opt_in, marketing_updated_at)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 60),
    opt,
    case when opt then now() end
  );
  if opt then
    insert into public.marketing_consent_log (user_id, opted_in, wording, source)
    values (new.id, true, left(coalesce(new.raw_user_meta_data ->> 'marketing_wording', ''), 500), 'signup');
  end if;
  return new;
end $$;

-- Account switch: the signed-in person changes their own choice.
create or replace function public.set_marketing_opt_in(p_opt_in boolean, p_wording text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  perform set_config('hb.marketing_change', 'on', true);
  update public.profiles
    set marketing_opt_in = p_opt_in, marketing_updated_at = now()
    where id = auth.uid();
  insert into public.marketing_consent_log (user_id, opted_in, wording, source)
  values (auth.uid(), p_opt_in, left(coalesce(p_wording, ''), 500), 'account');
end $$;
revoke all on function public.set_marketing_opt_in(boolean, text) from public, anon;
grant execute on function public.set_marketing_opt_in(boolean, text) to authenticated;

-- Stop people changing the marketing columns directly, so every change
-- goes through the function above and is logged.
create or replace function public.guard_marketing_columns() returns trigger
language plpgsql as $$
begin
  if coalesce(current_setting('hb.marketing_change', true), '') <> 'on' then
    new.marketing_opt_in := old.marketing_opt_in;
    new.marketing_updated_at := old.marketing_updated_at;
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard_marketing on public.profiles;
create trigger profiles_guard_marketing before update on public.profiles
  for each row execute function public.guard_marketing_columns();

-- Waiting list: the same optional box.
alter table public.tester_requests
  add column if not exists marketing_opt_in boolean not null default false,
  add column if not exists marketing_wording text;
grant insert (marketing_opt_in, marketing_wording) on public.tester_requests to anon, authenticated;
