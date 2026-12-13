-- "Who's joined" in Moderator tools (Account).
-- Read-only. Moderators only. Gives first name, join date, last activity,
-- how they joined and whether reminders are on. No emails, no health data.

create or replace function public.mod_list_members()
returns table (
  first_name text,
  joined_at timestamptz,
  last_active timestamptz,
  joined_with text,
  reminders_on boolean
)
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.forum_is_mod() then
    raise exception 'NOT_A_MODERATOR';
  end if;
  return query
    select
      coalesce(nullif(split_part(btrim(u.raw_user_meta_data->>'display_name'), ' ', 1), ''), 'No name')::text,
      u.created_at,
      greatest(
        u.last_sign_in_at,
        (select max(d.updated_at) from public.user_data d where d.updated_by = u.id)
      ),
      (case
        when exists (select 1 from public.partner_links l where l.partner_id = u.id) then 'supporter'
        when upper(btrim(coalesce(u.raw_user_meta_data->>'access_code', ''))) in (select upper(c.code) from public.signup_codes c) then 'tester'
        when coalesce(u.raw_user_meta_data->>'access_code', '') <> '' then 'code'
        else 'early'
      end)::text,
      exists (select 1 from public.push_subscriptions p where p.user_id = u.id)
    from auth.users u
    order by u.created_at desc
    limit 500;
end;
$$;

revoke all on function public.mod_list_members() from public, anon;
grant execute on function public.mod_list_members() to authenticated;
