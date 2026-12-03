-- 010: Tighten who can call the database's helper functions.
-- Not applied yet: waiting for approval.
--
-- 1. Trigger functions only ever run from triggers, so nobody needs to call them directly.
-- 2. Every other function is for signed-in people only (not logged-out visitors).
-- 3. Fix the search path on four small helpers (a standard safety setting).

do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig, p.prorettype = 'trigger'::regtype as is_trigger
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
  loop
    execute format('revoke execute on function %s from public, anon', f.sig);
    if f.is_trigger then
      execute format('revoke execute on function %s from authenticated', f.sig);
    else
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;

alter default privileges in schema public revoke execute on functions from public, anon;

do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('touch_user_data', 'key_section', 'forum_looks_like_selling', 'forum_check_text')
  loop
    execute format('alter function %s set search_path = public, pg_temp', f.sig);
  end loop;
end $$;
