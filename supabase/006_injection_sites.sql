-- Injection site log belongs with Medication for sharing.
create or replace function public.key_section(k text) returns text
language sql immutable as $$
  select case
    when k = 'ivf-appointments' then 'appointments'
    when k in ('ivf-medications', 'ivf-dose-history', 'ivf-injection-sites') then 'medication'
    when k in ('ivf-key-date', 'ivf-test-date') then 'countdown'
    when k in ('ivf-cycle-logs', 'ivf-period-ranges', 'ivf-symptom-logs') then 'cycle'
    when k = 'ivf-results' then 'results'
    when k = 'ivf-embryo-bank' then 'embryos'
    when k = 'ivf-expenses' then 'expenses'
    when k in ('ivf-profile', 'ivf-stage-checklist') then 'journey'
    when k = 'ivf-saved-recipes' then 'recipes'
    when k in ('ivf-partner-note', 'ivf-partner-note-date') then 'notes'
    else 'private'
  end
$$;
