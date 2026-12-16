-- The website waiting list is now a short pop-up (first name and email only),
-- so "Which fits you best?" is no longer asked. Older sign-ups keep their answer.
alter table public.tester_requests alter column role drop not null;
