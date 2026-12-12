-- 020: A supporter's own check-in, when they choose to share it, is kept with the
-- little notes: always visible to (and editable by) a linked partner. Check-ins
-- they keep to themselves never leave their phone.
create or replace function public.key_section(k text) returns text
language sql immutable set search_path = public, pg_temp as $$
  select case
    when k in ('ivf-appointments', 'ivf-clinic-questions', 'ivf-procedure-checks') then 'appointments'
    when k in ('ivf-medications', 'ivf-dose-history', 'ivf-injection-sites', 'ivf-trigger', 'ivf-med-delivery') then 'medication'
    when k in ('ivf-key-date', 'ivf-test-date', 'ivf-test-result') then 'countdown'
    when k in ('ivf-cycle-logs', 'ivf-period-ranges', 'ivf-symptom-logs', 'ivf-recovery') then 'cycle'
    when k in ('ivf-results', 'ivf-hcg-readings') then 'results'
    when k in ('ivf-embryo-bank', 'ivf-embryo-updates') then 'embryos'
    when k = 'ivf-expenses' then 'expenses'
    when k in ('ivf-profile', 'ivf-stage-checklist') then 'journey'
    when k = 'ivf-saved-recipes' then 'recipes'
    when k in ('ivf-partner-note', 'ivf-partner-note-date', 'ivf-partner-jobs', 'ivf-clinic-contacts', 'ivf-shopping-list', 'ivf-clinic-bag', 'ivf-test-day-plan', 'ivf-meal-plan', 'ivf-needs-today', 'ivf-thinking-of-you', 'ivf-checkins') then 'notes'
    else 'private'
  end
$$;
