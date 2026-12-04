import { getSyncState } from '../lib/sync';
import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from 'react';

const MEDICATION_STORAGE_KEY = 'ivf-medications';
const DOSE_HISTORY_STORAGE_KEY = 'ivf-dose-history';
const DOSE_HISTORY_EVENT = 'ivf-dose-history-updated';

type DoseStatus = 'taken' | 'skipped';
type DoseHistoryEntry = {
  status: DoseStatus;
  updatedAt?: string;
  stockDeducted?: number;
  by?: { id: string; name: string };
};

type DoseHistory = Record<string, DoseHistoryEntry>;

type MedicationRecord = Record<string, unknown>;

export type NextMedicationDose = {
  medicationId: string;
  occurrenceKey: string;
  name: string;
  dose: string;
  route: string;
  date: string;
  time: string;
  scheduledAt: Date;
};

type LastAction = {
  occurrenceKey: string;
  status: DoseStatus;
  medicationName: string;
  medicationId: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function parseLocalDate(dateString: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);

  const date = new Date(year, month, day, 12, 0, 0, 0);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function addDays(date: Date, amount: number): Date {
  const result = new Date(date);
  result.setHours(12, 0, 0, 0);
  result.setDate(result.getDate() + amount);
  return result;
}

function differenceInCalendarDays(later: Date, earlier: Date): number {
  const laterDate = new Date(
    later.getFullYear(),
    later.getMonth(),
    later.getDate(),
    12,
  );

  const earlierDate = new Date(
    earlier.getFullYear(),
    earlier.getMonth(),
    earlier.getDate(),
    12,
  );

  return Math.round(
    (laterDate.getTime() - earlierDate.getTime()) / (24 * 60 * 60 * 1000),
  );
}

function createScheduledDate(dateString: string, time: string): Date | null {
  const date = parseLocalDate(dateString);
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);

  if (!date || !match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  date.setHours(hours, minutes, 0, 0);
  return date;
}

function normalizeTime(value: unknown): string | null {
  if (typeof value !== 'string') return null;

  const trimmed = value.trim();
  const match = /^(\d{1,2}):(\d{2})/.exec(trimmed);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(
    2,
    '0',
  )}`;
}

function normalizeTimes(value: unknown): string[] {
  const values = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(',')
      : [];

  const times = values
    .map(normalizeTime)
    .filter((time): time is string => time !== null);

  return [...new Set(times)].sort();
}

function readMedicationArray(value: unknown): MedicationRecord[] {
  if (Array.isArray(value)) {
    return value.filter(isRecord);
  }

  if (isRecord(value) && Array.isArray(value.medications)) {
    return value.medications.filter(isRecord);
  }

  return [];
}
function getNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function saveMedications(medications: MedicationRecord[]): void {
  localStorage.setItem(MEDICATION_STORAGE_KEY, JSON.stringify(medications));
}

function findMedicationById(
  medications: MedicationRecord[],
  medicationId: string,
): MedicationRecord | null {
  for (let index = 0; index < medications.length; index += 1) {
    const medication = medications[index];
    const schedule = getSchedule(medication);
    if (getMedicationId(medication, schedule, index) === medicationId) {
      return medication;
    }
  }
  return null;
}

function deductMedicationStock(medicationId: string): number | null {
  const medications = loadMedications();
  const medication = findMedicationById(medications, medicationId);
  if (!medication || medication.stockTrackingEnabled !== true) return null;

  const currentQuantity = getNumber(medication.stockQuantity);
  const usedPerDose = getNumber(medication.stockUsedPerDose);

  if (currentQuantity === null || usedPerDose === null || usedPerDose <= 0) {
    return null;
  }

  const nextQuantity = Math.max(0, currentQuantity - usedPerDose);
  const actualDeducted = currentQuantity - nextQuantity;

  medication.stockQuantity = nextQuantity;
  saveMedications(medications);

  return actualDeducted;
}

function restoreMedicationStock(medicationId: string, amount: number): void {
  const medications = loadMedications();
  const medication = findMedicationById(medications, medicationId);
  if (!medication) return;

  const currentQuantity = getNumber(medication.stockQuantity) ?? 0;
  medication.stockQuantity = currentQuantity + amount;
  saveMedications(medications);
}
function loadMedications(): MedicationRecord[] {
  try {
    const saved = localStorage.getItem(MEDICATION_STORAGE_KEY);
    if (!saved) return [];

    return readMedicationArray(JSON.parse(saved));
  } catch {
    return [];
  }
}

function normalizeHistoryEntry(value: unknown): DoseHistoryEntry | null {
  if (value === 'taken' || value === 'skipped') {
    return { status: value };
  }

  if (
    isRecord(value) &&
    (value.status === 'taken' || value.status === 'skipped')
  ) {
    return {
      status: value.status,
      updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : undefined,
      stockDeducted:
        typeof value.stockDeducted === 'number' && Number.isFinite(value.stockDeducted)
          ? value.stockDeducted
          : undefined,
      ...(isRecord(value.by) && typeof value.by.id === 'string'
        ? { by: { id: value.by.id, name: typeof value.by.name === 'string' ? value.by.name : '' } }
        : {}),
    };
  }

  return null;
}

function parseDoseHistory(value: unknown): DoseHistory {
  const history: DoseHistory = {};

  if (Array.isArray(value)) {
    value.forEach((entry) => {
      if (!isRecord(entry) || typeof entry.occurrenceKey !== 'string') return;

      const normalized = normalizeHistoryEntry(entry);
      if (normalized) history[entry.occurrenceKey] = normalized;
    });

    return history;
  }

  if (!isRecord(value)) return history;

  Object.entries(value).forEach(([occurrenceKey, entry]) => {
    const normalized = normalizeHistoryEntry(entry);
    if (normalized) history[occurrenceKey] = normalized;
  });

  return history;
}

function loadDoseHistory(): DoseHistory {
  try {
    const saved = localStorage.getItem(DOSE_HISTORY_STORAGE_KEY);
    if (!saved) return {};
    return parseDoseHistory(JSON.parse(saved));
  } catch {
    return {};
  }
}

function saveDoseHistory(history: DoseHistory): void {
  localStorage.setItem(DOSE_HISTORY_STORAGE_KEY, JSON.stringify(history));
  window.dispatchEvent(new Event(DOSE_HISTORY_EVENT));
}

function getString(
  medication: MedicationRecord,
  schedule: Record<string, unknown>,
  ...keys: string[]
): string {
  for (const key of keys) {
    const scheduleValue = schedule[key];

    if (typeof scheduleValue === 'string' && scheduleValue.trim().length > 0) {
      return scheduleValue.trim();
    }

    const medicationValue = medication[key];

    if (typeof medicationValue === 'string' && medicationValue.trim().length > 0) {
      return medicationValue.trim();
    }
  }

  return '';
}

function getSchedule(medication: MedicationRecord): Record<string, unknown> {
  return isRecord(medication.schedule) ? medication.schedule : {};
}

function getMedicationId(
  medication: MedicationRecord,
  schedule: Record<string, unknown>,
  index: number,
): string {
  return getString(medication, schedule, 'id') || `medication-${index}`;
}

function getMedicationTimes(
  medication: MedicationRecord,
  schedule: Record<string, unknown>,
  frequency: string,
): string[] {
  const possibleValues = [
    schedule.times,
    medication.times,
    schedule.time,
    medication.time,
  ];

  for (const value of possibleValues) {
    const times = normalizeTimes(value);
    if (times.length > 0) return times;
  }

  const normalizedFrequency = frequency.toLowerCase();

  if (normalizedFrequency.includes('twice')) {
    return ['08:00', '20:00'];
  }

  if (normalizedFrequency.includes('three times')) {
    return ['08:00', '14:00', '20:00'];
  }

  return ['20:00'];
}

function occursOnDate(
  frequency: string,
  startDate: Date,
  candidateDate: Date,
): boolean {
  const daysSinceStart = differenceInCalendarDays(candidateDate, startDate);
  if (daysSinceStart < 0) return false;

  const normalized = frequency.toLowerCase();

  if (
    normalized.includes('one-time') ||
    normalized.includes('one time') ||
    normalized.includes('once only')
  ) {
    return daysSinceStart === 0;
  }

  if (normalized.includes('every other')) return daysSinceStart % 2 === 0;
  if (normalized.includes('every third')) return daysSinceStart % 3 === 0;
  if (normalized.includes('every fourth')) return daysSinceStart % 4 === 0;
  if (normalized.includes('weekly')) return daysSinceStart % 7 === 0;

  return true;
}

/**
 * IMPORTANT:
 * - Excludes BOTH "taken" and "skipped" occurrences so the UI advances.
 */
export function findNextMedicationDose(
  medications: MedicationRecord[] = loadMedications(),
  history: DoseHistory = loadDoseHistory(),
  now: Date = new Date(),
): NextMedicationDose | null {
  const today = new Date(now);
  today.setHours(12, 0, 0, 0);

  const todayString = getLocalDateString(today);
  const occurrences: NextMedicationDose[] = [];

  medications.forEach((medication, medicationIndex) => {
    const schedule = getSchedule(medication);

    const medicationId = getMedicationId(medication, schedule, medicationIndex);

    const name =
      getString(medication, schedule, 'name', 'medicationName') || 'Medication';

    const dose = getString(medication, schedule, 'dose', 'exactDose');

    const route = getString(medication, schedule, 'route', 'administrationRoute');

    const legacySchedule = typeof medication.schedule === 'string' ? medication.schedule : '';

    const frequency =
      getString(medication, schedule, 'frequency') || legacySchedule || 'Once daily';

    const startDateString = getString(medication, schedule, 'startDate') || todayString;

    const endDateString = getString(medication, schedule, 'endDate');

    const startDate = parseLocalDate(startDateString);
    if (!startDate) return;

    const endDate = endDateString ? parseLocalDate(endDateString) : null;

    const times = getMedicationTimes(medication, schedule, frequency);

    for (let dayOffset = 0; dayOffset <= 30; dayOffset += 1) {
      const candidateDate = addDays(today, dayOffset);
      const candidateDateString = getLocalDateString(candidateDate);

      if (candidateDate < startDate) continue;
      if (endDate && candidateDate > endDate) continue;
      if (!occursOnDate(frequency, startDate, candidateDate)) continue;

      for (const time of times) {
        const scheduledAt = createScheduledDate(candidateDateString, time);
        if (!scheduledAt) continue;

        const occurrenceKey = `${medicationId}|${candidateDateString}|${time}`;

        // ⬇️ Exclude completed occurrences so the next one shows immediately.
        if (history[occurrenceKey]?.status === 'taken') continue;
        if (history[occurrenceKey]?.status === 'skipped') continue;

        occurrences.push({
          medicationId,
          occurrenceKey,
          name,
          dose,
          route,
          date: candidateDateString,
          time,
          scheduledAt,
        });
      }
    }
  });

  occurrences.sort(
    (a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime(),
  );

  // Prefer the next future (or now) dose.
  const nowTime = now.getTime();
  const next = occurrences.find((o) => o.scheduledAt.getTime() >= nowTime);

  if (next) return next;

  // Otherwise show the latest earlier dose scheduled for today (if any).
  const todayOccurrences = occurrences.filter((o) => o.date === todayString);
  return todayOccurrences.at(-1) ?? null;
}

export { DOSE_HISTORY_EVENT, getLocalDateString };

export type DayDose = NextMedicationDose & { status: DoseStatus | null };

/** Every scheduled dose on one day, with whether it has been taken or skipped. */
export function getDosesForDate(
  dateString: string,
  medications: MedicationRecord[] = loadMedications(),
  history: DoseHistory = loadDoseHistory(),
): DayDose[] {
  const candidateDate = parseLocalDate(dateString);
  if (!candidateDate) return [];
  const doses: DayDose[] = [];

  medications.forEach((medication, medicationIndex) => {
    const schedule = getSchedule(medication);
    const medicationId = getMedicationId(medication, schedule, medicationIndex);
    const name = getString(medication, schedule, 'name', 'medicationName') || 'Medication';
    const dose = getString(medication, schedule, 'dose', 'exactDose');
    const route = getString(medication, schedule, 'route', 'administrationRoute');
    const legacySchedule = typeof medication.schedule === 'string' ? medication.schedule : '';
    const frequency = getString(medication, schedule, 'frequency') || legacySchedule || 'Once daily';
    const startDate = parseLocalDate(getString(medication, schedule, 'startDate') || dateString);
    if (!startDate) return;
    const endDateString = getString(medication, schedule, 'endDate');
    const endDate = endDateString ? parseLocalDate(endDateString) : null;

    if (candidateDate < startDate) return;
    if (endDate && candidateDate > endDate) return;
    if (!occursOnDate(frequency, startDate, candidateDate)) return;

    for (const time of getMedicationTimes(medication, schedule, frequency)) {
      const scheduledAt = createScheduledDate(dateString, time);
      if (!scheduledAt) continue;
      const occurrenceKey = `${medicationId}|${dateString}|${time}`;
      doses.push({
        medicationId,
        occurrenceKey,
        name,
        dose,
        route,
        date: dateString,
        time,
        scheduledAt,
        status: history[occurrenceKey]?.status ?? null,
      });
    }
  });

  return doses.sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
}

/** Mark a dose as taken or skipped (or clear it with null), keeping stock counts in step. */
export function setDoseStatus(
  dose: { medicationId: string; occurrenceKey: string },
  status: DoseStatus | null,
): void {
  const history = loadDoseHistory();
  const existing = history[dose.occurrenceKey];

  if (existing?.status === 'taken' && typeof existing.stockDeducted === 'number') {
    restoreMedicationStock(dose.medicationId, existing.stockDeducted);
  }

  if (status === null) {
    delete history[dose.occurrenceKey];
  } else {
    let stockDeducted: number | undefined;
    if (status === 'taken') {
      const deducted = deductMedicationStock(dose.medicationId);
      if (deducted !== null) stockDeducted = deducted;
    }
    history[dose.occurrenceKey] = {
      status,
      updatedAt: new Date().toISOString(),
      ...(stockDeducted !== undefined ? { stockDeducted } : {}),
    };
  }

  saveDoseHistory(history);
}

function getTimingLabel(dose: NextMedicationDose, now: Date): string {
  const differenceMinutes =
    (dose.scheduledAt.getTime() - now.getTime()) / (60 * 1000);
  if (differenceMinutes < -10) return 'Overdue';
  if (differenceMinutes <= 10) return 'Due now';
  if (differenceMinutes <= 60) return 'Due soon';
  return 'Next dose';
}

function getDateLabel(dateString: string, now: Date): string {
  const date = parseLocalDate(dateString);
  if (!date) return dateString;

  const today = new Date(now);
  today.setHours(12, 0, 0, 0);
  const tomorrow = addDays(today, 1);

  if (dateString === getLocalDateString(today)) return 'Today';
  if (dateString === getLocalDateString(tomorrow)) return 'Tomorrow';

  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(date);
}

function stopPointerEvent(event: PointerEvent<HTMLElement>): void {
  event.stopPropagation();
}



type HomeMedicationSummaryProps = {
  /**
   * Callback from parent (same pattern as BottomNav).
   * When provided, the Home screen shows a "Calendar" button that navigates.
   */
  onNavigate?: (page: 'calendar') => void;
};

export default function HomeMedicationSummary({
  onNavigate: _onNavigate,
}: HomeMedicationSummaryProps) {
  const [revision, setRevision] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [lastAction, setLastAction] = useState<LastAction | null>(null);
  const nextDose = useMemo(() => {
    return findNextMedicationDose(loadMedications(), loadDoseHistory(), now);
  }, [revision, now]);

  useEffect(() => {
    const refresh = () => {
      setNow(new Date());
      setRevision((current) => current + 1);
    };

    const interval = window.setInterval(refresh, 30_000);
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener(DOSE_HISTORY_EVENT, refresh);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener(DOSE_HISTORY_EVENT, refresh);
    };
  }, []);

  function updateDoseStatus(
    event: MouseEvent<HTMLButtonElement>,
    status: DoseStatus,
  ): void {
    event.preventDefault();
    event.stopPropagation();
  
    if (!nextDose) return;
  
    const history = loadDoseHistory();
  
    let stockDeducted: number | undefined;
    if (status === 'taken') {
      const deducted = deductMedicationStock(nextDose.medicationId);
      if (deducted !== null) stockDeducted = deducted;
    }
  
    const sync = getSyncState();
    history[nextDose.occurrenceKey] = {
      status,
      updatedAt: new Date().toISOString(),
      ...(stockDeducted !== undefined ? { stockDeducted } : {}),
      ...(sync.session ? { by: { id: sync.session.user.id, name: sync.myName || 'Someone' } } : {}),
    };
  
    saveDoseHistory(history);
  
    setLastAction({
      occurrenceKey: nextDose.occurrenceKey,
      status,
      medicationName: nextDose.name,
      medicationId: nextDose.medicationId,
    });
  
    setNow(new Date());
    setRevision((current) => current + 1);
  }

  function undoLastAction(event: MouseEvent<HTMLButtonElement>): void {
    event.preventDefault();
    event.stopPropagation();
  
    if (!lastAction) return;
  
    const history = loadDoseHistory();
    const entry = history[lastAction.occurrenceKey];
  
    if (
      lastAction.status === 'taken' &&
      entry &&
      typeof entry.stockDeducted === 'number'
    ) {
      restoreMedicationStock(lastAction.medicationId, entry.stockDeducted);
    }
  
    delete history[lastAction.occurrenceKey];
  
    saveDoseHistory(history);
  
    setLastAction(null);
    setNow(new Date());
    setRevision((current) => current + 1);
  }

  const timing = nextDose ? getTimingLabel(nextDose, now) : "";
  const timingTone =
    timing === "Overdue"
      ? { bg: "#fbeff0", ink: "#9a5560" }
      : timing === "Due now" || timing === "Due soon"
        ? { bg: "#fbf1dc", ink: "#9f6d47" }
        : { bg: "#eef0e3", ink: "#4f5a2f" };
  const timeParts = nextDose
    ? (() => {
        const h = nextDose.scheduledAt.getHours();
        const mi = String(nextDose.scheduledAt.getMinutes()).padStart(2, "0");
        return { main: `${h % 12 === 0 ? 12 : h % 12}:${mi}`, ampm: h >= 12 ? "pm" : "am" };
      })()
    : null;

  const pill = (primary: boolean): CSSProperties => ({
    flex: 1,
    padding: "9px 12px",
    borderRadius: 999,
    border: primary ? "none" : "1px solid rgba(125,129,93,0.3)",
    background: primary ? "#33291f" : "#fffdf9",
    color: primary ? "#fbf8f2" : "#33291f",
    fontFamily: "inherit",
    fontSize: 13.5,
    fontWeight: 700,
    cursor: "pointer",
  });

  return (
    <div style={{ width: "100%", color: "#33291f" }}>
      {nextDose && timeParts ? (
        <>
          <p style={{ margin: 0, fontFamily: "'DM Serif Text', Georgia, serif", fontSize: "1.3rem", fontWeight: 600, lineHeight: 1.25, color: "#33291f" }}>
            {nextDose.name}
          </p>
          {(nextDose.dose || nextDose.route) && (
            <p style={{ margin: "3px 0 0", fontSize: "0.9rem", color: "#766858" }}>
              {[nextDose.dose, nextDose.route].filter(Boolean).join(" · ")}
            </p>
          )}

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 12 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 12px", borderRadius: 999, background: "#f8f4ec", color: "#33291f", fontSize: "0.82rem", fontWeight: 800 }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#7d815d" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7.5V12l3 2" />
              </svg>
              {timeParts.main}{timeParts.ampm} · {getDateLabel(nextDose.date, now)}
            </span>
            {timing !== "Next dose" && (
              <span style={{ padding: "5px 12px", borderRadius: 999, background: timingTone.bg, color: timingTone.ink, fontSize: "0.82rem", fontWeight: 800 }}>
                {timing}
              </span>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 14 }}>
            <button type="button" onPointerDown={stopPointerEvent} onClick={(event) => updateDoseStatus(event, "taken")} style={{ ...pill(true), flex: "0 0 auto", padding: "10px 20px", background: "#6c7150" }}>
              ✓ Mark as taken
            </button>
            <button
              type="button"
              onPointerDown={stopPointerEvent}
              onClick={(event) => updateDoseStatus(event, "skipped")}
              style={{ border: "none", background: "none", padding: 0, fontFamily: "inherit", fontSize: "0.88rem", fontWeight: 700, color: "#776a5a", cursor: "pointer" }}
            >
              Skip
            </button>
          </div>

          {lastAction && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                marginTop: 10,
                padding: "8px 12px",
                borderRadius: 14,
                background: "#f8f4ec",
              }}
            >
              <p style={{ margin: 0, fontSize: "0.82rem", color: "#4a3f33" }}>
                {lastAction.status === "taken" ? `${lastAction.medicationName} taken ✓` : `${lastAction.medicationName} skipped`}
              </p>
              <button
                type="button"
                onPointerDown={stopPointerEvent}
                onClick={undoLastAction}
                style={{ border: "none", background: "none", padding: 0, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 800, color: "#6c7150", cursor: "pointer" }}
              >
                Undo
              </button>
            </div>
          )}
        </>
      ) : (
        <div>
          <p style={{ margin: 0, fontFamily: "'DM Serif Text', Georgia, serif", fontSize: "1.1rem", fontWeight: 600 }}>No doses scheduled</p>
          <p style={{ margin: "6px 0 0", fontSize: "0.9rem", lineHeight: 1.5, color: "#766858" }}>
            Add your medication schedule and your next dose will show here.
          </p>
        </div>
      )}
    </div>
  );

}