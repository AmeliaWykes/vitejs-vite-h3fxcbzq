-- Tester requests: remember when the "you're on the waiting list" email was sent.

alter table public.tester_requests add column if not exists waitlisted_at timestamptz;
grant update (waitlisted_at) on public.tester_requests to authenticated;
