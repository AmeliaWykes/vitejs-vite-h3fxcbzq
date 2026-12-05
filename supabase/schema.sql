-- Hatch & Bloom: accounts, partner linking and sharing.
-- Everything is protected by row level security: people only ever see their own
-- data, plus the sections a linked partner has chosen to share with them.

-- Which sharing section each saved key belongs to. "notes" is always shared with
-- a linked partner (it is how they leave a note); "private" is never shared.
create or replace function public.key_section(k text) returns text
language sql immutable as $$
  select case
    when k = 'ivf-appointments' then 'appointments'
    when k in ('ivf-medications', 'ivf-dose-history') then 'medication'
    when k in ('ivf-key-date', 'ivf-test-date') then 'countdown'
    when k in ('ivf-cycle-logs', 'ivf-period-ranges', 'ivf-symptom-logs') then 'cycle'
    when k = 'ivf-results' then 'results'
    when k = 'ivf-embryo-bank' then 'embryos'
    when k = 'ivf-expenses' then 'expenses'
    when k in ('ivf-profile', 'ivf-stage-checklist') then 'journey'
    when k = 'ivf-saved-recipes' then 'recipes'
    when k in ('ivf-partner-note', 'ivf-partner-note-date') then 'notes'
    else 'private'
  end
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 60),
  created_at timestamptz not null default now()
);

create table public.invite_codes (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  code text not null unique,
  expires_at timestamptz not null
);

create table public.partner_links (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  partner_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (owner_id <> partner_id)
);
-- A partner is linked to (or asking to join) one person at a time.
create unique index partner_links_one_owner on public.partner_links (partner_id);

create table public.share_settings (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  sections text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table public.user_data (
  owner_id uuid not null references auth.users (id) on delete cascade,
  key text not null check (key ~ '^ivf-[a-z0-9-]+$'),
  data jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  primary key (owner_id, key)
);

-- Profile row for every new account, using the name given at sign-up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 60));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_user_data() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  return new;
end $$;
create trigger user_data_touch before insert or update on public.user_data
  for each row execute function public.touch_user_data();

-- True when the signed-in person may read and write this owner's key.
create or replace function public.can_access(owner uuid, k text) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() = owner or exists (
    select 1
    from public.partner_links l
    left join public.share_settings s on s.owner_id = l.owner_id
    where l.owner_id = owner
      and l.partner_id = auth.uid()
      and l.status = 'accepted'
      and (public.key_section(k) = 'notes'
           or public.key_section(k) = any (coalesce(s.sections, '{}')))
  )
$$;

create or replace function public.is_linked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.partner_links
    where (owner_id = a and partner_id = b) or (owner_id = b and partner_id = a)
  )
$$;

alter table public.profiles enable row level security;
alter table public.invite_codes enable row level security;
alter table public.partner_links enable row level security;
alter table public.share_settings enable row level security;
alter table public.user_data enable row level security;

create policy "see own and linked profiles" on public.profiles for select
  using (id = auth.uid() or public.is_linked(id, auth.uid()));
create policy "edit own profile" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

create policy "see own invite code" on public.invite_codes for select
  using (owner_id = auth.uid());
create policy "delete own invite code" on public.invite_codes for delete
  using (owner_id = auth.uid());

create policy "see own links" on public.partner_links for select
  using (owner_id = auth.uid() or partner_id = auth.uid());
create policy "owner accepts requests" on public.partner_links for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid() and status = 'accepted');
create policy "either side can unlink" on public.partner_links for delete
  using (owner_id = auth.uid() or partner_id = auth.uid());

create policy "owner and partner see sharing" on public.share_settings for select
  using (owner_id = auth.uid() or public.is_linked(owner_id, auth.uid()));
create policy "owner sets sharing" on public.share_settings for insert
  with check (owner_id = auth.uid());
create policy "owner updates sharing" on public.share_settings for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "read allowed data" on public.user_data for select
  using (public.can_access(owner_id, key));
create policy "add allowed data" on public.user_data for insert
  with check (public.can_access(owner_id, key));
create policy "change allowed data" on public.user_data for update
  using (public.can_access(owner_id, key)) with check (public.can_access(owner_id, key));
create policy "owner deletes data" on public.user_data for delete
  using (owner_id = auth.uid());

-- Makes (or replaces) the signed-in person's 8-character invite code, valid 7 days.
create or replace function public.create_invite_code() returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  c text;
  i int;
begin
  if auth.uid() is null then raise exception 'Please log in first.'; end if;
  loop
    c := '';
    for i in 1..8 loop
      c := c || substr(alphabet, 1 + (get_byte(gen_random_bytes(1), 0) % length(alphabet)), 1);
    end loop;
    exit when not exists (select 1 from public.invite_codes where code = c);
  end loop;
  insert into public.invite_codes (owner_id, code, expires_at)
  values (auth.uid(), c, now() + interval '7 days')
  on conflict (owner_id) do update set code = excluded.code, expires_at = excluded.expires_at;
  return c;
end $$;

-- Partner types the code in: creates a pending request. Returns the person's name.
create or replace function public.request_link(invite text) returns text
language plpgsql security definer set search_path = public as $$
declare
  norm text := upper(regexp_replace(coalesce(invite, ''), '[^A-Za-z0-9]', '', 'g'));
  o uuid;
begin
  if auth.uid() is null then raise exception 'Please log in first.'; end if;
  select owner_id into o from public.invite_codes where code = norm and expires_at > now();
  if o is null then
    raise exception 'That code didn''t work. Check the letters, or ask for a new code.';
  end if;
  if o = auth.uid() then
    raise exception 'That''s your own code. Send it to your partner to type in on their phone.';
  end if;
  if exists (select 1 from public.partner_links where partner_id = auth.uid()) then
    raise exception 'You''re already linked to someone. Unlink first, then try again.';
  end if;
  insert into public.partner_links (owner_id, partner_id) values (o, auth.uid());
  return (select display_name from public.profiles where id = o);
end $$;

revoke execute on function public.create_invite_code() from anon;
revoke execute on function public.request_link(text) from anon;

alter publication supabase_realtime add table public.user_data, public.partner_links, public.share_settings;
