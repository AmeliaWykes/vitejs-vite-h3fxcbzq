-- "Want to become a tester?" form on the Coming soon page.
-- Anyone can send a request (no account needed). Only moderators can read,
-- update or delete them. The reminder service sends moderators a phone
-- notification for each new request, then sets notified_at.

create table if not exists public.tester_requests (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (length(btrim(first_name)) between 1 and 60),
  email text not null check (length(email) between 5 and 200 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role text not null check (role in ('treatment', 'supporter', 'other')),
  phone text check (phone is null or phone in ('iphone', 'android', 'other')),
  message text check (message is null or length(message) <= 1000),
  status text not null default 'new' check (status in ('new', 'invited')),
  created_at timestamptz not null default now(),
  notified_at timestamptz
);

create unique index if not exists tester_requests_email on public.tester_requests (lower(email));

alter table public.tester_requests enable row level security;

drop policy if exists "anyone can ask to test" on public.tester_requests;
create policy "anyone can ask to test" on public.tester_requests
  for insert to anon, authenticated
  with check (status = 'new' and notified_at is null);

drop policy if exists "moderators read requests" on public.tester_requests;
create policy "moderators read requests" on public.tester_requests
  for select to authenticated using (public.forum_is_mod());

drop policy if exists "moderators update requests" on public.tester_requests;
create policy "moderators update requests" on public.tester_requests
  for update to authenticated using (public.forum_is_mod()) with check (public.forum_is_mod());

drop policy if exists "moderators delete requests" on public.tester_requests;
create policy "moderators delete requests" on public.tester_requests
  for delete to authenticated using (public.forum_is_mod());

revoke all on public.tester_requests from anon, authenticated;
grant insert (first_name, email, role, phone, message) on public.tester_requests to anon, authenticated;
grant select, delete on public.tester_requests to authenticated;
grant update (status) on public.tester_requests to authenticated;

-- Stops a flood of junk: at most 30 new requests an hour from everyone.
create or replace function public.tester_requests_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.tester_requests where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'TESTER_REQUESTS_BUSY';
  end if;
  new.email := lower(btrim(new.email));
  new.first_name := btrim(new.first_name);
  return new;
end $$;
revoke execute on function public.tester_requests_limit() from public, anon, authenticated;

drop trigger if exists tester_requests_limit on public.tester_requests;
create trigger tester_requests_limit before insert on public.tester_requests
  for each row execute function public.tester_requests_limit();
