-- 026: Optional "why are you leaving?" answers, sent just before someone deletes their account.
-- Anonymous: no user id, name or email, so the answers stay after the account is gone.
-- Anyone logged in can send one. Only moderators can read or delete them.

create table if not exists public.leaving_reasons (
  id uuid primary key default gen_random_uuid(),
  reasons text[] not null default '{}' check (
    cardinality(reasons) <= 12 and reasons <@ array[
      'finished', 'break', 'too_hard', 'not_needed', 'missing', 'confusing',
      'bugs', 'other_app', 'privacy', 'trying', 'new_account', 'other'
    ]::text[]
  ),
  other text check (other is null or char_length(other) <= 500),
  role text check (role is null or role in ('owner', 'supporter')),
  created_at timestamptz not null default now()
);
create index if not exists leaving_reasons_created on public.leaving_reasons (created_at desc);

alter table public.leaving_reasons enable row level security;

drop policy if exists "leaving: send" on public.leaving_reasons;
create policy "leaving: send" on public.leaving_reasons for insert to authenticated with check (true);
drop policy if exists "leaving: moderators read" on public.leaving_reasons;
create policy "leaving: moderators read" on public.leaving_reasons for select to authenticated using (public.forum_is_mod());
drop policy if exists "leaving: moderators delete" on public.leaving_reasons;
create policy "leaving: moderators delete" on public.leaving_reasons for delete to authenticated using (public.forum_is_mod());

revoke all on public.leaving_reasons from anon, authenticated;
grant insert (reasons, other, role) on public.leaving_reasons to authenticated;
grant select, delete on public.leaving_reasons to authenticated;

-- Stop floods: at most 30 an hour across everyone.
create or replace function public.leaving_reasons_limit() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if (select count(*) from public.leaving_reasons where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'LEAVING_BUSY';
  end if;
  new.other := nullif(btrim(new.other), '');
  return new;
end
$$;
drop trigger if exists leaving_reasons_limit on public.leaving_reasons;
create trigger leaving_reasons_limit before insert on public.leaving_reasons for each row execute function public.leaving_reasons_limit();
