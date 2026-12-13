-- Moderators can read every Partners' corner post, not only reported ones.
-- Posting and replying there is still only for partners and supporters
-- (the insert triggers are unchanged). The app tells supporters this.
create or replace function public.forum_can_see_post(p_topic text, p_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_topic <> 'partners'
    or public.forum_is_supporter()
    or public.forum_is_mod()
$$;
