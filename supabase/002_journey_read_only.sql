-- Partners can see "journey" (stage, cycle day, checklist) but only the owner can change it.
create or replace function public.can_write(owner uuid, k text) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() = owner
    or (public.key_section(k) <> 'journey' and public.can_access(owner, k))
$$;

drop policy "add allowed data" on public.user_data;
drop policy "change allowed data" on public.user_data;
create policy "add allowed data" on public.user_data for insert
  with check (public.can_write(owner_id, key));
create policy "change allowed data" on public.user_data for update
  using (public.can_write(owner_id, key)) with check (public.can_write(owner_id, key));
