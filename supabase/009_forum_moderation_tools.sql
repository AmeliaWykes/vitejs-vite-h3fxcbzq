-- Moderation tools: pause new posts, add/remove moderators by nickname.

alter table public.forum_settings add column if not exists posts_paused boolean not null default false;

create policy "mods change settings" on public.forum_settings for update
  using (public.forum_is_mod()) with check (public.forum_is_mod());

create or replace function public.forum_paused_for_me() returns boolean
language sql stable security definer set search_path = public as $$
  select (select posts_paused from forum_settings where id = 1) and not public.forum_is_mod()
$$;

create or replace function public.forum_before_post() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.forum_active() then raise exception 'Please set up your forum nickname first.'; end if;
  if public.forum_paused_for_me() then
    raise exception 'New posts are paused for a little while. You can still read and send love.';
  end if;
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

create or replace function public.forum_before_reply() returns trigger
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if not public.forum_active() then raise exception 'Please set up your forum nickname first.'; end if;
  if public.forum_paused_for_me() then
    raise exception 'New posts are paused for a little while. You can still read and send love.';
  end if;
  select topic into t from forum_posts where id = new.post_id and not hidden;
  if t is null then raise exception 'That post is no longer available.'; end if;
  if t = 'partners' and not public.forum_is_supporter() then
    raise exception 'Partners'' corner is just for partners and supporters.';
  end if;
  new.author_id := auth.uid(); new.hidden := false; new.created_at := now();
  perform public.forum_check_text(new.body);
  return new;
end $$;

-- Moderators (with nicknames), for moderators only.
create or replace function public.forum_list_moderators()
returns table (user_id uuid, nickname text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.forum_is_mod() then raise exception 'Only moderators can do that.'; end if;
  return query
    select m.user_id, coalesce(p.nickname, 'No nickname yet')
    from forum_moderators m left join forum_profiles p on p.user_id = m.user_id
    order by 2;
end $$;

create or replace function public.forum_add_moderator(p_nickname text) returns text
language plpgsql security definer set search_path = public as $$
declare who uuid; is_banned boolean;
begin
  if not public.forum_is_mod() then raise exception 'Only moderators can do that.'; end if;
  select user_id, banned into who, is_banned from forum_profiles where lower(btrim(nickname)) = lower(btrim(p_nickname));
  if who is null then return 'No member has that nickname. Check the spelling.'; end if;
  if is_banned then return 'That member has been removed from the forum.'; end if;
  insert into forum_moderators (user_id) values (who) on conflict do nothing;
  return null;
end $$;

create or replace function public.forum_remove_moderator(p_user uuid) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.forum_is_mod() then raise exception 'Only moderators can do that.'; end if;
  if p_user = auth.uid() then return 'You can''t remove yourself. Ask another moderator.'; end if;
  delete from forum_moderators where user_id = p_user;
  return null;
end $$;

revoke execute on function public.forum_list_moderators() from anon;
revoke execute on function public.forum_add_moderator(text) from anon;
revoke execute on function public.forum_remove_moderator(uuid) from anon;
