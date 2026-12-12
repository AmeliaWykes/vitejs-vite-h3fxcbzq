-- 022: Feedback from people using the app: anything at any time, plus short
-- question sets on day 3 and day 14. Each person can send and read their own;
-- moderators can read and delete all of it. Deleting an account deletes its feedback.
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('general', 'day3', 'day14')),
  topic text check (char_length(topic) <= 40),
  answers jsonb not null check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) < 20000),
  role text check (role in ('owner', 'supporter')),
  app_build text check (char_length(app_build) <= 40),
  created_at timestamptz not null default now()
);
create index feedback_created on public.feedback (created_at desc);

alter table public.feedback enable row level security;

create policy "feedback: send your own" on public.feedback for insert to authenticated
  with check (user_id = auth.uid());
create policy "feedback: read your own, moderators read all" on public.feedback for select to authenticated
  using (user_id = auth.uid() or public.forum_is_mod());
create policy "feedback: moderators delete" on public.feedback for delete to authenticated
  using (public.forum_is_mod());

grant select, insert, delete on public.feedback to authenticated;

-- No more than 20 a day from one person, to stop accidental floods.
create or replace function public.feedback_limit() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if (select count(*) from public.feedback where user_id = new.user_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Thanks! That''s a lot of feedback for one day. Please try again tomorrow.';
  end if;
  return new;
end
$$;
create trigger feedback_limit before insert on public.feedback for each row execute function public.feedback_limit();
