-- Trigger injection time shares with Medication; test day result with the countdown;
-- clinic phone numbers are always visible to a linked partner (like the partner note).
create or replace function public.key_section(k text) returns text
language sql immutable set search_path = public, pg_temp as $$
  select case
    when k in ('ivf-appointments', 'ivf-clinic-questions', 'ivf-procedure-checks') then 'appointments'
    when k in ('ivf-medications', 'ivf-dose-history', 'ivf-injection-sites', 'ivf-trigger') then 'medication'
    when k in ('ivf-key-date', 'ivf-test-date', 'ivf-test-result') then 'countdown'
    when k in ('ivf-cycle-logs', 'ivf-period-ranges', 'ivf-symptom-logs') then 'cycle'
    when k in ('ivf-results', 'ivf-hcg-readings') then 'results'
    when k in ('ivf-embryo-bank', 'ivf-embryo-updates') then 'embryos'
    when k = 'ivf-expenses' then 'expenses'
    when k in ('ivf-profile', 'ivf-stage-checklist') then 'journey'
    when k = 'ivf-saved-recipes' then 'recipes'
    when k in ('ivf-partner-note', 'ivf-partner-note-date', 'ivf-partner-jobs', 'ivf-clinic-contacts') then 'notes'
    else 'private'
  end
$$;
