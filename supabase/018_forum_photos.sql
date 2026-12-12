-- 018: One photo per forum post, checked by a moderator before anyone else sees it.
--
-- Photos live in a private storage bucket, "forum-photos", in a folder named after
-- the person who uploaded them. A new post's photo starts as "pending": only the
-- author and moderators can see it. A moderator then approves it (everyone who can
-- see the post can see the photo, shown blurred with a warning) or declines it (the
-- file is deleted and the author is told).

alter table public.forum_posts
  add column if not exists photo_path text,
  add column if not exists photo_status text check (photo_status in ('pending', 'approved', 'declined'));

create index if not exists forum_posts_pending_photos on public.forum_posts (created_at) where photo_status = 'pending';

-- ---------- storage ----------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('forum-photos', 'forum-photos', false, 5242880, array['image/jpeg'])
on conflict (id) do nothing;

create policy "forum photos: upload to own folder" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'forum-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.forum_active()
    and not public.forum_paused_for_me()
  );

create policy "forum photos: author, moderators, or approved" on storage.objects for select to authenticated
  using (
    bucket_id = 'forum-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.forum_is_mod()
      -- Uses the forum_posts read rules, so blocked members, Partners' corner and
      -- hidden posts stay private for photos too.
      or exists (select 1 from public.forum_posts p where p.photo_path = objects.name and p.photo_status = 'approved')
    )
  );

create policy "forum photos: author or moderators delete" on storage.objects for delete to authenticated
  using (
    bucket_id = 'forum-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.forum_is_mod())
  );

-- ---------- posts ----------

-- Every new photo waits for a moderator, and must be the author's own upload.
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
  if new.photo_path is not null then
    if split_part(new.photo_path, '/', 1) <> auth.uid()::text
       or not exists (select 1 from storage.objects where bucket_id = 'forum-photos' and name = new.photo_path) then
      raise exception 'That photo didn''t upload properly. Please try adding it again.';
    end if;
    new.photo_status := 'pending';
  else
    new.photo_status := null;
  end if;
  return new;
end $$;

-- Moderators can see a Partners' corner post while its photo is waiting to be checked.
create or replace function public.forum_can_see_post(p_topic text, p_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_topic <> 'partners'
    or public.forum_is_supporter()
    or (public.forum_is_mod() and (
      exists (
        select 1 from forum_reports r
        left join forum_replies rp on rp.id = r.reply_id
        where r.post_id = p_id or rp.post_id = p_id
      )
      or exists (select 1 from forum_posts where id = p_id and photo_status = 'pending')
    ))
$$;
