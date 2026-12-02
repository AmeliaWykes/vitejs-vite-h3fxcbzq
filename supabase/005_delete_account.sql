-- Lets a signed-in person permanently delete their own account. Everything
-- they own (profile, saved data, sharing links, invite code, phones registered
-- for reminders) is removed by the "on delete cascade" foreign keys.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Please log in first.'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.delete_my_account() from anon, public;
grant execute on function public.delete_my_account() to authenticated;
