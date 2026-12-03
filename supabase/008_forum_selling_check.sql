-- Hold posts/replies that look like buying, selling or swapping medicines,
-- eggs, sperm, embryos or surrogacy, and send them to the moderator.
alter table public.forum_reports alter column reporter_id drop not null; -- null = automatic check

create or replace function public.forum_looks_like_selling(t text) returns boolean
language sql immutable as $$
  select t ~* '(\msell|\mselling|\msold\M|for sale|\mswap|\mbuy\M|\mbuying|\mspare\M|leftover|left over|\mgoing cheap|£\s?[0-9]|\mcan pay|\mwill pay|\mpay you|\mpayment|\mcash\M|\mprice)'
     and t ~* '(gonal|menopur|meriofert|cetrotide|cetrorelix|fyremadel|orgalutran|ganirelix|puregon|rekovelle|ovaleap|bemfola|pergoveris|elonva|luveris|ovitrelle|pregnyl|gonasi|suprecur|synarel|decapeptyl|gonapeptyl|prostap|progynova|cyclogest|utrogestan|crinone|lubion|gestone|clexane|inhixa|letrozole|clomid|progesterone|estradiol|oestrogen|\mmeds\M|medication|medicine|injections|\mpens?\M|\meggs?\M|sperm|embryos?|surroga|\mdonors?\M)'
$$;

create or replace function public.forum_hold_selling() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'forum_posts' then
    if public.forum_looks_like_selling(new.title || ' ' || new.body) then
      update forum_posts set hidden = true where id = new.id;
      insert into forum_reports (post_id, reporter_id, reason) values (new.id, null, 'Automatic check: may be buying, selling or swapping medicines or fertility services');
    end if;
  else
    if public.forum_looks_like_selling(new.body) then
      update forum_replies set hidden = true where id = new.id;
      insert into forum_reports (reply_id, reporter_id, reason) values (new.id, null, 'Automatic check: may be buying, selling or swapping medicines or fertility services');
    end if;
  end if;
  return null;
end $$;

create trigger forum_posts_selling after insert on public.forum_posts
  for each row execute function public.forum_hold_selling();
create trigger forum_replies_selling after insert on public.forum_replies
  for each row execute function public.forum_hold_selling();
