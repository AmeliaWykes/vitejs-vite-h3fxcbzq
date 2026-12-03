-- Community forum. Hidden from everyone except testers and moderators until
-- forum_settings.open_to_all is switched on. People post under a nickname.
-- "partners" (Partners' corner) is only for people supporting a partner;
-- moderators only see it when something there has been reported.

create table public.forum_settings (
  id int primary key default 1 check (id = 1),
  open_to_all boolean not null default false
);
insert into public.forum_settings default values;

create table public.forum_access (user_id uuid primary key references auth.users (id) on delete cascade);
create table public.forum_moderators (user_id uuid primary key references auth.users (id) on delete cascade);

create table public.forum_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(btrim(nickname)) between 2 and 24),
  role text not null check (role in ('treatment', 'supporter')),
  accepted_guidelines_at timestamptz not null default now(),
  banned boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index forum_profiles_nickname on public.forum_profiles (lower(btrim(nickname)));

create table public.forum_posts (
  id uuid primary key default gen_random_uuid(),
  topic text not null check (topic in ('starting-out', 'stims', 'transfer-tww', 'results', 'self-care', 'partners')),
  author_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 120),
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  hidden boolean not null default false,
  reply_count int not null default 0,
  love_count int not null default 0,
  created_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now()
);
create index forum_posts_topic on public.forum_posts (topic, last_activity_at desc);

create table public.forum_replies (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.forum_posts (id) on delete cascade,
  author_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index forum_replies_post on public.forum_replies (post_id, created_at);

create table public.forum_love (
  post_id uuid not null references public.forum_posts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (post_id, user_id)
);

create table public.forum_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.forum_posts (id) on delete cascade,
  reply_id uuid references public.forum_replies (id) on delete cascade,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 300),
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  check ((post_id is null) <> (reply_id is null))
);
create unique index forum_reports_once_post on public.forum_reports (reporter_id, post_id) where post_id is not null;
create unique index forum_reports_once_reply on public.forum_reports (reporter_id, reply_id) where reply_id is not null;

create table public.forum_blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- ---------- helpers ----------

create or replace function public.forum_is_mod() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from forum_moderators where user_id = auth.uid())
$$;

create or replace function public.forum_has_access() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    (select open_to_all from forum_settings where id = 1)
    or exists (select 1 from forum_access where user_id = auth.uid())
    or exists (select 1 from forum_moderators where user_id = auth.uid())
  )
$$;

create or replace function public.forum_active() returns boolean
language sql stable security definer set search_path = public as $$
  select public.forum_has_access() and exists (
    select 1 from forum_profiles where user_id = auth.uid() and not banned
  )
$$;

create or replace function public.forum_is_supporter() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from forum_profiles where user_id = auth.uid() and role = 'supporter')
$$;

create or replace function public.forum_blocked(author uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from forum_blocks where blocker_id = auth.uid() and blocked_id = author)
$$;

-- Can the signed-in person see posts in this topic (and this post)?
create or replace function public.forum_can_see_post(p_topic text, p_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_topic <> 'partners'
    or public.forum_is_supporter()
    or (public.forum_is_mod() and exists (
      select 1 from forum_reports r
      left join forum_replies rp on rp.id = r.reply_id
      where r.post_id = p_id or rp.post_id = p_id
    ))
$$;

-- Very offensive words and phrases are refused (App Store requires a filter).
create or replace function public.forum_check_text(t text) returns void
language plpgsql immutable as $$
begin
  if t ~* '(\mcunts?\M|\mn[i1]gg(er|a)s?\M|\mf[a@]gg?[o0]ts?\M|\mretards?\M|\mspastics?\M|\mpaki\M|\mtrann(y|ies)\M|\mkys\M|kill\s+yourself|go\s+die)'
  then
    raise exception 'Please rephrase that. Some words aren''t allowed in the community.';
  end if;
end $$;

-- ---------- triggers ----------

create or replace function public.forum_before_post() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.forum_active() then raise exception 'Please set up your forum nickname first.'; end if;
  new.author_id := auth.uid();
  new.hidden := false; new.reply_count := 0; new.love_count := 0;
  new.created_at := now(); new.last_activity_at := now();
  if new.topic = 'partners' and not public.forum_is_supporter() then
    raise exception 'Partners'' corner is just for partners and supporters.';
  end if;
  perform public.forum_check_text(new.title);
  perform public.forum_check_text(new.body);
  return new;
end $$;
create trigger forum_posts_before before insert on public.forum_posts
  for each row execute function public.forum_before_post();

create or replace function public.forum_before_reply() returns trigger
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if not public.forum_active() then raise exception 'Please set up your forum nickname first.'; end if;
  select topic into t from forum_posts where id = new.post_id and not hidden;
  if t is null then raise exception 'That post is no longer available.'; end if;
  if t = 'partners' and not public.forum_is_supporter() then
    raise exception 'Partners'' corner is just for partners and supporters.';
  end if;
  new.author_id := auth.uid(); new.hidden := false; new.created_at := now();
  perform public.forum_check_text(new.body);
  return new;
end $$;
create trigger forum_replies_before before insert on public.forum_replies
  for each row execute function public.forum_before_reply();

create or replace function public.forum_reply_counts() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update forum_posts set reply_count = reply_count + 1, last_activity_at = now() where id = new.post_id;
  elsif tg_op = 'DELETE' then
    update forum_posts set reply_count = greatest(reply_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end $$;
create trigger forum_replies_count after insert or delete on public.forum_replies
  for each row execute function public.forum_reply_counts();

create or replace function public.forum_love_counts() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update forum_posts set love_count = love_count + 1 where id = new.post_id;
  else
    update forum_posts set love_count = greatest(love_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end $$;
create trigger forum_love_count after insert or delete on public.forum_love
  for each row execute function public.forum_love_counts();

create or replace function public.forum_profile_before() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if not public.forum_has_access() then raise exception 'The forum isn''t open yet.'; end if;
    new.user_id := auth.uid(); new.banned := false; new.accepted_guidelines_at := now();
  elsif not public.forum_is_mod() then
    new.banned := old.banned; new.user_id := old.user_id; new.role := old.role;
  end if;
  new.nickname := btrim(new.nickname);
  perform public.forum_check_text(new.nickname);
  return new;
end $$;
create trigger forum_profiles_before before insert or update on public.forum_profiles
  for each row execute function public.forum_profile_before();

-- Three different people reporting something hides it until a moderator looks.
create or replace function public.forum_after_report() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.post_id is not null and (select count(*) from forum_reports where post_id = new.post_id and not resolved) >= 3 then
    update forum_posts set hidden = true where id = new.post_id;
  end if;
  if new.reply_id is not null and (select count(*) from forum_reports where reply_id = new.reply_id and not resolved) >= 3 then
    update forum_replies set hidden = true where id = new.reply_id;
  end if;
  return null;
end $$;
create trigger forum_reports_after after insert on public.forum_reports
  for each row execute function public.forum_after_report();

-- ---------- row level security ----------

alter table public.forum_settings enable row level security;
alter table public.forum_access enable row level security;
alter table public.forum_moderators enable row level security;
alter table public.forum_profiles enable row level security;
alter table public.forum_posts enable row level security;
alter table public.forum_replies enable row level security;
alter table public.forum_love enable row level security;
alter table public.forum_reports enable row level security;
alter table public.forum_blocks enable row level security;

create policy "anyone signed in reads settings" on public.forum_settings for select using (auth.uid() is not null);
create policy "see own access" on public.forum_access for select using (user_id = auth.uid() or public.forum_is_mod());
create policy "see own moderator row" on public.forum_moderators for select using (user_id = auth.uid());

create policy "forum members see nicknames" on public.forum_profiles for select using (public.forum_has_access());
create policy "create own nickname" on public.forum_profiles for insert with check (user_id = auth.uid());
create policy "change own nickname, mods ban" on public.forum_profiles for update
  using (user_id = auth.uid() or public.forum_is_mod()) with check (user_id = auth.uid() or public.forum_is_mod());

create policy "read posts" on public.forum_posts for select using (
  public.forum_active()
  and public.forum_can_see_post(topic, id)
  and (not hidden or author_id = auth.uid() or public.forum_is_mod())
  and not public.forum_blocked(author_id)
);
create policy "write posts" on public.forum_posts for insert with check (public.forum_active());
create policy "mods hide posts" on public.forum_posts for update using (public.forum_is_mod()) with check (public.forum_is_mod());
create policy "delete own posts" on public.forum_posts for delete using (author_id = auth.uid() or public.forum_is_mod());

create policy "read replies" on public.forum_replies for select using (
  public.forum_active()
  and exists (select 1 from forum_posts p where p.id = post_id and public.forum_can_see_post(p.topic, p.id))
  and (not hidden or author_id = auth.uid() or public.forum_is_mod())
  and not public.forum_blocked(author_id)
);
create policy "write replies" on public.forum_replies for insert with check (public.forum_active());
create policy "mods hide replies" on public.forum_replies for update using (public.forum_is_mod()) with check (public.forum_is_mod());
create policy "delete own replies" on public.forum_replies for delete using (author_id = auth.uid() or public.forum_is_mod());

create policy "see love" on public.forum_love for select using (public.forum_active());
create policy "send love" on public.forum_love for insert with check (user_id = auth.uid() and public.forum_active());
create policy "take back love" on public.forum_love for delete using (user_id = auth.uid());

create policy "report" on public.forum_reports for insert with check (reporter_id = auth.uid() and public.forum_active());
create policy "mods see reports" on public.forum_reports for select using (public.forum_is_mod() or reporter_id = auth.uid());
create policy "mods resolve reports" on public.forum_reports for update using (public.forum_is_mod()) with check (public.forum_is_mod());

create policy "own blocks" on public.forum_blocks for select using (blocker_id = auth.uid());
create policy "block" on public.forum_blocks for insert with check (blocker_id = auth.uid());
create policy "unblock" on public.forum_blocks for delete using (blocker_id = auth.uid());
