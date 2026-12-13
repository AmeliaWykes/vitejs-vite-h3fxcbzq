-- Tester requests: remember when a reminder email was sent, and let
-- moderators see which invited testers have created an account.

alter table public.tester_requests add column if not exists reminded_at timestamptz;
grant update (reminded_at) on public.tester_requests to authenticated;

-- Ids of tester requests whose email now has an account. Moderators only.
-- Returns ids only: no emails or account details leave the database.
create or replace function public.mod_tester_requests_joined()
returns setof uuid
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.forum_is_mod() then
    raise exception 'NOT_A_MODERATOR';
  end if;
  return query
    select r.id from public.tester_requests r
    where exists (select 1 from auth.users u where lower(u.email) = lower(r.email));
end $$;

revoke execute on function public.mod_tester_requests_joined() from public, anon;
grant execute on function public.mod_tester_requests_joined() to authenticated;
