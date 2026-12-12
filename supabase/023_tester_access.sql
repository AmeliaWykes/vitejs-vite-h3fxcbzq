-- Tester trial: new accounts need a code until launch.
-- People who already have an account are not affected: this only runs when a
-- brand-new account is created.
--
-- A new account is allowed when ANY of these is true:
--   1. Codes are switched off (at launch: update app_flags set value = false
--      where key = 'signup_code_required').
--   2. They typed an active tester code (e.g. BLOOM2027).
--   3. They typed a partner code that someone in the app gave them and that
--      hasn't expired, so a tester's partner or supporter can join them.

create table if not exists public.app_flags (
  key text primary key,
  value boolean not null
);

create table if not exists public.signup_codes (
  code text primary key check (code = upper(code) and length(code) between 4 and 40),
  note text check (note is null or length(note) <= 200),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Nobody can read or change these from the app; only the database itself.
alter table public.app_flags enable row level security;
alter table public.signup_codes enable row level security;
revoke all on public.app_flags from anon, authenticated;
revoke all on public.signup_codes from anon, authenticated;

insert into public.app_flags (key, value) values ('signup_code_required', true)
  on conflict (key) do nothing;
insert into public.signup_codes (code, note) values ('BLOOM2027', 'Tester trial')
  on conflict (code) do nothing;

create or replace function public.signup_code_ok(p_code text) returns boolean
language sql stable security definer set search_path = public as $$
  select
    not coalesce((select value from public.app_flags where key = 'signup_code_required'), false)
    or exists (
      select 1 from public.signup_codes
      where active and code = upper(btrim(coalesce(p_code, '')))
    )
    or exists (
      select 1 from public.invite_codes
      where expires_at > now()
        and code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'))
    );
$$;
revoke execute on function public.signup_code_ok(text) from public, anon, authenticated;

create or replace function public.check_signup_code() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.signup_code_ok(new.raw_user_meta_data ->> 'access_code') then
    raise exception 'SIGNUP_CODE_INVALID';
  end if;
  return new;
end $$;
revoke execute on function public.check_signup_code() from public, anon, authenticated;

drop trigger if exists check_signup_code on auth.users;
create trigger check_signup_code before insert on auth.users
  for each row execute function public.check_signup_code();
