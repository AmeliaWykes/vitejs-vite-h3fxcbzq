import { Icon } from "./Icon";
import { goToItem } from '../lib/focusItem';
import CycleTrends from './CycleTrends';
import { DailyHealthLog, bpCategory, readDayHealth } from './HealthExtras';
import { tell } from './ConfirmSheet';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { addDays, addMonths, differenceInCalendarDays, format, isSameDay, parseISO, startOfMonth, startOfWeek } from 'date-fns';

import { MiniCalendar, MiniDrop, MiniHeart, MiniMucus, MiniShield, MiniSupplement, MiniSymptom, MiniSyringe, MiniTest, MiniRise, MiniOvulation, MiniPeriodDay, PeriodDropBehind, OvulationCircleBehind, bbtRiseDates } from './LogIcons';
import { basisText, niceDay, ovulationEstimates } from '../lib/ovulation';
import { DateField, TimeField, formatTimeFriendly } from './Pickers';
import BbtTrendChart from './BbtChart';
import TestPhotoCropper, { STRIP_RATIO } from './TestPhotoCropper';
import { TestCard } from './TestCard';
import TestLineProgression from './TestLineProgression';
// @ts-ignore
import SymptomLogModal from './SymptomLogModal';

type View = 'month' | 'week' | 'day';

type Frequency =
  | 'Once daily'
  | 'Twice daily'
  | 'Three times daily'
  | 'Every other day'
  | 'Every third day'
  | 'Every fourth day'
  | 'Weekly'
  | 'One-time dose'
  | 'As directed by my clinic';

type MedicationEntry = {
  id: string;
  name: string;
  dose: string;
  route: string;
  frequency: Frequency;
  times: string[];
  startDate: string;
  endDate: string;
  timezone: string;
  notes: string;
};

type AppointmentDocument = {
  id: string;
  name: string;
  fileType: 'image' | 'pdf';
  dataUrl: string;
  uploadedAt: string;
};

type Appointment = {
  id: string;
  type: string;
  date: string;
  time: string;
  clinic: string;
  location?: string;
  notes: string;
  hcgResult?: string;
  eggsCollected?: string;
  eggsMature?: string;
  eggsFertilised?: string;
  blastocysts?: string;
  documents?: AppointmentDocument[];
  createdAt: string;
  updatedAt: string;
};

type Profile = {
  cycleDay?: string;
  cycleDaySetDate?: string;
};


function todayISO() {
  const d = new Date();
  const tzOff = d.getTimezoneOffset() * 60000;
  return new Date(Date.now() - tzOff).toISOString().slice(0, 10);
}
const formatSeverity = (severity?: string) => {
  if (!severity) return '';
  return severity.charAt(0) + severity.slice(1).toLowerCase();
};

const formatDuration = (preset?: string, otherText?: string) => {
  if (!preset) return '';
  if (preset === 'OTHER') return otherText || 'Other';

  const map: Record<string, string> = {
    LT_1H: '<1 hr',
    '1_3H': '1–3 hrs',
    '3_6H': '3–6 hrs',
    '6_24H': '6–24 hrs',
    GT_24H: '>24 hrs',
  };
  return map[preset] || '';
};

const MEDICATION_STORAGE_KEY = 'ivf-medications';
const APPOINTMENT_STORAGE_KEY = 'ivf-appointments';
const PROFILE_STORAGE_KEY = 'ivf-profile';
const APPOINTMENT_UPDATE_EVENT = 'ivf-appointments-updated';
const MOOD_EMOJIS: Record<string, string> = {
  Good: '😊',
  Calm: '😌',
  Okay: '😐',
  Low: '😔',
  Struggling: '😣',
};

/** Added: Period tracking + daily logs */
const PERIOD_RANGES_STORAGE_KEY = 'ivf-period-ranges';
const CYCLE_LOGS_STORAGE_KEY = 'ivf-cycle-logs';


const styles = {
  page: {
    maxWidth: 600,
    margin: '0 auto',
    padding: '24px 20px 0',
    color: '#443725',
  } satisfies CSSProperties,

  heading: {
    margin: 0,
    color: '#33291f',
    fontFamily: "'DM Serif Text', serif",
    fontSize: 32,
    fontWeight: 600,
    lineHeight: 1.15,
  } satisfies CSSProperties,

  intro: {
    margin: '6px 0 0',
    color: '#766858',
    fontSize: 14,
    lineHeight: 1.5,
  } satisfies CSSProperties,

  navigation: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 20,
  } satisfies CSSProperties,

  title: {
    minWidth: 0,
    flex: 1,
    color: '#443725',
    fontFamily: "'DM Serif Text', serif",
    fontSize: 16,
    fontWeight: 700,
    textAlign: 'center',
  } satisfies CSSProperties,

  navButton: {
    width: 40,
    height: 40,
    flexShrink: 0,
    display: 'grid',
    placeItems: 'center',
    border: '1px solid rgba(125,129,93,0.18)',
    borderRadius: '50%',
    background: 'rgba(255,253,249,0.9)',
    color: '#33291f',
    cursor: 'pointer',
    fontFamily: 'inherit',
    boxShadow: '0 6px 16px -10px rgba(51,41,31,0.4)',
  } satisfies CSSProperties,

  toolbar: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: 6,
    marginTop: 14,
    padding: 4,
    borderRadius: 999,
    background: 'rgba(125,129,93,0.1)',
  } satisfies CSSProperties,

  card: {
    marginTop: 14,
    padding: '10px 8px 12px',
    border: '1px solid rgba(125,129,93,0.16)',
    borderRadius: 24,
    background: 'rgba(255,253,249,0.9)',
    boxShadow: '0 8px 24px -18px rgba(51,41,31,0.35)',
  } satisfies CSSProperties,

  gridHeader: {
    display: 'grid',
    gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
    padding: '4px 0 8px',
    color: '#776a5a',
    fontSize: 11,
    fontWeight: 800,
    textAlign: 'center',
  } satisfies CSSProperties,

  dayNumber: {
    fontSize: 13,
    fontWeight: 800,
    color: '#443725',
  } satisfies CSSProperties,

  iconRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 17,
    marginTop: 7,
    color: '#443725',
  } satisfies CSSProperties,

  backdrop: {
    position: 'fixed',
    inset: 0,
    zIndex: 1500,
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'center',
    padding: 0,
    background: 'rgba(51, 41, 31, 0.38)',
  } satisfies CSSProperties,

  sheet: {
    width: '100%',
    maxWidth: 660,
    maxHeight: '82vh',
    overflowY: 'auto',
    padding: '10px 18px calc(28px + env(safe-area-inset-bottom))',
    borderRadius: '28px 28px 0 0',
    background: '#fbf8f2',
    boxShadow: '0 -16px 50px rgba(51, 41, 31, 0.18)',
  } satisfies CSSProperties,

  sheetHandle: {
    width: 42,
    height: 5,
    margin: '2px auto 16px',
    borderRadius: 999,
    background: '#cbbfad',
  } satisfies CSSProperties,

  sheetHeader: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
  } satisfies CSSProperties,

  sectionCard: {
    marginTop: 14,
    padding: 16,
    border: '1px solid rgba(125,129,93,0.16)',
    borderRadius: 20,
    background: 'rgba(255,253,249,0.95)',
  } satisfies CSSProperties,

  item: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 12,
    padding: '12px 0',
    borderTop: '1px solid #e5ddcf',
  } satisfies CSSProperties,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readMedications(): MedicationEntry[] {
  try {
    const saved = localStorage.getItem(MEDICATION_STORAGE_KEY);
    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);
    const items =
      Array.isArray(parsed)
        ? parsed
        : isRecord(parsed) && Array.isArray(parsed.medications)
          ? parsed.medications
          : [];

    return items.filter(isRecord) as MedicationEntry[];
  } catch {
    return [];
  }
}

function readAppointments(): Appointment[] {
  try {
    const saved = localStorage.getItem(APPOINTMENT_STORAGE_KEY);
    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);
    const items =
      Array.isArray(parsed)
        ? parsed
        : isRecord(parsed) && Array.isArray(parsed.appointments)
          ? parsed.appointments
          : [];

    return items.filter(isRecord) as Appointment[];
  } catch {
    return [];
  }
}

function readProfile(): Profile {
  try {
    const saved = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!saved) return {};

    const parsed: unknown = JSON.parse(saved);
    if (!isRecord(parsed)) return {};

    const cycleDay =
      typeof parsed.cycleDay === 'string'
        ? parsed.cycleDay.trim()
        : '';

    if (!cycleDay) {
      return {};
    }

    const today = format(new Date(), 'yyyy-MM-dd');

    // The profile page saves the date the cycle day was correct on as
    // cycleDaySetOn (older versions used cycleDaySetDate).
    const cycleDaySetDate =
      typeof parsed.cycleDaySetOn === 'string' && parsed.cycleDaySetOn
        ? parsed.cycleDaySetOn
        : typeof parsed.cycleDaySetDate === 'string' && parsed.cycleDaySetDate
          ? parsed.cycleDaySetDate
          : today;

    return {
      cycleDay,
      cycleDaySetDate,
    };
  } catch {
    return {};
  }
}

/** Makes the given day cycle day 1, so the cycle day counts up from there. */
function restartCycleDay(start: Date) {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY) || '{}');
    const profile = isRecord(saved) ? saved : {};
    localStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify({ ...profile, cycleDay: '1', cycleDaySetOn: format(start, 'yyyy-MM-dd') }),
    );
    window.dispatchEvent(new Event('ivf-profile-changed'));
    window.dispatchEvent(new Event('ivf-cycle-day-reset'));
  } catch {
    /* storage blocked */
  }
}

function getCycleDayForDate(
  profile: Profile,
  date: Date,
): number | null {
  const savedCycleDay = Number(profile.cycleDay);

  if (
    !Number.isInteger(savedCycleDay) ||
    savedCycleDay < 1 ||
    !profile.cycleDaySetDate
  ) {
    return null;
  }

  const referenceDate = parseLocalDate(profile.cycleDaySetDate);

  if (!referenceDate) {
    return null;
  }

  const cycleDay =
    savedCycleDay +
    differenceInCalendarDays(date, referenceDate);

  return cycleDay >= 1 ? cycleDay : null;
}

function getDateKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

function parseLocalDate(dateString: string): Date | null {
  if (!dateString) return null;

  const parsed = parseISO(dateString);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function medicationOccursOnDate(
  medication: MedicationEntry,
  date: Date,
): boolean {
  const startDate = parseLocalDate(medication.startDate);
  if (!startDate) return false;

  const candidateKey = getDateKey(date);
  const startKey = getDateKey(startDate);

  if (candidateKey < startKey) return false;

  if (medication.endDate) {
    const endDate = parseLocalDate(medication.endDate);

    if (endDate && candidateKey > getDateKey(endDate)) {
      return false;
    }
  }

const convertTemperatureToCelsius = (
  temperature: number,
  unit: 'C' | 'F',
) => {
  return unit === 'F'
    ? (temperature - 32) * (5 / 9)
    : temperature;
};

  const daysSinceStart = differenceInCalendarDays(date, startDate);

  if (daysSinceStart < 0) return false;

  if (medication.frequency === 'One-time dose') {
    return daysSinceStart === 0;
  }

  if (medication.frequency === 'Every other day') {
    return daysSinceStart % 2 === 0;
  }

  if (medication.frequency === 'Every third day') {
    return daysSinceStart % 3 === 0;
  }

  if (medication.frequency === 'Every fourth day') {
    return daysSinceStart % 4 === 0;
  }

  if (medication.frequency === 'Weekly') {
    return daysSinceStart % 7 === 0;
  }

  return true;
}

function getWeekDays(date: Date): Date[] {
  const start = startOfWeek(date, { weekStartsOn: 1 });

  return Array.from({ length: 7 }, (_, index) =>
    addDays(start, index),
  );
}

function formatTime(time: string): string {
  if (!time) return '';

  const [hourText, minuteText] = time.split(':');
  const hour = Number(hourText);
  const minute = Number(minuteText);

  if (
    !Number.isInteger(hour) ||
    !Number.isInteger(minute)
  ) {
    return time;
  }

  const date = new Date();
  date.setHours(hour, minute, 0, 0);

  return date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Added: Period/daily log helpers */
function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toDDMMYYYY(date: Date): string {
  // Stored as DD-MM-YYYY
  return `${pad2(date.getDate())}-${pad2(
    date.getMonth() + 1,
  )}-${date.getFullYear()}`;
}

function parseDDMMYYYY(dateString: string): Date | null {
  // DD-MM-YYYY
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(
    (dateString || '').trim(),
  );
  if (!match) return null;

  const day = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const year = Number(match[3]);

  const d = new Date(year, monthIndex, day);
  // Validate roundtrip
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== monthIndex ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d;
}

type PeriodRange = {
  start: string; // DD-MM-YYYY
  lengthDays: number;
};

function readPeriodRanges(): PeriodRange[] {
  try {
    const saved = localStorage.getItem(PERIOD_RANGES_STORAGE_KEY);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((x) => isRecord(x))
      .map((x) => {
        const start =
          typeof x.start === 'string' ? x.start : '';
        const lengthDays =
          typeof x.lengthDays === 'number'
            ? x.lengthDays
            : Number(x.lengthDays);

        return { start, lengthDays } as PeriodRange;
      })
      .filter(
        (r) =>
          !!r.start &&
          Number.isFinite(r.lengthDays) &&
          Number.isInteger(r.lengthDays) &&
          r.lengthDays >= 1 &&
          r.lengthDays <= 3650,
      );
  } catch {
    return [];
  }
}

function writePeriodRanges(ranges: PeriodRange[]) {
  localStorage.setItem(
    PERIOD_RANGES_STORAGE_KEY,
    JSON.stringify(ranges),
  );
}

function periodDateCovered(
  ranges: PeriodRange[],
  date: Date,
): boolean {
  const candidate = date;
  const key = candidate;

  for (const range of ranges) {
    const startDate = parseDDMMYYYY(range.start);
    if (!startDate) continue;

    const endDate = addDays(startDate, range.lengthDays - 1);

    const candidateKey = format(key, 'yyyy-MM-dd');
    const startKey = format(startDate, 'yyyy-MM-dd');
    const endKey = format(endDate, 'yyyy-MM-dd');

    if (
      candidateKey >= startKey &&
      candidateKey <= endKey
    ) {
      return true;
    }
  }
  return false;
}

function getPeriodRangeEnd(range: PeriodRange): Date | null {
  const startDate = parseDDMMYYYY(range.start);
  if (!startDate) return null;
  return addDays(startDate, range.lengthDays - 1);
}

function rangesOverlapInclusive(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date,
): boolean {
  const aS = format(aStart, 'yyyy-MM-dd');
  const aE = format(aEnd, 'yyyy-MM-dd');
  const bS = format(bStart, 'yyyy-MM-dd');
  const bE = format(bEnd, 'yyyy-MM-dd');
  return aS <= bE && bS <= aE;
}

function getRangeDatesFromInput(
  startDate: Date,
  lengthDays: number,
): { start: Date; end: Date } {
  const start = new Date(startDate);
  const end = addDays(start, lengthDays - 1);
  return { start, end };
}

const BBT_FACTORS = [
  'Poor sleep',
  'Woke in the night',
  'Less than 3 hours sleep',
  'Alcohol',
  'Unwell or a fever',
  'Taken later than usual',
  'Stress',
  'Travel or time change',
  'New medication',
];

/** The usual time someone takes their temperature: the middle of their last 14 saved times. */
/** Puts the decimal point in as the temperature is typed, e.g. 366 → 36.6 (°F: 978 → 97.8, 1004 → 100.4). */
function formatBbtTyping(raw: string, unit: 'C' | 'F'): string {
  const digits = raw.replace(/[^0-9]/g, '');
  const whole = unit === 'F' && digits.startsWith('1') ? 3 : 2;
  if (digits.length <= whole) return digits;
  return `${digits.slice(0, whole)}.${digits.slice(whole, whole + 2)}`;
}

const nowHHMM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

function usualBbtTime(logs: Record<string, { bbtTime?: string }>, exceptKey: string): string | null {
  const mins = Object.entries(logs)
    .filter(([k, l]) => k !== exceptKey && typeof l?.bbtTime === 'string' && /^\d{2}:\d{2}$/.test(l.bbtTime))
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([, l]) => Number(l.bbtTime!.slice(0, 2)) * 60 + Number(l.bbtTime!.slice(3)))
    .sort((a, b) => a - b);
  if (mins.length < 3) return null;
  const m = mins[Math.floor(mins.length / 2)];
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

type DailyLog = {
  sexualActivity?: 'Unprotected' | 'Protected';
  symptoms?: string[];
  cervicalMucus?: string;
  bbt?: string;
  bbtUnit?: 'C' | 'F';
  /** When the temperature was taken, "HH:mm". */
  bbtTime?: string;
  /** Things that might have thrown the reading off, e.g. poor sleep or alcohol. */
  bbtFactors?: string[];
  flowSpotting?: string;
  flowColor?: string;
  notes?: string;
  ovulationTest?: 'Negative' | 'Positive' | string;
  pregnancyTest?: 'Negative' | 'Positive' | string;
  ovulationTestPhoto?: string;
  pregnancyTestPhoto?: string;
  supplements?: string[];
  mood?: string;
  moodNote?: string;
};

function readDailyLogs(): Record<string, DailyLog> {
  try {
    const saved = localStorage.getItem(CYCLE_LOGS_STORAGE_KEY);
    if (!saved) return {};
    const parsed: unknown = JSON.parse(saved);
    if (!isRecord(parsed)) return {};
    const out: Record<string, DailyLog> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (isRecord(v)) out[k] = v as DailyLog;
    }
    return out;
  } catch {
    return {};
  }
}

function writeDailyLogs(logs: Record<string, DailyLog>) {
  localStorage.setItem(
    CYCLE_LOGS_STORAGE_KEY,
    JSON.stringify(logs),
  );
}


function CapsuleIcon({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M8.2 4.5a5.23 5.23 0 0 1 7.4 0l3.9 3.9a5.23 5.23 0 0 1-7.4 7.4l-3.9-3.9a5.23 5.23 0 0 1 0-7.4Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m10.15 13.85 3.7-3.7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function AppointmentIcon({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="4"
        y="5.5"
        width="16"
        height="14"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M8 3.5v4M16 3.5v4M4 9.5h16"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M12 12v4M10 14h4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ChevronLeftIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m15 18-6-6 6-6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#9a8f80" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m9 6 6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Added: marker icon */
const trackingObservations = getTrackingObservations();
type TrackingLog = {
  bbt?: string;
  bbtUnit?: 'C' | 'F';
  ovulationTest?: string;
};

type TrackingObservations = {
  latestPositiveLHDate?: string;
  sustainedTemperatureRise: boolean;
};

const formatTrackingDate = (dateKey: string) => {
  const [year, month, day] = dateKey.split('-').map(Number);

  if (!year || !month || !day) {
    return dateKey;
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
};

const convertTemperatureToCelsius = (
  temperature: number,
  unit: 'C' | 'F',
) => {
  return unit === 'F'
    ? (temperature - 32) * (5 / 9)
    : temperature;
};

function getTrackingObservations(): TrackingObservations {
  try {
    const savedLogs = localStorage.getItem(CYCLE_LOGS_STORAGE_KEY);

    if (!savedLogs) {
      return {
        sustainedTemperatureRise: false,
      };
    }

    const logs = JSON.parse(savedLogs) as Record<string, TrackingLog>;

    const chronologicalLogs = Object.entries(logs)
      .filter(([dateKey]) => /^\d{4}-\d{2}-\d{2}$/.test(dateKey))
      .sort(([firstDate], [secondDate]) =>
        firstDate.localeCompare(secondDate),
      );

    const latestPositiveLH = [...chronologicalLogs]
      .reverse()
      .find(
        ([, log]) =>
          log.ovulationTest?.trim().toLowerCase() === 'positive',
      );

    const temperatureReadings = chronologicalLogs
      .map(([dateKey, log]) => {
        if (!log.bbt?.trim()) {
          return null;
        }

        const temperature = Number(log.bbt.replace(',', '.'));

        if (!Number.isFinite(temperature)) {
          return null;
        }

        // Older readings without a saved unit are treated as Celsius.
        const unit = log.bbtUnit === 'F' ? 'F' : 'C';

        return {
          dateKey,
          temperatureCelsius: convertTemperatureToCelsius(
            temperature,
            unit,
          ),
        };
      })
      .filter(
        (
          reading,
        ): reading is {
          dateKey: string;
          temperatureCelsius: number;
        } => reading !== null,
      );

    let sustainedTemperatureRise = false;

    if (temperatureReadings.length >= 9) {
      const latestNineReadings = temperatureReadings.slice(-9);
      const baselineReadings = latestNineReadings.slice(0, 6);
      const latestThreeReadings = latestNineReadings.slice(6);

      const baselineAverage =
        baselineReadings.reduce(
          (total, reading) => total + reading.temperatureCelsius,
          0,
        ) / baselineReadings.length;

      sustainedTemperatureRise = latestThreeReadings.every(
        reading => reading.temperatureCelsius > baselineAverage,
      );
    }

    return {
      latestPositiveLHDate: latestPositiveLH?.[0],
      sustainedTemperatureRise,
    };
  } catch (error) {
    console.error('Unable to read tracking observations:', error);

    return {
      sustainedTemperatureRise: false,
    };
  }
};

type ComingUpItem = { date: string; time?: string; title: string; sub?: string; tone: 'appointment' | 'key' | 'test' };

function readComingUpExtras(): ComingUpItem[] {
  const out: ComingUpItem[] = [];
  try {
    const kd = JSON.parse(localStorage.getItem('ivf-key-date') || 'null');
    if (kd && typeof kd.label === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(kd.date)) {
      out.push({ date: kd.date, title: kd.label, sub: 'Your countdown date', tone: 'key' });
    }
  } catch {
    /* ignore */
  }
  try {
    const td = localStorage.getItem('ivf-test-date');
    if (td && /^\d{4}-\d{2}-\d{2}$/.test(td)) out.push({ date: td, title: 'Official test day', sub: 'From your clinic', tone: 'test' });
  } catch {
    /* ignore */
  }
  return out;
}

function ComingUp({ appointments, onOpenDate }: { appointments: Appointment[]; onOpenDate: (d: Date) => void }) {
  const todayKey = format(new Date(), 'yyyy-MM-dd');
  const items: ComingUpItem[] = [
    ...appointments.map((a) => ({
      date: a.date,
      time: a.time,
      title: a.type,
      sub: [a.time ? formatTime(a.time) : '', a.clinic].filter(Boolean).join(' · '),
      tone: 'appointment' as const,
    })),
    ...readComingUpExtras(),
  ]
    .filter((it) => it.date >= todayKey)
    .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
    .slice(0, 4);

  const tones = {
    appointment: { bg: '#fbeff0', ink: '#9a5560' },
    key: { bg: '#eef0e3', ink: '#5f6544' },
    test: { bg: '#f6ead9', ink: '#9f6d47' },
  } as const;

  const when = (date: string) => {
    const days = differenceInCalendarDays(parseLocalDate(date) ?? new Date(), new Date());
    if (days === 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    return `In ${days} days`;
  };

  return (
    <section
      aria-label="Coming up"
      style={{
        marginTop: 16,
        padding: '18px 18px 10px',
        border: '1px solid rgba(125,129,93,0.16)',
        borderRadius: 24,
        background: 'rgba(255,253,249,0.9)',
        boxShadow: '0 8px 24px -18px rgba(51,41,31,0.35)',
      }}
    >
      <h3 style={{ margin: '0 0 6px', fontFamily: "'DM Serif Text', serif", fontSize: 19, fontWeight: 600, color: '#33291f' }}>Coming up</h3>
      {items.length === 0 ? (
        <p style={{ margin: '4px 0 10px', fontSize: 14, lineHeight: 1.55, color: '#766858' }}>
          Nothing coming up yet. Your next appointments and key dates will show here.
        </p>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {items.map((it, i) => {
            const d = parseLocalDate(it.date) ?? new Date();
            const tone = tones[it.tone];
            return (
              <li key={`${it.tone}-${it.date}-${it.time ?? ''}-${i}`} style={{ borderTop: i === 0 ? 'none' : '1px solid rgba(125,129,93,0.12)' }}>
                <button
                  type="button"
                  onClick={() => onOpenDate(d)}
                  style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%', padding: '10px 0', border: 'none', background: 'none', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit' }}
                >
                  <span
                    style={{
                      flex: '0 0 46px',
                      height: 50,
                      borderRadius: 14,
                      background: tone.bg,
                      color: tone.ink,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      lineHeight: 1.05,
                    }}
                  >
                    <span style={{ fontSize: 18, fontWeight: 800 }}>{format(d, 'd')}</span>
                    <span style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase' }}>{format(d, 'MMM')}</span>
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 14.5, fontWeight: 700, color: '#33291f' }}>{it.title}</span>
                    {it.sub && <span style={{ display: 'block', fontSize: 12.5, color: '#766858' }}>{it.sub}</span>}
                  </span>
                  <span style={{ flex: '0 0 auto', padding: '4px 10px', borderRadius: 999, background: '#f8f4ec', color: '#766858', fontSize: 11.5, fontWeight: 700 }}>
                    {when(it.date)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}


const SEVERITY_LABEL: Record<string, string> = { MILD: 'mild', MODERATE: 'moderate', SEVERE: 'severe' };

function DaySummary({
  date,
  log,
  symptoms,
  onEdit,
}: {
  date: Date;
  log: DailyLog | undefined;
  symptoms: { name: string; severity: string }[];
  onEdit: () => void;
}) {
  type Tag = { icon: React.ReactNode; text: string; bg: string; ink: string };
  const sage = { bg: '#eef0e3', ink: '#4f5a2f' };
  const pink = { bg: '#fbeff0', ink: '#9a5560' };
  const blue = { bg: '#eef3f8', ink: '#4f6f8f' };
  const sand = { bg: '#f6ead9', ink: '#86684a' };
  const lilac = { bg: '#efedf7', ink: '#5d5786' };

  // Grouped in a set order so the day reads the same way every time.
  const feelings: Tag[] = [];
  if (log?.mood) feelings.push({ icon: '☺', text: `Mood: ${log.mood === 'Struggling' ? 'Hard day' : log.mood}`, ...sand });
  symptoms.forEach((sy) =>
    feelings.push({ icon: '•', text: `${sy.name}${SEVERITY_LABEL[sy.severity] ? ` (${SEVERITY_LABEL[sy.severity]})` : ''}`, ...sage }),
  );

  const body: Tag[] = [];
  if (log?.flowSpotting) body.push({ icon: '🩸', text: `${log.flowSpotting}${log.flowColor ? `, ${log.flowColor.toLowerCase()}` : ''}`, ...pink });
  else if (log?.flowColor) body.push({ icon: '🩸', text: log.flowColor, ...pink });
  if (log?.cervicalMucus) body.push({ icon: '💧', text: log.cervicalMucus, ...blue });
  if (log?.bbt) body.push({ icon: '🌡', text: `${log.bbt}°${log.bbtUnit === 'F' ? 'F' : 'C'}${log.bbtTime ? ` · ${formatTimeFriendly(log.bbtTime)}` : ''}`, ...sand });
  (log?.bbtFactors ?? []).forEach((f) => body.push({ icon: '⚠', text: f, ...sand }));

  const health = readDayHealth(format(date, 'yyyy-MM-dd'));
  const wellbeing: Tag[] = [];
  if (health.water) wellbeing.push({ icon: '💧', text: `${health.water} glass${health.water === 1 ? '' : 'es'} of water`, ...blue });
  if (health.caffeine) wellbeing.push({ icon: '☕', text: `${health.caffeine} caffeine drink${health.caffeine === 1 ? '' : 's'}`, ...sand });
  if (health.sleep) wellbeing.push({ icon: '🌙', text: `${health.sleep.hours}h sleep${health.sleep.quality ? ` · ${health.sleep.quality.toLowerCase()}` : ''}`, ...lilac });
  health.bp.forEach((r) => {
    const c = bpCategory(r.sys, r.dia);
    wellbeing.push({ icon: '❤', text: `BP ${r.sys}/${r.dia}${r.pulse ? ` · pulse ${r.pulse}` : ''} · ${c.label.toLowerCase()}`, ...(c.tone === 'high' ? pink : sage) });
  });

  const supplements: Tag[] = (log?.supplements ?? []).map((sup) => ({ icon: '💊', text: sup, ...sage }));

  const intimacy: Tag[] = [];
  if (log?.sexualActivity === 'Unprotected') intimacy.push({ icon: <MiniHeart size={12} />, text: 'Unprotected', ...pink });
  if (log?.sexualActivity === 'Protected') intimacy.push({ icon: <MiniShield size={12} />, text: 'Protected', ...blue });

  const groups = [
    { label: 'How you felt', tags: feelings },
    { label: 'Your body', tags: body },
    { label: 'Water, sleep and blood pressure', tags: wellbeing },
    { label: 'Supplements', tags: supplements },
    { label: 'Sex', tags: intimacy },
  ].filter((g) => g.tags.length);
  const tags = groups.flatMap((g) => g.tags);

  const tests = [
    log?.ovulationTest || log?.ovulationTestPhoto
      ? { label: 'Ovulation (LH test)', result: log?.ovulationTest, photo: log?.ovulationTestPhoto, color: '#4f6f8f', soft: '#eef3f8' }
      : null,
    log?.pregnancyTest || log?.pregnancyTestPhoto
      ? { label: 'Pregnancy test', result: log?.pregnancyTest, photo: log?.pregnancyTestPhoto, color: '#9a5560', soft: '#fbeff0' }
      : null,
  ].filter(Boolean) as { label: string; result?: string; photo?: string; color: string; soft: string }[];

  const note = log?.notes?.trim() || log?.moodNote?.trim();
  if (tags.length === 0 && tests.length === 0 && !note) return null;

  return (
    <section
      aria-label={`Your log for ${format(date, 'd MMMM')}`}
      style={{
        marginTop: 16,
        padding: '18px 18px 16px',
        border: '1px solid rgba(125,129,93,0.16)',
        borderRadius: 24,
        background: 'rgba(255,253,249,0.9)',
        boxShadow: '0 8px 24px -18px rgba(51,41,31,0.35)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
        <div>
          <p style={{ margin: '0 0 3px', fontSize: 11.5, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#9f6d47' }}>
            Your log
          </p>
          <h3 style={{ margin: 0, fontFamily: "'DM Serif Text', serif", fontSize: 19, fontWeight: 600, color: '#33291f' }}>
            {isSameDay(date, new Date()) ? 'Today' : format(date, 'EEEE d MMMM')}
          </h3>
        </div>
        <button
          type="button"
          onClick={onEdit}
          style={{ flexShrink: 0, padding: '7px 14px', borderRadius: 999, border: '1px solid rgba(125,129,93,0.3)', background: '#fffdf9', color: '#33291f', fontFamily: 'inherit', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
        >
          Edit
        </button>
      </div>

      {groups.map((g, gi) => (
        <div key={g.label} style={{ marginTop: gi ? 12 : 0, paddingTop: gi ? 12 : 0, borderTop: gi ? '1px solid rgba(125,129,93,0.12)' : 'none' }}>
          <p style={{ margin: '0 0 7px', fontSize: 11, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#a08a6e' }}>{g.label}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {g.tags.map((t, i) => (
              <span
                key={i}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '5px 11px', borderRadius: 999, background: t.bg, color: t.ink, fontSize: 12.5, fontWeight: 700 }}
              >
                <span aria-hidden="true" style={{ display: 'inline-flex' }}>{typeof t.icon === 'string' ? <Icon name={t.icon} size={14} stroke={2} /> : t.icon}</span>
                {t.text}
              </span>
            ))}
          </div>
        </div>
      ))}

      {tests.length > 0 && (
        <p style={{ margin: tags.length ? '12px 0 0' : 0, paddingTop: tags.length ? 12 : 0, borderTop: tags.length ? '1px solid rgba(125,129,93,0.12)' : 'none', fontSize: 11, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#a08a6e' }}>Tests</p>
      )}
      {tests.map((t) => (
        <div key={t.label} style={{ marginTop: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#33291f' }}>{t.label}</span>
            {t.result && (
              <span style={{ padding: '3px 10px', borderRadius: 999, background: t.soft, color: t.color, fontSize: 12, fontWeight: 700 }}>{t.result}</span>
            )}
          </div>
          {t.photo && (
            <img
              src={t.photo}
              alt={`${t.label} result lines`}
              style={{ display: 'block', width: '100%', aspectRatio: `${STRIP_RATIO} / 1`, objectFit: 'cover', borderRadius: 12, border: '1px solid rgba(125,129,93,0.16)' }}
            />
          )}
        </div>
      ))}

      {note && (
        <p style={{ margin: '12px 0 0', padding: '10px 12px', borderRadius: 14, background: '#f8f4ec', fontFamily: "'DM Serif Text', serif", fontStyle: 'italic', fontSize: 14, lineHeight: 1.55, color: '#4a3f33' }}>
          {note}
        </p>
      )}
    </section>
  );
}

type CalendarPageProps = {
  initialSelectedDateKey?: string;
  /** Open the selected day's log at the symptoms (e.g. "Log side effects"). */
  openSymptoms?: boolean;
  /** Open the selected day's log at the temperature (BBT) section, e.g. from the home page card. */
  openBbt?: boolean;
};

function parseInitialCalendarDate(
  dateKey?: string,
): Date | null {
  if (!dateKey) return null;

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

export default function CalendarPage({
  initialSelectedDateKey,
  openSymptoms,
  openBbt,
}: CalendarPageProps) {
  const [view, setView] = useState<View>('month');

// Daily log form state (within sheet)
const symptomGroups = [
  {
    label: 'Medication side effects',
    options: [
      'Injection site soreness',
      'Injection site bruising',
      'Injection site redness or itching',
      'Mood swings',
      'Tearful or low',
      'Irritability',
      'Night sweats',
      'Water retention',
      'Spotting',
      'Vaginal irritation',
      'Pessary discharge',
    ],
  },
  {
    label: 'General',
    options: [
      'Cramps',
      'Fatigue',
      'Acne',
      'Frequent urination',
      'Dizziness',
      'Insomnia',
      'Cravings',
      'Hot flashes',
    ],
  },
  {
    label: 'Digestion',
    options: [
      'Bloating',
      'Gassy',
      'Nausea',
      'Increased appetite +',
      'Decreased appetite -',
      'Constipation',
      'Diarrhea',
      'Vomiting',
      'Heartburn',
      'Indigestion',
    ],
  },
  {
    label: 'Pain',
    options: [
      'Sore breasts',
      'Sore nipples',
      'Backache',
      'Headache',
      'Pelvic pain',
      'Ovulation pain',
      'Migraine',
      'Pain during sex',
    ],
  },
];
const allSymptoms = symptomGroups.flatMap((g) =>
  (g.options ?? []).map((symptomName: string) => ({
    id: symptomName,
    name: symptomName,
  })),
);

const mucusOptions = ['Raw Egg white', 'Sticky', 'Creamy', 'Watery', 'Dry'];

const sexualActivityOptions = [
  'Unprotected',
  'Protected',
  'Withdrawal',
];

const flowSpottingOptions = ['Spotting', 'Light', 'Medium', 'Heavy'];

const flowColorOptions = ['Brown', 'Light pink', 'Red'];
const supplementGroups = [
  {
    label: 'Core',
    options: ['Prenatal Multivitamin', 'Folic Acid', 'Vitamin D', 'Iron', 'Calcium'],
  },
  {
    label: 'Fertility Support',
    options: [
      'Inositol (Myo-Inositol)',
      'CoQ10 (Ubiquinol)',
      'DHEA',
      'Omega-3 / Fish Oil',
      'Vitex (Chasteberry)',
      'Maca Root',
    ],
  },
  {
    label: 'Gut & Immune',
    options: ['Probiotic', 'Vitamin C', 'Zinc', 'NAC (N-Acetyl Cysteine)'],
  },
  {
    label: 'Other',
    options: ['Vitamin B12', 'Vitamin B6', 'Magnesium', 'Selenium', 'Melatonin'],
  },
];
const [selectedDate, setSelectedDate] = useState(
  () => parseInitialCalendarDate(initialSelectedDateKey) ?? new Date(),
);
const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');

const [cursorDate, setCursorDate] = useState(
  () => parseInitialCalendarDate(initialSelectedDateKey) ?? new Date(),
);

const [isSheetOpen, setIsSheetOpen] = useState(false);
const [cropRequest, setCropRequest] = useState<{ kind: 'ovulation' | 'pregnancy'; src: string } | null>(null);
const [progressionKind, setProgressionKind] = useState<'ovulation' | 'pregnancy' | null>(null);
const [showKey, setShowKey] = useState(false);
useEffect(() => {
  const requestedDate = parseInitialCalendarDate(initialSelectedDateKey);
  if (!requestedDate) return;
  setSelectedDate(requestedDate);
  setCursorDate(requestedDate);
}, [initialSelectedDateKey]);

useEffect(() => {
  const saved = localStorage.getItem('ivf-test-date');
  if (saved) {
    setTestDate(saved);
    setShowTestDateSection(true);
  }
}, []);


  const [modalOpen, setModalOpen] = useState(false);
  const [activeSymptomId, setActiveSymptomId] = useState<string | null>(null);
 
  type SymptomLogEntry = {
    id: string;
    symptomId: string;
    userId: string;
    date: string;
    severity: string;
    durationPreset: string;
    durationOtherText?: string;
    triggerPresetIds: string[];
    triggerOtherText?: string;
    createdAt: string;
    updatedAt: string;
  };
  type SymptomSaveFields = {
    severity: string;
    durationPreset: string;
    durationOtherText?: string;
    triggerPresetIds: string[];
    triggerOtherText?: string;
  };

  const [symptomLogs, setSymptomLogs] = useState<SymptomLogEntry[]>(() => {
    try {
      const raw = localStorage.getItem('ivf-symptom-logs');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('ivf-symptom-logs', JSON.stringify(symptomLogs));
    } catch {
      /* storage full or unavailable */
    }
  }, [symptomLogs]);
  const activeSymptom = allSymptoms.find(s => s.id === activeSymptomId);


  const loggedTodayIds = symptomLogs
    .filter((l) => l.userId === 'demo_user' && l.date === selectedDateStr)
    .map((l) => l.symptomId);
  const activeLoggedEntry = useMemo(() => {
    if (!activeSymptomId) return null;
    return symptomLogs.find(
      (l) => l.date === selectedDateStr && l.symptomId === activeSymptomId && l.userId === "demo_user"
    ) || null;
  }, [activeSymptomId, symptomLogs, selectedDateStr]);
  

  function openSymptom(symptomId: string) {
    setActiveSymptomId(symptomId);
    
    setModalOpen(true);
  }

  function upsertLog({
    symptomId,
    userId,
    date,
    fields,
  }: {
    symptomId: string;
    userId: string;
    date: string;
    fields: Omit<SymptomLogEntry, 'id' | 'symptomId' | 'userId' | 'date' | 'createdAt' | 'updatedAt'>;
  }) {
    setSymptomLogs((prev) => {
      const idx = prev.findIndex(
        (l) => l.symptomId === symptomId && l.userId === userId && l.date === date
      );
      const nextLog = {
        id: idx >= 0 ? prev[idx].id : Math.random().toString(36).slice(2),
        userId,
        date,
        symptomId,
        ...fields,
        updatedAt: new Date().toISOString(),
        createdAt: idx >= 0 ? prev[idx].createdAt : new Date().toISOString(),
      };

      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = nextLog;
        return copy;
      }
      return [...prev, nextLog];
    });
  }
  
  

  const [medications, setMedications] = useState<MedicationEntry[]>(
    readMedications,
  );
  const [supplements, setSupplements] = useState<string[]>([]);
  const [isSupplementsOpen, setIsSupplementsOpen] = useState(false);
  const [isSymptomsOpen, setIsSymptomsOpen] = useState(!!openSymptoms);
  const openSymptomsForRef = useRef<string | null>(
    openSymptoms ? initialSelectedDateKey ?? getDateKey(new Date()) : null,
  );
  useEffect(() => {
    if (!openBbt) return;
    setIsSheetOpen(true);
    const t = window.setTimeout(() => document.getElementById('bbt-log')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350);
    return () => window.clearTimeout(t);
  }, [openBbt]);
  useEffect(() => {
    if (!openSymptoms) return;
    setIsSheetOpen(true);
    setIsSymptomsOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSymptoms]);
const toggleSupplement = (opt: string) => {
  setSupplements((prev) =>
    prev.includes(opt) ? prev.filter((s) => s !== opt) : [...prev, opt]
  );
};
  const [appointments, setAppointments] = useState<Appointment[]>(
    readAppointments,
  );
  const [profile, setProfile] = useState<Profile>(readProfile);

  /** Added: state for periods + daily logs */
  const [periodRanges, setPeriodRanges] = useState<PeriodRange[]>(() =>
    readPeriodRanges(),
  );
  const [dailyLogs, setDailyLogs] = useState<Record<string, DailyLog>>(
    () => readDailyLogs(),
  );
  const riseDates = useMemo(() => bbtRiseDates(dailyLogs), [dailyLogs]);
  const ovulations = useMemo(() => ovulationEstimates(dailyLogs, getDateKey(new Date())), [dailyLogs]);
  const ovulationDates = useMemo(() => new Set(ovulations.map((o) => o.date)), [ovulations]);

  useEffect(() => {
    const refresh = () => {
      setMedications(readMedications());
      setAppointments(readAppointments());
      setProfile(readProfile());
      setPeriodRanges(readPeriodRanges());
      setDailyLogs(readDailyLogs());
    };

    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener(APPOINTMENT_UPDATE_EVENT, refresh);
    window.addEventListener('ivf-sync-changed', refresh);
    return () => {
      window.removeEventListener('ivf-sync-changed', refresh);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener(
        APPOINTMENT_UPDATE_EVENT,
        refresh,
      );
    };
  }, []);

  useEffect(() => {
    const key = getDateKey(selectedDate);
    const log = dailyLogs[key];
  
    setSexualActivity(log?.sexualActivity ?? '');
    setSymptoms(log?.symptoms ?? []);
    setSupplements(log?.supplements ?? []);
    setIsSupplementsOpen(false);
    // Keep symptoms open when we came here to log side effects for this day.
    setIsSymptomsOpen(openSymptomsForRef.current === key);
    setCervicalMucus(log?.cervicalMucus ?? '');
    setBbt(log?.bbt ?? '');
    setBbtUnit(log?.bbtUnit === 'F' ? 'F' : 'C');
    setBbtTime(log?.bbtTime ?? '');
    setBbtFactors(Array.isArray(log?.bbtFactors) ? log!.bbtFactors! : []);
    setFlowSpotting(log?.flowSpotting ?? '');
    setFlowColor(log?.flowColor ?? '');
    setOvulationTest(log?.ovulationTest ?? '');
    setPregnancyTest(log?.pregnancyTest ?? '');
    setOvulationTestPhoto(log?.ovulationTestPhoto ?? '');
    setPregnancyTestPhoto(log?.pregnancyTestPhoto ?? '');
    setNotes(log?.notes ?? '');
  }, [selectedDate, dailyLogs]);

   

  useEffect(() => {
    if (!isSheetOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeDailyLogRef.current();
      }
    };

    window.addEventListener('keydown', closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [isSheetOpen]);

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursorDate), {
      weekStartsOn: 1,
    });
    // Always six weeks, so the calendar keeps the same height from month to month.
    const days: Date[] = [];
    let date = start;

    while (days.length < 42) {
      days.push(date);
      date = addDays(date, 1);
    }

    return days;
  }, [cursorDate]);

  const weekDays = useMemo(
    () => getWeekDays(cursorDate),
    [cursorDate],
  );

  const daysForGrid =
    view === 'month'
      ? monthDays
      : view === 'week'
        ? weekDays
        : [cursorDate];

  const selectedMedications = useMemo(
    () =>
      medications
        .filter((medication) =>
          medicationOccursOnDate(medication, selectedDate),
        )
        .sort((a, b) =>
          (a.times?.[0] ?? '').localeCompare(b.times?.[0] ?? ''),
        ),
    [medications, selectedDate],
  );

  const selectedAppointments = useMemo(() => {
    const selectedKey = getDateKey(selectedDate);

    return appointments
      .filter((appointment) => appointment.date === selectedKey)
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [appointments, selectedDate]);

  const displayTitle = useMemo(() => {
    if (view === 'day') {
      return format(cursorDate, 'EEEE, d MMMM yyyy');
    }

    if (view === 'week') {
      const days = getWeekDays(cursorDate);

      return `${format(days[0], 'd MMM')} – ${format(
        days[6],
        'd MMM yyyy',
      )}`;
    }

    return format(cursorDate, 'MMMM yyyy');
  }, [cursorDate, view]);

  function goPrevious() {
    if (view === 'month') {
      setCursorDate((date) => addMonths(date, -1));
      return;
    }

    if (view === 'week') {
      setCursorDate((date) => addDays(date, -7));
      return;
    }

    setCursorDate((date) => addDays(date, -1));
    setSelectedDate((date) => addDays(date, -1));
  }

  function goNext() {
    if (view === 'month') {
      setCursorDate((date) => addMonths(date, 1));
      return;
    }

    if (view === 'week') {
      setCursorDate((date) => addDays(date, 7));
      return;
    }

    setCursorDate((date) => addDays(date, 1));
    setSelectedDate((date) => addDays(date, 1));
  }

  function selectDay(date: Date) {
    setSelectedDate(date);
    if (view === 'month' && format(date, 'yyyy-MM') !== format(cursorDate, 'yyyy-MM')) {
      setCursorDate(date);
    }
    setIsSheetOpen(true);
  }

  const headerLabels = [
    'Mon',
    'Tue',
    'Wed',
    'Thu',
    'Fri',
    'Sat',
    'Sun',
  ];

  /** Added: date-specific period marker + sheet period/daily log logic */
  const periodMarkerForSelected = useMemo(() => {
    return periodDateCovered(periodRanges, selectedDate);
  }, [periodRanges, selectedDate]);

  const selectedDateDDMM = useMemo(
    () => toDDMMYYYY(selectedDate),
    [selectedDate],
  );

  // Period form state (within sheet)
  const [periodStartDDMM, setPeriodStartDDMM] = useState('');
  const [periodLengthDays, setPeriodLengthDays] = useState<number | ''>('');
  const [periodSaveStatus, setPeriodSaveStatus] = useState<string>('');
  const [showPeriodSection, setShowPeriodSection] = useState(false);
  const [ovulationTest, setOvulationTest] = useState<
  'Negative' | 'Positive' | string
>('');

const [pregnancyTest, setPregnancyTest] = useState<
  'Negative' | 'Positive' | string
>('');
const [showTestDateSection, setShowTestDateSection] = useState(false);
const [testDate, setTestDate] = useState<string>('');
const [testDateSaveStatus, setTestDateSaveStatus] = useState('');

const [ovulationTestPhoto, setOvulationTestPhoto] = useState<string | null>(null);

const [pregnancyTestPhoto, setPregnancyTestPhoto] = useState<string | null>(null);

useEffect(() => {
  const saved = localStorage.getItem('ivf-test-date');
  if (saved) {
    setTestDate(saved);
    setShowTestDateSection(true);
  }
}, []);

const saveTestDate = () => {
  if (!testDate) return;
  localStorage.setItem('ivf-test-date', testDate);
  setTestDateSaveStatus('Saved ✓');
  setTimeout(() => setTestDateSaveStatus(''), 2000);
};

const clearTestDate = () => {
  localStorage.removeItem('ivf-test-date');
  setTestDate('');
  setTestDateSaveStatus('');
};

  
  const existingDailyLog: DailyLog | undefined =
    dailyLogs[selectedDateDDMM];

  const [sexualActivity, setSexualActivity] = useState('');
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [cervicalMucus, setCervicalMucus] = useState('');
  const [bbt, setBbt] = useState('');
const [bbtUnit, setBbtUnit] = useState<'C' | 'F'>('C');
  const [bbtTime, setBbtTime] = useState('');
  const [bbtFactors, setBbtFactors] = useState<string[]>([]);
const [showBbtTrend, setShowBbtTrend] = useState(false);
const trackingObservations = getTrackingObservations();
const [bbtTrendUnit, setBbtTrendUnit] = useState<'C' | 'F'>('C');
  const [flowSpotting, setFlowSpotting] = useState('');
  const [flowColor, setFlowColor] = useState('');
  const [notes, setNotes] = useState('');
  const [dailySaveStatus, setDailySaveStatus] = useState<string>('');
  

  // Whenever selected date changes, preload the forms from saved logs and reset period form defaults.
  useEffect(() => {
    // Period default: currently tapped date
    setPeriodStartDDMM(toDDMMYYYY(selectedDate));
    setPeriodLengthDays('');
    setPeriodSaveStatus('');
    setShowPeriodSection(false);
    
    
    // Daily logs preload
    const log = dailyLogs[getDateKey(selectedDate)];
    setBbtUnit(log?.bbtUnit === 'F' ? 'F' : 'C');
    setShowBbtTrend(false);
    setSexualActivity(log?.sexualActivity ?? '');
    setSymptoms(Array.isArray(log?.symptoms) ? log!.symptoms! : []);
    setCervicalMucus(log?.cervicalMucus ?? '');
    setBbt(log?.bbt ?? '');
    setBbtUnit(log?.bbtUnit === 'F' ? 'F' : 'C');
    setBbtTime(log?.bbtTime ?? '');
    setBbtFactors(Array.isArray(log?.bbtFactors) ? log!.bbtFactors! : []);
    setFlowSpotting(log?.flowSpotting ?? '');
    setFlowColor(log?.flowColor ?? '');
    setNotes(log?.notes ?? '');
    setDailySaveStatus('');
    setShowPeriodSection(false);
  }, [selectedDate, dailyLogs]);

  function toggleSymptom(option: string) {
    setSymptoms((prev) => {
      if (prev.includes(option)) {
        return prev.filter((s) => s !== option);
      }
      return [...prev, option];
    });
  }

  function savePeriod() {
    const startDate = parseDDMMYYYY(periodStartDDMM);
    if (!startDate) return;
  
    if (periodLengthDays === '' || !Number.isInteger(periodLengthDays)) return;
  
    const { start: newStart, end: newEnd } =
      getRangeDatesFromInput(startDate, periodLengthDays);
  
    const prev = readPeriodRanges();
    const newRange: PeriodRange = {
      start: periodStartDDMM,
      lengthDays: periodLengthDays,
    };
  
    let replaced = false;
    const kept = prev.filter((r) => {
      const rStart = parseDDMMYYYY(r.start);
      const rEnd = getPeriodRangeEnd(r);
      if (!rStart || !rEnd) return true;
  
      const overlap = rangesOverlapInclusive(rStart, rEnd, newStart, newEnd);
      if (overlap) replaced = true;
      return !overlap;
    });
    const saveTestDate = () => {
      if (!testDate) return;
      localStorage.setItem('ivf-test-date', testDate);
      setTestDateSaveStatus('Saved ✓');
      setTimeout(() => setTestDateSaveStatus(''), 2000);
    };
    
    const clearTestDate = () => {
      localStorage.removeItem('ivf-test-date');
      setTestDate('');
      setTestDateSaveStatus('');
    };

    const updated = [...kept, newRange].sort((a, b) => {
      const aD = parseDDMMYYYY(a.start)?.getTime() ?? 0;
      const bD = parseDDMMYYYY(b.start)?.getTime() ?? 0;
      return aD - bD;
    });
  
    writePeriodRanges(updated);
    setPeriodRanges(updated);

    // A new period starts a new cycle: if this is the latest period and it has
    // started, its first day becomes cycle day 1 and the count goes on from there.
    const latest = updated[updated.length - 1];
    const startedBy = differenceInCalendarDays(new Date(), startDate) >= 0;
    if (latest?.start === periodStartDDMM && startedBy) {
      restartCycleDay(startDate);
      setProfile(readProfile());
      setPeriodSaveStatus(`Saved. Cycle day 1 is now ${format(startDate, 'd MMMM')}`);
      return;
    }
    setPeriodSaveStatus(replaced ? 'Period updated' : 'Saved');
  }
  
  function clearPeriod(date: Date) {
    const ranges = readPeriodRanges();
    const targetKey = getDateKey(date);
  
    const rangeToRemove = ranges.find((r) => {
      const startDate = parseDDMMYYYY(r.start);
      if (!startDate) return false;
      const endDate = addDays(startDate, r.lengthDays - 1);
      const startKey = getDateKey(startDate);
      const endKey = getDateKey(endDate);
      return targetKey >= startKey && targetKey <= endKey;
    });
  
    if (!rangeToRemove) return;
  
    const updatedRanges = ranges.filter((r) => r.start !== rangeToRemove.start);
    writePeriodRanges(updatedRanges);
    setPeriodRanges(updatedRanges);
  
    const logs = readDailyLogs();
    const logKey = getDateKey(date);
    if (logs[logKey]) {
      const { periodStart, periodLength, ...rest } = logs[logKey] as any;
      if (Object.keys(rest).length > 0) {
        logs[logKey] = rest;
      } else {
        delete logs[logKey];
      }
      if (typeof writeDailyLogs === 'function') writeDailyLogs(logs);
      if (typeof setDailyLogs === 'function') setDailyLogs({ ...logs });
    }
  
    setPeriodSaveStatus('');
    setIsSheetOpen(false);
  }
  
  /** Closing the daily log (tap outside, ✕ or Escape) saves it, so nothing is lost by accident. */
  function closeDailyLog() {
    if (saveDailyLog(selectedDate)) setIsSheetOpen(false);
  }
  const closeDailyLogRef = useRef(closeDailyLog);
  closeDailyLogRef.current = closeDailyLog;

  function saveDailyLog(dateToSave: Date): boolean {
    const key = getDateKey(dateToSave);
    const existingLog = readDailyLogs()[key];

    const newLog: DailyLog = {
      sexualActivity: (sexualActivity || undefined) as
      | 'Unprotected'
      | 'Protected'
      | undefined,
      symptoms: symptoms.length ? symptoms : undefined,
      supplements: supplements.length ? supplements : undefined,
      cervicalMucus: cervicalMucus || undefined,
      bbt: bbt || undefined,
      bbtUnit: bbt ? bbtUnit : undefined,
      // No time typed: use the time it was logged.
      bbtTime: bbt ? bbtTime || nowHHMM() : undefined,
      bbtFactors: bbt && bbtFactors.length ? bbtFactors : undefined,
      flowSpotting: flowSpotting || undefined,
      flowColor: flowColor || undefined,
      ovulationTest: ovulationTest || undefined,
      pregnancyTest: pregnancyTest || undefined,
      ovulationTestPhoto: ovulationTestPhoto || undefined,
      pregnancyTestPhoto: pregnancyTestPhoto || undefined,
      notes: notes || undefined,
      mood: existingLog?.mood,         
    moodNote: existingLog?.moodNote,
    };
  
    try {
      const currentLogs = readDailyLogs();
  
      const updatedLogs: Record<string, DailyLog> = {
        ...currentLogs,
        [key]: newLog,
      };
  
      writeDailyLogs(updatedLogs);
  
      const savedLogs = readDailyLogs();
      const savedLog = savedLogs[key];
  
      if (!savedLog || savedLog.notes !== newLog.notes) {
        throw new Error('The saved note could not be verified.');
      }
  
      setDailyLogs(savedLogs);
      setDailySaveStatus('Changes saved');
      return true;
    } catch (error) {
      console.error('Unable to save daily log:', error);
    
      const message =
        error instanceof Error ? error.message : String(error);
    
      void tell("That couldn't be saved", message);
      return false;
    }
  }
  
  return (
    <div className="calendar-page">
      <div style={styles.page}>
        <header>
          <p style={{ margin: '0 0 8px', fontSize: 12, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#9f6d47' }}>
            Your plan
          </p>
          <h1 style={styles.heading}>Calendar</h1>
          <p style={styles.intro}>
            Your medications and appointments, all in one place.
          </p>
        </header>

        <div style={styles.navigation}>
          <button
            type="button"
            onClick={goPrevious}
            style={styles.navButton}
            aria-label={`Previous ${view}`}
          >
            <ChevronLeftIcon />
          </button>

          <div style={styles.title}>{displayTitle}</div>

          <button
            type="button"
            onClick={goNext}
            style={styles.navButton}
            aria-label={`Next ${view}`}
          >
            <ChevronRightIcon />
          </button>
        </div>

        <div style={styles.toolbar}>
          {(['month', 'week', 'day'] as const).map((option) => {
            const active = option === view;

            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setView(option);
                  setCursorDate(selectedDate);
                }}
                style={{
                  minHeight: 36,
                  border: 'none',
                  borderRadius: 999,
                  background: active ? '#fffdf9' : 'transparent',
                  color: active ? '#33291f' : '#766858',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  fontSize: 13,
                  fontWeight: 800,
                  boxShadow: active
                    ? '0 2px 8px rgba(68, 55, 37, 0.08)'
                    : 'none',
                }}
              >
                {option[0].toUpperCase() + option.slice(1)}
              </button>
            );
          })}
        </div>

        {view !== 'day' && (
        <div style={styles.card}>
          <div style={styles.gridHeader}>
            {headerLabels.map((label) => (
              <div key={label}>{label.slice(0, 1)}</div>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
              rowGap: 4,
            }}
          >
            {daysForGrid.map((date) => {
              const dateKey = getDateKey(date);
              const inCurrentMonth = format(date, 'yyyy-MM') === format(cursorDate, 'yyyy-MM');
              const selected = isSameDay(date, selectedDate);
              const today = isSameDay(date, new Date());
              const hasMedication = medications.some((medication) => medicationOccursOnDate(medication, date));
              const hasAppointment = appointments.some((appointment) => appointment.date === dateKey);
              const hasPeriodMarker = periodDateCovered(periodRanges, date);
              const dailyLog = dailyLogs[dateKey];
              const sex = dailyLog?.sexualActivity;
              const ovu = dailyLog?.ovulationTest;
              const preg = dailyLog?.pregnancyTest;
              const extras = {
                symptoms: Boolean(dailyLog?.symptoms?.length) || symptomLogs.some((l) => l.date === dateKey),
                supplements: Boolean(dailyLog?.supplements?.length),
                mucus: Boolean(dailyLog?.cervicalMucus),
                rise: riseDates.has(dateKey),
                ovulation: ovulationDates.has(dateKey),
              };

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => selectDay(date)}
                  aria-pressed={selected}
                  aria-label={`${format(date, 'EEEE d MMMM')}${hasMedication ? ', medication' : ''}${hasAppointment ? ', appointment' : ''}${hasPeriodMarker ? ', period' : ''}`}
                  style={{
                    minWidth: 0,
                    minHeight: view === 'month' ? 52 : 64,
                    margin: '0 2px',
                    padding: '6px 0 5px',
                    border: selected && !today ? '1.5px solid #7d815d' : '1.5px solid transparent',
                    borderRadius: 16,
                    background: selected ? '#eef0e3' : 'transparent',
                    color: '#33291f',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                    opacity: view === 'month' && !inCurrentMonth ? 0.35 : 1,
                  }}
                >
                  <span
                    style={{
                      display: 'grid',
                      width: 30,
                      height: 30,
                      placeItems: 'center',
                      borderRadius: '50%',
                      position: 'relative',
                      background: !hasPeriodMarker && today ? '#7d815d' : 'transparent',
                      boxShadow: !hasPeriodMarker && today && extras.ovulation ? 'inset 0 0 0 2.5px #8fa9c4' : undefined,
                      color: today ? '#fffdf9' : '#33291f',
                      fontSize: 14,
                      fontWeight: today || selected ? 800 : 600,
                    }}
                  >
                    {hasPeriodMarker && <PeriodDropBehind today={today} width={24} />}
                    {!hasPeriodMarker && !today && extras.ovulation && <OvulationCircleBehind size={24} />}
                    <span style={{ position: 'relative', zIndex: 1, paddingTop: hasPeriodMarker ? 6 : 0 }}>{format(date, 'd')}</span>
                  </span>
                  <span style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 2, minHeight: 12, maxWidth: 44, alignItems: 'center' }}>
                    {hasMedication && <span title="Medication" style={{ display: 'flex' }}><MiniSyringe size={12} /></span>}
                    {hasAppointment && <span title="Appointment" style={{ display: 'flex' }}><MiniCalendar size={12} /></span>}
                    {sex === 'Unprotected' && <span title="Unprotected sex" style={{ display: "flex" }}><MiniHeart size={12} /></span>}
                    {sex === 'Protected' && <span title="Protected sex" style={{ display: "flex" }}><MiniShield size={12} /></span>}
                    {(ovu === 'Positive' || ovu === 'Negative') && (
                      <span title={`${ovu} ovulation (LH) test`}><MiniTest result={ovu} color="#8fa9c4" size={11} /></span>
                    )}
                    {(preg === 'Positive' || preg === 'Negative') && (
                      <span title={`${preg} pregnancy test`}><MiniTest result={preg} color="#e58aa3" size={11} /></span>
                    )}
                    {extras.symptoms && (
                      <span title="Symptoms" style={{ display: 'flex' }}>
                        <MiniSymptom size={12} />
                      </span>
                    )}
                    {extras.supplements && (
                      <span title="Supplements" style={{ display: 'flex' }}>
                        <MiniSupplement size={12} />
                      </span>
                    )}
                    {extras.mucus && (
                      <span title="Cervical mucus" style={{ display: 'flex' }}>
                        <MiniMucus size={12} />
                      </span>
                    )}
                    {extras.rise && (
                      <span title="Temperature rise confirmed" style={{ display: 'flex' }}>
                        <MiniRise size={12} />
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {!showKey && (
          <div style={{ margin: '10px 8px 0', paddingTop: 8, borderTop: '1px solid rgba(125,129,93,0.12)', textAlign: 'center' }}>
            <button
              type="button"
              onClick={() => setShowKey(true)}
              aria-expanded={false}
              style={{ border: 'none', background: 'none', padding: '4px 8px', fontFamily: 'inherit', fontSize: 12.5, fontWeight: 700, color: '#6c7150', cursor: 'pointer' }}
            >
              What do the icons mean?
            </button>
          </div>
          )}
          {showKey && (
          <div style={{ position: 'relative', margin: '10px 4px 0', padding: '12px 40px 12px 14px', borderRadius: 16, background: '#f8f4ec', display: 'flex', flexWrap: 'wrap', gap: '8px 14px', fontSize: 11.5, color: '#766858' }}>
            <button
              type="button"
              onClick={() => setShowKey(false)}
              aria-label="Close icon key"
              style={{ position: 'absolute', top: 8, right: 8, width: 26, height: 26, borderRadius: '50%', border: '1px solid rgba(125,129,93,0.25)', background: '#fffdf9', color: '#33291f', fontSize: 12, lineHeight: 1, cursor: 'pointer', display: 'grid', placeItems: 'center' }}
            >
              ✕
            </button>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><MiniSyringe size={12} /> Medication</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><MiniCalendar size={12} /> Appointment</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><MiniHeart size={11} /> Unprotected</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><MiniShield size={11} /> Protected</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><MiniTest result="Positive" color="#8fa9c4" size={11} /> Ovulation (LH) test</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><MiniTest result="Positive" color="#e58aa3" size={11} /> Pregnancy test</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <MiniPeriodDay size={12} /> Period
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><MiniSymptom size={12} /> Symptoms</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><MiniSupplement size={12} /> Supplements</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><MiniMucus size={12} /> Cervical mucus</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><MiniRise size={12} /> Temperature rise (3 higher readings in a row)</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><MiniOvulation size={12} /> Likely ovulation day (from LH tests and temperature)</span>
          </div>
          )}
        </div>
        )}

        {view !== 'day' && !isSheetOpen && (
          <DaySummary
            date={selectedDate}
            log={dailyLogs[getDateKey(selectedDate)]}
            symptoms={symptomLogs
              .filter((l) => l.date === getDateKey(selectedDate))
              .map((l) => ({ name: allSymptoms.find((x) => x.id === l.symptomId)?.name ?? l.symptomId, severity: l.severity }))}
            onEdit={() => setIsSheetOpen(true)}
          />
        )}

        {view !== 'day' && !isSheetOpen && <div style={{ marginTop: 16 }}><CycleTrends key={JSON.stringify(dailyLogs).length + symptomLogs.length} /></div>}

        {view !== 'day' && <ComingUp appointments={appointments} onOpenDate={(d) => selectDay(d)} />}

        {/* Agenda for the selected day (Day view) */}
        {view === 'day' && (
        <section
          aria-label={`Plan for ${format(selectedDate, 'EEEE d MMMM')}`}
          style={{
            marginTop: 16,
            padding: '18px 18px 16px',
            border: '1px solid rgba(125,129,93,0.16)',
            borderRadius: 24,
            background: 'rgba(255,253,249,0.9)',
            boxShadow: '0 8px 24px -18px rgba(51,41,31,0.35)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ minWidth: 0 }}>
              <p style={{ margin: '0 0 4px', fontSize: 11.5, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#7d815d' }}>
                {isSameDay(selectedDate, new Date()) ? 'Today' : format(selectedDate, 'EEEE')}
              </p>
              <h3 style={{ margin: 0, fontFamily: "'DM Serif Text', serif", fontSize: 20, fontWeight: 600, color: '#33291f' }}>
                {format(selectedDate, 'd MMMM yyyy')}
              </h3>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 6 }}>
              {getCycleDayForDate(profile, selectedDate) !== null && (
                <span style={{ padding: '4px 10px', borderRadius: 999, background: '#e7ead9', color: '#4f5a2f', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>
                  Cycle day {getCycleDayForDate(profile, selectedDate)}
                </span>
              )}
              {periodMarkerForSelected && (
                <span style={{ padding: '4px 10px', borderRadius: 999, background: '#f6dde3', color: '#9a5560', fontSize: 12, fontWeight: 700 }}>
                  Period
                </span>
              )}
            </div>
          </div>

          {selectedMedications.length === 0 && selectedAppointments.length === 0 ? (
            <p style={{ margin: '14px 0 4px', fontSize: 14.5, color: '#766858' }}>Nothing planned for this day.</p>
          ) : (
            <ul style={{ listStyle: 'none', margin: '12px 0 0', padding: 0 }}>
              {[
                ...selectedAppointments.map((a) => ({
                  key: `a-${a.id}`,
                  id: a.id,
                  time: a.time,
                  title: a.type,
                  sub: [a.clinic, a.location].filter(Boolean).join(' · '),
                  kind: 'appointment' as const,
                })),
                ...selectedMedications.flatMap((m) =>
                  (m.times?.length ? m.times : ['']).map((t) => ({
                    key: `m-${m.id}-${t}`,
                    id: m.id,
                    time: t,
                    title: m.name,
                    sub: [m.dose, m.route].filter(Boolean).join(' · '),
                    kind: 'medication' as const,
                  })),
                ),
              ]
                .sort((x, y) => (x.time || '99').localeCompare(y.time || '99'))
                .map((item, i) => (
                  <li
                    key={item.key}
                    style={{ borderTop: i === 0 ? 'none' : '1px solid rgba(125,129,93,0.12)' }}
                  >
                    <button
                      type="button"
                      onClick={() => goToItem(item.kind === 'medication' ? 'medication' : 'appointments', item.id)}
                      aria-label={`${item.title}, open in ${item.kind === 'medication' ? 'Medication' : 'Appointments'}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        width: '100%',
                        padding: '10px 0',
                        border: 'none',
                        background: 'transparent',
                        font: 'inherit',
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                    <span style={{ flex: '0 0 62px', fontSize: 13, fontWeight: 700, color: '#4a3f33' }}>
                      {item.time ? formatTime(item.time) : 'Any time'}
                    </span>
                    <span
                      aria-hidden="true"
                      style={{
                        flex: '0 0 32px',
                        height: 32,
                        borderRadius: '50%',
                        display: 'grid',
                        placeItems: 'center',
                        background: item.kind === 'medication' ? '#eef0e3' : '#fbeff0',
                        color: item.kind === 'medication' ? '#5f6544' : '#9a5560',
                      }}
                    >
                      {item.kind === 'medication' ? <CapsuleIcon size={15} /> : <AppointmentIcon size={15} />}
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontWeight: 700, color: '#33291f', fontSize: 14.5 }}>{item.title}</span>
                      {item.sub && <span style={{ display: 'block', fontSize: 12.5, color: '#766858' }}>{item.sub}</span>}
                    </span>
                    <ChevronRight />
                    </button>
                  </li>
                ))}
            </ul>
          )}

          <button
            type="button"
            onClick={() => setIsSheetOpen(true)}
            style={{
              width: '100%',
              marginTop: 14,
              padding: '12px 16px',
              borderRadius: 999,
              border: 'none',
              background: '#33291f',
              color: '#fbf8f2',
              fontFamily: 'inherit',
              fontSize: 14.5,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Open daily log
          </button>
          <p style={{ margin: '8px 0 0', textAlign: 'center', fontSize: 12, color: '#776a5a' }}>
            Log symptoms, tests, period and notes for this day.
          </p>
        </section>
        )}
      </div>

      {isSheetOpen && (
        <div
          style={styles.backdrop}
          onClick={() => closeDailyLog()}
          role="presentation"
        >
          <div
            style={{
              ...styles.sheet,
              overflowY: 'auto',
              overscrollBehavior: 'contain',
              WebkitOverflowScrolling: 'touch',
              paddingBottom: 'calc(20px + env(safe-area-inset-bottom))',
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="calendar-day-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div style={styles.sheetHandle} />

            <div style={styles.sheetHeader}>
  <div style={{ minWidth: 0, flex: 1 }}>
    <p
      style={{
        margin: 0,
        color: '#9f6d47',
        fontSize: 12,
        fontWeight: 800,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
      }}
    >
      Daily overview
    </p>

    {/* === DATE WITH ARROWS ON EITHER SIDE === */}
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        marginTop: 8,
      }}
    >
      <button
        type="button"
        aria-label="View previous day"
        onClick={() => {
          const previousDate = new Date(selectedDate);
          previousDate.setDate(previousDate.getDate() - 1);
          setSelectedDate(previousDate);
        }}
        style={{
          width: 36,
          height: 36,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '1px solid #d8cebf',
          borderRadius: 999,
          background: '#fffdf9',
          color: '#443725',
          cursor: 'pointer',
          fontFamily: 'inherit',
          fontSize: 22,
          lineHeight: 1,
        }}
      >
        ‹
      </button>

      <h3
        id="calendar-day-title"
        style={{
          margin: 0,
          color: '#443725',
          fontFamily: "'DM Serif Text', serif",
          fontSize: 22,
          flex: 1,
          textAlign: 'center',
        }}
      >
        {format(selectedDate, 'EEEE, d MMMM')}
      </h3>

      <button
        type="button"
        aria-label="View next day"
        onClick={() => {
          const nextDate = new Date(selectedDate);
          nextDate.setDate(nextDate.getDate() + 1);
          setSelectedDate(nextDate);
        }}
        style={{
          width: 36,
          height: 36,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '1px solid #d8cebf',
          borderRadius: 999,
          background: '#fffdf9',
          color: '#443725',
          cursor: 'pointer',
          fontFamily: 'inherit',
          fontSize: 22,
          lineHeight: 1,
        }}
      >
        ›
      </button>
    </div>

    {/* === DYNAMIC CYCLE DAY (kept exactly as your original) === */}
    {getCycleDayForDate(profile, selectedDate) !== null && (
      <div style={{ marginTop: 6, color: '#766858', fontSize: 14, fontWeight: 700, textAlign: 'center' }}>
        Cycle day {getCycleDayForDate(profile, selectedDate)}
      </div>
    )}
  </div>

  <button
    type="button"
    onClick={() => closeDailyLog()}
    aria-label="Close day overview"
    style={{
      width: 36,
      height: 36,
      flexShrink: 0,
      border: '1px solid #d8cebf',
      borderRadius: 999,
      background: '#fffdf9',
      color: '#443725',
      cursor: 'pointer',
      fontFamily: 'inherit',
      fontSize: 22,
      lineHeight: 1,
    }}
  >
    ×
  </button>
</div>

            {/* Added: Period + Daily log sections (above Medication/Appts) */}
            {/* Added: Period + Daily log sections (above Medication/Appts) */}
<section style={showPeriodSection ? styles.sectionCard : { marginTop: 14 }}>
  {!showPeriodSection ? (
    <button
      type="button"
      onClick={() => setShowPeriodSection(true)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        width: '100%',
        padding: '14px 16px',
        border: '1px solid rgba(201,100,121,0.22)',
        borderRadius: 20,
        background: '#fdf4f5',
        color: '#33291f',
        fontFamily: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
      }}
    >
      <span aria-hidden="true" style={{ flex: '0 0 40px', height: 40, borderRadius: '50%', background: '#fbe6eb', display: 'grid', placeItems: 'center' }}>
        <svg width="18" height="18" viewBox="0 0 24 24"><path d="M12 2.5c3.6 4.6 6.5 8.4 6.5 12A6.5 6.5 0 0 1 5.5 14.5C5.5 10.9 8.4 7.1 12 2.5z" fill="#d77b8f" /><ellipse cx="9.6" cy="14" rx="1.6" ry="2.4" fill="#f6d3dc" /></svg>
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 15, fontWeight: 800 }}>Period</span>
        <span style={{ display: 'block', marginTop: 2, fontSize: 12.5, color: '#766858' }}>{periodMarkerForSelected ? 'This day is part of a saved period' : 'Log when your period started and how long it lasted'}</span>
      </span>
      <span style={{ flex: '0 0 auto', padding: '6px 12px', borderRadius: 999, background: '#fffdf9', border: '1px solid rgba(201,100,121,0.22)', color: '#9a5560', fontSize: 12.5, fontWeight: 800 }}>
        Add / edit
      </span>
    </button>
  ) : (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            color: '#443725',
          }}
        >
          <MiniDrop size={18} />
          <h4
            style={{
              margin: 0,
              fontFamily: "'DM Serif Text', serif",
              fontSize: 17,
            }}
          >
            Period tracking
          </h4>
        </div>

        {periodSaveStatus ? (
          <div
            style={{
              color: '#766858',
              fontSize: 13,
              fontWeight: 800,
              whiteSpace: 'nowrap',
            }}
          >
            {periodSaveStatus}
          </div>
        ) : (
          <div
            style={{
              color: '#766858',
              fontSize: 13,
              fontWeight: 700,
              whiteSpace: 'nowrap',
            }}
          >
            {periodMarkerForSelected ? 'Marked day' : 'Not marked'}
          </div>
        )}
      </div>

      <div
        style={{
          marginTop: 12,
          display: 'grid',
          gridTemplateColumns: '1fr',
          gap: 12,
        }}
      >
        <div>
          <label
            style={{
              display: 'block',
              color: '#766858',
              fontSize: 12,
              fontWeight: 800,
              marginBottom: 6,
            }}
          >
            Start date
          </label>
          <DateField
            label="Period start date"
            value={(() => {
              const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(periodStartDDMM);
              return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
            })()}
            onChange={(v) => {
              const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
              setPeriodStartDDMM(m ? `${m[3]}-${m[2]}-${m[1]}` : '');
            }}
            quick={['today', 'yesterday']}
          />
          <div
            style={{
              marginTop: 6,
              color: '#9f6d47',
              fontSize: 12,
              fontWeight: 700,
              lineHeight: 1.4,
            }}
          >
            
          </div>
        </div>

        <div>
          <label
            style={{
              display: 'block',
              color: '#766858',
              fontSize: 12,
              fontWeight: 800,
              marginBottom: 6,
            }}
          >
            Length (days)
          </label>
          <select
            value={periodLengthDays}
            onChange={(e) => {
              const value = e.target.value;
              setPeriodLengthDays(
                value === '' ? '' : Number(value),
              );
            }}
            style={{
              width: '100%',
              height: 40,
              border: '1px solid #d8cebf',
              borderRadius: 14,
              padding: '0 12px',
              background: '#fffdf9',
              color: '#443725',
              fontFamily: 'inherit',
              fontSize: 14,
              outline: 'none',
            }}
            aria-label="Period length in days"
          >
            <option value="">Select length</option>
            {Array.from({ length: 14 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n} day{n === 1 ? '' : 's'}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ marginTop: 12, display: 'flex', gap: 10 }}>
        <button
          type="button"
          onClick={savePeriod}
          disabled={periodLengthDays === ''}
          style={{
            flex: 1,
            height: 44,
            border: 'none',
            borderRadius: 999,
            background: '#33291f',
            color: '#fbf8f2',
            fontFamily: 'inherit',
            fontSize: 14,
            fontWeight: 700,
            cursor:
              periodLengthDays === '' ? 'not-allowed' : 'pointer',
            opacity: periodLengthDays === '' ? 0.75 : 1,
          }}
        >
          Save Period
        </button>

        <button
          type="button"
          onClick={() => {
            setPeriodLengthDays('');
            setPeriodSaveStatus('');
          }}
          style={{
            width: 110,
            height: 44,
            border: '1px solid #d8cebf',
            borderRadius: 16,
            background: '#fffdf9',
            color: '#443725',
            fontFamily: 'inherit',
            fontSize: 14,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Reset
        </button>

        {/* NEW: Clear Period – only shows on dates that already have period data */}
        {periodMarkerForSelected && (
          <button
            type="button"
            onClick={() => clearPeriod(selectedDate)}
            style={{
              width: 110,
              height: 44,
              border: '1px solid #d8cebf',
              borderRadius: 16,
              background: '#fffdf9',
              color: '#443725',
              fontFamily: 'inherit',
              fontSize: 14,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Clear Period
          </button>
        )}
      </div>
    </>
  )}
</section>
            <section style={styles.sectionCard}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                    color: '#443725',
                  }}
                >
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 999,
                      background: '#eaa4b8',
                      border: '1px solid #d7849f',
                      display: 'inline-block',
                    }}
                    aria-hidden="true"
                  />
                  <h4
                    style={{
                      margin: 0,
                      fontFamily: "'DM Serif Text', serif",
                      fontSize: 17,
                    }}
                  >
                    Daily log
                  </h4>
                </div>

                {dailySaveStatus ? (
                  <div
                    style={{
                      color: '#766858',
                      fontSize: 13,
                      fontWeight: 800,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {dailySaveStatus}
                  </div>
                ) : (
                  <div
                    style={{
                      color: '#766858',
                      fontSize: 13,
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {periodMarkerForSelected
                      ? 'Inside a saved period'
                      : 'Outside saved period'}
                  </div>
                )}
              </div>
              <style>{`
                .daily-log-sections > div {
                  margin: 0 !important;
                  padding: 14px 14px 16px !important;
                  border: 1px solid rgba(125,129,93,0.18) !important;
                  border-radius: 20px;
                  background: #fffdf9;
                  box-shadow: 0 6px 18px -16px rgba(51,41,31,0.45);
                }
                .daily-log-sections > div > label:first-child,
                .daily-log-sections > div > div:first-child > label:first-child {
                  color: #33291f !important;
                  font-size: 15px !important;
                  font-weight: 800 !important;
                }
              `}</style>
              <div className="daily-log-sections" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                
  <label
    style={{
      color: '#766858',
      fontSize: 14,
      fontWeight: 800,
      display: 'block',
      marginBottom: 8,
    }}
  >
    Log sex
  </label>

  <div style={{ display: 'flex', gap: 12 }}>
    {/* Unprotected */}
    <button
      onClick={() =>
        setSexualActivity(sexualActivity === 'Unprotected' ? '' : 'Unprotected')
      }
      style={{
        flex: 1,
        padding: '12px',
        background: sexualActivity === 'Unprotected' ? '#fbeff0' : '#fffdf9',
        color: '#33291f',
        border: sexualActivity === 'Unprotected' ? '1.5px solid #e58aa3' : '1px solid rgba(125,129,93,0.25)',
        borderRadius: 999,
        fontSize: 14,
        fontWeight: 700,
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        fontFamily: 'inherit',
      }}
      aria-pressed={sexualActivity === 'Unprotected'}
    >
      <MiniHeart size={15} /> Unprotected
    </button>

    {/* Protected */}
    <button
      onClick={() =>
        setSexualActivity(sexualActivity === 'Protected' ? '' : 'Protected')
      }
      style={{
        flex: 1,
        padding: '12px',
        background: sexualActivity === 'Protected' ? '#eef3f8' : '#fffdf9',
        color: '#33291f',
        border: sexualActivity === 'Protected' ? '1.5px solid #8fa9c4' : '1px solid rgba(125,129,93,0.25)',
        borderRadius: 999,
        fontSize: 14,
        fontWeight: 700,
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        fontFamily: 'inherit',
      }}
      aria-pressed={sexualActivity === 'Protected'}
    >
      <MiniShield size={15} /> Protected
    </button>
  </div>
  </div>

{/* Symptoms multi-select */}
<div>
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    }}
  >
    <label
      style={{
        color: '#766858',
        fontSize: 14,
        fontWeight: 800,
      }}
    >
      Symptoms
    </label>
    <button
      type="button"
      onClick={() => setIsSymptomsOpen((prev) => !prev)}
      style={{
        background: '#fffdf9',
        color: '#4f5a2f',
        border: '1px solid rgba(125,129,93,0.35)',
        borderRadius: 900,
        padding: '6px 12px',
        fontSize: 12,
        fontWeight: 800,
      }}
    >
      
      {isSymptomsOpen ? 'Hide' : '+ Add symptoms'}
    </button>
    
  </div>

  {!isSymptomsOpen && loggedTodayIds.length > 0 && (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
    {loggedTodayIds.map((opt) => {
      const entry = symptomLogs.find(
        (log) =>
          log.userId === 'demo_user' &&
          log.date === selectedDateStr &&
          log.symptomId === opt
      );

      const severityText = formatSeverity(entry?.severity);
      const durationText = formatDuration(
        entry?.durationPreset,
        entry?.durationOtherText
      );
      const details = [severityText, durationText].filter(Boolean).join(' · ');

      return (
        <span
          key={opt}
          style={{
            background: '#f3efe5',
            color: '#443725',
            borderRadius: 999,
            padding: '8px 10px',
            fontSize: 12,
            fontWeight: 800,
            display: 'inline-flex',
            alignItems: 'baseline',
            gap: 4,
          }}
        >
          {opt}
          {details && (
            <span
              style={{
                fontWeight: 500,
                fontSize: 11,
                color: '#8a7a63',
              }}
            >
              ({details})
            </span>
          )}
        </span>
      );
    })}
  </div>
)}

  {isSymptomsOpen && (
    <div>
      {symptomGroups.map((group) => (
        <div key={group.label} style={{ marginBottom: 10 }}>
          {group.label && (
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: '#8a7a63',
                marginBottom: 6,
                marginTop: 6,
              }}
            >
              {group.label}
            </div>
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {group.options.map((opt) => {
              const active = loggedTodayIds.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => openSymptom(opt)}
                  aria-pressed={active}
                  style={{
                    border: active ? '1.5px solid #7d815d' : '1px solid rgba(125,129,93,0.25)',
                    borderRadius: 999,
                    padding: '8px 14px',
                    background: active ? '#eef0e3' : '#fffdf9',
                    color: '#443725',
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  )}

{modalOpen && activeSymptom && (
  <SymptomLogModal
    open={modalOpen}
    dateLabel={isSameDay(selectedDate, new Date()) ? 'Today' : format(selectedDate, 'EEEE d MMMM')}
    symptomName={activeSymptom.name}
    loggedEntry={activeLoggedEntry}
    onCancel={() => setModalOpen(false)}
    onSave={(fields: SymptomSaveFields) => {
      try {
        if (!activeSymptomId) return;
        upsertLog({
          symptomId: activeSymptomId,
          userId: "demo_user",
          date: selectedDateStr,
          fields,
        });
        setModalOpen(false);
      } catch (err) {
        console.error(err);
        void tell("That symptom didn't save", "Please try again. If it keeps happening, close the app and open it again.");
      }
    }}
  />
)}

</div>


{/* Supplements */}
<div>
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 6,
    }}
  >
    <label style={{ color: '#766858', fontSize: 14, fontWeight: 800 }}>
      Supplements
    </label>
    <button
      type="button"
      onClick={() => setIsSupplementsOpen((prev) => !prev)}
      style={{
        border: '1px solid rgba(125,129,93,0.35)',
        borderRadius: 999,
        padding: '6px 12px',
        background: '#fffdf9',
        color: '#4f5a2f',
        fontSize: 12,
        fontWeight: 800,
        cursor: 'pointer',
      }}
    >
      {isSupplementsOpen ? 'Hide' : '+ Add supplements'}
    </button>
  </div>

  {isSupplementsOpen && (
    <div style={{ marginBottom: 10 }}>
      {supplementGroups.map((group) => (
        <div key={group.label} style={{ marginBottom: 10 }}>
          <p
            style={{
              fontSize: 12,
              fontWeight: 800,
              color: '#766858',
              marginBottom: 6,
            }}
          >
            {group.label}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {group.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() =>
                  setSupplements((prev) =>
                    prev.includes(opt) ? prev.filter((s) => s !== opt) : [...prev, opt]
                  )
                }
                aria-pressed={supplements.includes(opt)}
                style={{
                  border: '1px solid #d8cebf',
                  borderRadius: 999,
                  padding: '8px 10px',
                  background: supplements.includes(opt) ? '#f3efe5' : '#efe6d4',
                  color: '#443725',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )}

  {!isSupplementsOpen && supplements.length > 0 && (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
      {supplements.map((opt) => (
        <span
          key={opt}
          style={{
            border: '1px solid #d8cebf',
            borderRadius: 999,
            padding: '6px 10px',
            background: '#f3efe5',
            color: '#443725',
            fontSize: 12,
            fontWeight: 800,
          }}
        >
          {opt}
        </span>
      ))}
    </div>
  )}
</div>

                {/* Cervical mucus */}
                <div>
                  <label
                    style={{
                      display: 'block',
                      color: '#766858',
                      fontSize: 14,
                      fontWeight: 800,
                      marginBottom: 8,
                    }}
                  >
                    Cervical mucus
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {mucusOptions.map((opt) => {
                      const active = cervicalMucus === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setCervicalMucus(active ? '' : opt)}
                          style={{
                            border: active ? '1.5px solid #7d815d' : '1px solid rgba(125,129,93,0.25)',
                            borderRadius: 999,
                            padding: '8px 14px',
                            background: active ? '#eef0e3' : '#fffdf9',
                            color: '#443725',
                            cursor: 'pointer',
                            fontFamily: 'inherit',
                            fontSize: 13,
                            fontWeight: 700,
                          }}
                          aria-pressed={active}
                        >
                          {opt === 'Raw Egg white' ? 'Raw egg white' : opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <DailyHealthLog part="drinks" dateKey={getDateKey(selectedDate)} key={`drinks-${getDateKey(selectedDate)}`} />

                {/* BBT (one reading per date) */}
<div id="bbt-log" style={{ scrollMarginTop: 16 }}>
  <label style={{ display: 'block', color: '#766858', fontSize: 14, fontWeight: 800, marginBottom: 6 }}>
    BBT
  </label>
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
    <input
      value={bbt}
      onChange={(e) => setBbt(formatBbtTyping(e.target.value, bbtUnit))}
      placeholder="36.6"
      inputMode="decimal"
      aria-label="Temperature"
      style={{
        width: 78,
        height: 42,
        border: '1px solid #d8cebf',
        borderRadius: 12,
        padding: '0 10px',
        background: '#fffdf9',
        color: '#443725',
        fontFamily: 'inherit',
        fontSize: 16,
        outline: 'none',
      }}
    />
    <button
      type="button"
      onClick={() => setBbtUnit('C')}
      style={{
        height: 42,
        padding: '0 10px',
        border: bbtUnit === 'C' ? '1.5px solid #7d815d' : '1px solid rgba(125,129,93,0.25)',
        borderRadius: 12,
        background: bbtUnit === 'C' ? '#eef0e3' : '#fffdf9',
        color: '#443725',
        fontSize: 12,
        fontWeight: 700,
        cursor: 'pointer',
      }}
    >
      °C
    </button>
    <button
      type="button"
      onClick={() => setBbtUnit('F')}
      style={{
        height: 42,
        padding: '0 10px',
        border: bbtUnit === 'F' ? '1.5px solid #7d815d' : '1px solid rgba(125,129,93,0.25)',
        borderRadius: 12,
        background: bbtUnit === 'F' ? '#eef0e3' : '#fffdf9',
        color: '#443725',
        fontSize: 12,
        fontWeight: 700,
        cursor: 'pointer',
      }}
    >
      °F
    </button>
    <TimeField compact value={bbtTime} onChange={setBbtTime} label="Time taken" placeholder="Time" />
  </div>

  {/* When it was taken, and anything that might have affected it */}
  <div>
    {(() => {
      const usual = usualBbtTime(dailyLogs, getDateKey(selectedDate));
      if (!usual) return (
        <p style={{ margin: '6px 0 0', fontSize: 12.5, lineHeight: 1.5, color: '#766858' }}>
          Try to take it at the same time each morning, before you get up.
        </p>
      );
      const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
      const off = bbtTime ? Math.abs(toMin(bbtTime) - toMin(usual)) : 0;
      return (
        <p style={{ margin: '6px 0 0', fontSize: 12.5, lineHeight: 1.5, color: off > 60 ? '#86684a' : '#766858', fontWeight: off > 60 ? 700 : 400 }}>
          {off > 60
            ? `That's over an hour from your usual time (around ${formatTimeFriendly(usual)}), so this reading may be a little off.`
            : `You usually take it around ${formatTimeFriendly(usual)}.`}
        </p>
      );
    })()}
  </div>
  <div style={{ marginTop: 12 }}>
    <span style={{ display: 'block', color: '#766858', fontSize: 13, fontWeight: 800, marginBottom: 6 }}>Anything that might have affected it?</span>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {BBT_FACTORS.map((f) => {
        const on = bbtFactors.includes(f);
        return (
          <button
            key={f}
            type="button"
            aria-pressed={on}
            onClick={() => setBbtFactors((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]))}
            style={{
              border: on ? '1.5px solid #7d815d' : '1px solid rgba(125,129,93,0.25)',
              borderRadius: 999,
              padding: '8px 12px',
              background: on ? '#eef0e3' : '#fffdf9',
              color: '#443725',
              cursor: 'pointer',
              fontFamily: 'inherit',
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            {f}
          </button>
        );
      })}
    </div>
    <p style={{ margin: '6px 0 0', fontSize: 12.5, lineHeight: 1.5, color: '#766858' }}>
      These readings show with an amber ring on your chart, so you know to take them with a pinch of salt.
    </p>
  </div>
  <button
  type="button"
  onClick={() => {
    setBbtTrendUnit(bbtUnit);
    setShowBbtTrend(true);
  }}
  style={{
    display: 'inline-block',
    marginTop: 9,
    padding: 0,
    border: 'none',
    background: 'transparent',
    color: '#766858',
    fontFamily: 'inherit',
    fontSize: 13,
    fontWeight: 800,
    textDecoration: 'underline',
    textUnderlineOffset: 3,
    cursor: 'pointer',
  }}
>
  View your BBT trend
</button>

{showBbtTrend && (
  <div
    style={{
      marginTop: 12,
      padding: 14,
      border: '1px solid #d8cebf',
      borderRadius: 18,
      background: '#faf6ee',
    }}
  >
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        marginBottom: 10,
      }}
    >
      <div>
        <div
          style={{
            color: '#443725',
            fontSize: 15,
            fontWeight: 700,
          }}
        >
          Your BBT trend
        </div>

        <div
          style={{
            marginTop: 3,
            color: '#766858',
            fontSize: 12,
          }}
        >
          Saved readings shown in date order
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          gap: 5,
          flexShrink: 0,
        }}
      >
        {(['C', 'F'] as const).map((unit) => (
          <button
            key={unit}
            type="button"
            onClick={() => setBbtTrendUnit(unit)}
            style={{
              height: 30,
              padding: '0 9px',
              border:
                bbtTrendUnit === unit
                  ? '2px solid #443725'
                  : '1px solid #d8cebf',
              borderRadius: 11,
              background:
                bbtTrendUnit === unit
                  ? '#e9ddc8'
                  : '#efe6d4',
              color: '#443725',
              fontFamily: 'inherit',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            °{unit}
          </button>
        ))}
      </div>
    </div>

    <BbtTrendChart
      dailyLogs={dailyLogs}
      unit={bbtTrendUnit}
    />
    <div
      style={{
        marginTop: 18,
        padding: '14px 16px',
        border: '1px solid #d8cebf',
        borderRadius: 16,
        background: '#f7f1e6',
        color: '#443725',
      }}
    >
      <div
        style={{
          fontSize: 14,
          fontWeight: 700,
          marginBottom: 8,
        }}
      >
        When did I likely ovulate?
      </div>

      {ovulations.length ? (() => {
        const latest = ovulations[ovulations.length - 1];
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 17, fontWeight: 800, color: '#33291f' }}>
              <MiniOvulation size={18} /> {niceDay(latest.date)}
            </div>
            {latest.from !== latest.to && (
              <div style={{ fontSize: 13, color: '#766858' }}>
                Most likely between {niceDay(latest.from, false)} and {niceDay(latest.to, false)}.
              </div>
            )}
            <div style={{ fontSize: 13.5, lineHeight: 1.5 }}>{basisText(latest)}</div>
            {ovulations.length > 1 && (
              <div style={{ fontSize: 12.5, color: '#766858' }}>
                Earlier: {ovulations.slice(0, -1).slice(-3).reverse().map((o) => niceDay(o.date, false)).join(', ')}
              </div>
            )}
          </div>
        );
      })() : (
        <div style={{ fontSize: 13.5, lineHeight: 1.5, marginBottom: 8 }}>
          Not enough to go on yet. Log a positive LH test, or about 9 mornings of temperatures, and we'll show your likely ovulation day here.
        </div>
      )}

      <p
        style={{
          margin: 0,
          color: '#766858',
          fontSize: 12,
          lineHeight: 1.6,
        }}
      >
        Temperature and LH patterns can vary, particularly during fertility
        treatment. This information is for tracking only—follow your clinic’s
        guidance.
      </p>
    </div>
    <button
      type="button"
      onClick={() => setShowBbtTrend(false)}
      style={{
        marginTop: 14,
        padding: 0,
        border: 'none',
        background: 'transparent',
        color: '#766858',
        fontFamily: 'inherit',
        fontSize: 13,
        fontWeight: 800,
        textDecoration: 'underline',
        textUnderlineOffset: 3,
        cursor: 'pointer',
      }}
    >
      Back to daily log
    </button>
  </div>
)}
</div>

                <DailyHealthLog part="sleep" dateKey={getDateKey(selectedDate)} key={`sleep-${getDateKey(selectedDate)}`} />

                {/* Flow & spotting */}
                <div>
                  <label
                    style={{
                      display: 'block',
                      color: '#766858',
                      fontSize: 14,
                      fontWeight: 800,
                      marginBottom: 8,
                    }}
                  >
                    Flow & Spotting
                  </label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {flowSpottingOptions.map((opt) => {
                      const active = flowSpotting === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() =>
                            setFlowSpotting((current) => (current === opt ? '' : opt))
                          }
                          style={{
                            border: active ? '1.5px solid #7d815d' : '1px solid rgba(125,129,93,0.25)',
                            borderRadius: 999,
                            padding: '8px 14px',
                            background: active ? '#eef0e3' : '#fffdf9',
                            color: '#443725',
                            cursor: 'pointer',
                            fontFamily: 'inherit',
                            fontSize: 13,
                            fontWeight: 700,
                          }}
                          aria-pressed={active}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ marginTop: 10 }}>
                    <label
                      style={{
                        display: 'block',
                        color: '#766858',
                        fontSize: 14,
                        fontWeight: 800,
                        marginBottom: 6,
                      }}
                    >
                      Flow colour
                    </label>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {flowColorOptions.map((opt) => {
                        const active = flowColor === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setFlowColor((current) => (current === opt ? '' : opt))
                            }
                            style={{
                              border: active ? '1.5px solid #7d815d' : '1px solid rgba(125,129,93,0.25)',
                              borderRadius: 999,
                              padding: '8px 14px',
                              background: active ? '#eef0e3' : '#fffdf9',
                              color: '#443725',
                              cursor: 'pointer',
                              fontFamily: 'inherit',
                              fontSize: 13,
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 8,
                            }}
                            aria-pressed={active}
                          >
                            <span
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: 999,
                                background:
                                  opt === 'Brown'
                                    ? '#8b5a3c'
                                    : opt === 'Light pink'
                                      ? '#f2b4c7'
                                      : '#d14a4a',
                                border: '1px solid #d8cebf',
                              }}
                              aria-hidden="true"
                            />
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
{/* Ovulation & Pregnancy Tests */}
<div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid rgba(125,129,93,0.18)' }}>
  <label style={{ display: 'block', color: '#766858', fontSize: 14, fontWeight: 800, marginBottom: 10 }}>
    Tests
  </label>
  <div style={{ display: 'grid', gap: 12 }}>
    <TestCard
      title="Ovulation (LH)"
      accent="#8fa9c4"
      soft="#eef3f8"
      ink="#4f6f8f"
      value={ovulationTest}
      onValue={setOvulationTest}
      photo={ovulationTestPhoto}
      onPickPhoto={(src) => setCropRequest({ kind: 'ovulation', src })}
      onAdjustPhoto={() => ovulationTestPhoto && setCropRequest({ kind: 'ovulation', src: ovulationTestPhoto })}
      onRemovePhoto={() => setOvulationTestPhoto(null)}
      onCompare={() => setProgressionKind('ovulation')}
    />
    <TestCard
      title="Pregnancy test"
      accent="#e58aa3"
      soft="#fbeff0"
      ink="#9a5560"
      value={pregnancyTest}
      onValue={setPregnancyTest}
      photo={pregnancyTestPhoto}
      onPickPhoto={(src) => setCropRequest({ kind: 'pregnancy', src })}
      onAdjustPhoto={() => pregnancyTestPhoto && setCropRequest({ kind: 'pregnancy', src: pregnancyTestPhoto })}
      onRemovePhoto={() => setPregnancyTestPhoto(null)}
      onCompare={() => setProgressionKind('pregnancy')}
    >
  <section style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(125,129,93,0.14)' }}>
  {!showTestDateSection ? (
    <button
      type="button"
      onClick={() => setShowTestDateSection(true)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        width: '100%',
        padding: '2px 0',
        border: 'none',
        background: 'none',
        color: '#33291f',
        fontFamily: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
      }}
    >
      <span aria-hidden="true" style={{ flex: '0 0 34px', height: 34, borderRadius: 12, background: '#f6ead9', display: 'grid', placeItems: 'center' }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9f6d47" strokeWidth="2" strokeLinecap="round"><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M8 3v4M16 3v4M4 10h16" /><path d="M12 13.5v3M10.5 15h3" /></svg>
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 14.5, fontWeight: 700 }}>Official test date</span>
        <span style={{ display: 'block', marginTop: 2, fontSize: 12.5, color: '#766858' }}>{testDate ? `Saved: ${format(parseLocalDate(testDate) ?? new Date(), 'EEEE d MMMM')}` : 'The date your clinic gives you'}</span>
      </span>
      <span style={{ flex: '0 0 auto', color: '#9f6d47', fontSize: 13, fontWeight: 700 }}>
        {testDate ? 'Edit' : 'Add'} →
      </span>
    </button>
  ) : (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#33291f' }}>
          <span aria-hidden="true" style={{ flex: '0 0 34px', height: 34, borderRadius: 12, background: '#f6ead9', display: 'grid', placeItems: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9f6d47" strokeWidth="2" strokeLinecap="round"><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M8 3v4M16 3v4M4 10h16" /><path d="M12 13.5v3M10.5 15h3" /></svg>
          </span>
          <h4 style={{ margin: 0, fontSize: 14.5, fontWeight: 700 }}>
            Official test date
          </h4>
        </div>

        {testDateSaveStatus ? (
          <div style={{ color: '#766858', fontSize: 13, fontWeight: 800, whiteSpace: 'nowrap' }}>
            {testDateSaveStatus}
          </div>
        ) : (
          <div style={{ color: '#766858', fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}>
            {testDate ? 'Date set' : 'Not set'}
          </div>
        )}
      </div>

      <div style={{ marginTop: 12 }}>
        <DateField value={testDate} onChange={setTestDate} label="Test date" quick={['nextWeek']} />
      </div>

      <div style={{ marginTop: 12, display: 'flex', gap: 10 }}>
        <button
          type="button"
          onClick={saveTestDate}
          disabled={!testDate}
          style={{
            flex: 1,
            height: 44,
            border: 'none',
            borderRadius: 16,
            background: !testDate ? '#e9e2cf' : '#6c7150',
            color: !testDate ? '#9a8f7e' : '#fffaf1',
            fontFamily: 'inherit',
            fontSize: 14,
            fontWeight: 700,
            cursor: !testDate ? 'not-allowed' : 'pointer',
            opacity: !testDate ? 0.75 : 1,
          }}
        >
          Save test date
        </button>

        {testDate && (
          <button
            type="button"
            onClick={clearTestDate}
            style={{
              width: 110,
              height: 44,
              border: '1px solid #d8cebf',
              borderRadius: 16,
              background: '#fffdf9',
              color: '#443725',
              fontFamily: 'inherit',
              fontSize: 14,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Clear
          </button>
        )}
      </div>
    </>
  )}
</section>
    </TestCard>
  </div>
</div>
{(() => {
  const selectedLog = dailyLogs[getDateKey(selectedDate)];
  const selectedDateStr = format(selectedDate, "yyyy-MM-dd");
  const savedMood = selectedLog?.mood?.trim();
  const savedMoodNote = selectedLog?.moodNote?.trim();

  if (!savedMood) return null;

  return (
    <div
      style={{
        marginBottom: 16,
        padding: 14,
        background: '#f8f3e9',
        border: '1px solid #e3d8c4',
        borderRadius: 14,
      }}
    >
      <div
        style={{
          color: '#766858',
          fontSize: 14,
          fontWeight: 800,
          marginBottom: 6,
        }}
      >
        Mood
      </div>

      <div
        style={{
          color: '#443725',
          fontSize: 14,
          fontWeight: 700,
        }}
      >
        {MOOD_EMOJIS[savedMood] ? <><Icon name={MOOD_EMOJIS[savedMood]} size={18} /> {savedMood}</> : savedMood}
      </div>

      {savedMoodNote && (
        <div
          style={{
            color: '#766858',
            fontSize: 13,
            lineHeight: 1.5,
            marginTop: 6,
            whiteSpace: 'pre-wrap',
          }}
        >
          {savedMoodNote}
        </div>
      )}
    </div>
  );
})()}
                <DailyHealthLog part="bp" dateKey={getDateKey(selectedDate)} key={`bp-${getDateKey(selectedDate)}`} />

                {/* Notes */}
                <div>
                  <label
                    style={{
                      display: 'block',
                      color: '#766858',
                      fontSize: 12,
                      fontWeight: 800,
                      marginBottom: 6,
                    }}
                  >
                    Notes
                  </label>
                  <textarea
                    aria-label="Notes for this day"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    style={{
                      width: '100%',
                      border: '1px solid #d8cebf',
                      borderRadius: 14,
                      padding: '10px 12px',
                      background: '#fffdf9',
                      color: '#443725',
                      fontFamily: 'inherit',
                      fontSize: 14,
                      outline: 'none',
                      resize: 'vertical',
                    }}
                  />
                  
                </div>

                
              </div>
            </section>

            <section style={styles.sectionCard}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  color: '#443725',
                }}
              >
                <CapsuleIcon size={18} />
                <h4
                  style={{
                    margin: 0,
                    fontFamily: "'DM Serif Text', serif",
                    fontSize: 17,
                  }}
                >
                  Medication
                </h4>
              </div>

              {selectedMedications.length === 0 ? (
                <p
                  style={{
                    margin: '12px 0 0',
                    color: '#766858',
                    fontSize: 14,
                  }}
                >
                  No medication scheduled for this day.
                </p>
              ) : (
                selectedMedications.map((medication) => (
                  <button
                    type="button"
                    key={medication.id}
                    onClick={() => goToItem('medication', medication.id)}
                    aria-label={`${medication.name}, open in Medication`}
                    style={{ ...styles.item, width: '100%', border: 'none', borderTop: styles.item.borderTop, background: 'transparent', font: 'inherit', textAlign: 'left', cursor: 'pointer', alignItems: 'center' }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <p
                        style={{
                          margin: 0,
                          color: '#443725',
                          fontWeight: 800,
                        }}
                      >
                        {medication.name}
                      </p>

                      {(medication.dose || medication.route) && (
                        <p
                          style={{
                            margin: '4px 0 0',
                            color: '#9f6d47',
                            fontSize: 13,
                          }}
                        >
                          {[medication.dose, medication.route]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}

                      {medication.times?.length > 0 && (
                        <p
                          style={{
                            margin: '5px 0 0',
                            color: '#766858',
                            fontSize: 13,
                          }}
                        >
                          {medication.times
                            .map(formatTime)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                    <ChevronRight />
                  </button>
                ))
              )}
            </section>
            <section style={styles.sectionCard}>
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: 9,
      color: '#443725',
    }}
  >
    <AppointmentIcon size={18} />

    <h4
      style={{
        margin: 0,
        fontFamily: "'DM Serif Text', serif",
        fontSize: 17,
      }}
    >
      Appointments
    </h4>
  </div>

  {selectedAppointments.length === 0 ? (
    <p
      style={{
        margin: '12px 0 0',
        color: '#766858',
        fontSize: 14,
      }}
    >
      No appointments scheduled for this day.
    </p>
  ) : (
    selectedAppointments.map((appointment) => {
      const hasEggCollectionResults =
        appointment.eggsCollected !== undefined &&
        appointment.eggsCollected !== '' ||
        appointment.eggsMature !== undefined &&
        appointment.eggsMature !== '' ||
        appointment.eggsFertilised !== undefined &&
        appointment.eggsFertilised !== '' ||
        appointment.blastocysts !== undefined &&
        appointment.blastocysts !== '';

      const hasDocuments =
        Array.isArray(appointment.documents) &&
        appointment.documents.length > 0;

      return (
        <button
          type="button"
          key={appointment.id}
          onClick={() => goToItem('appointments', appointment.id)}
          aria-label={`${appointment.type}, open in Appointments`}
          style={{ ...styles.item, width: '100%', border: 'none', borderTop: styles.item.borderTop, background: 'transparent', font: 'inherit', textAlign: 'left', cursor: 'pointer', alignItems: 'center' }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <p
              style={{
                margin: 0,
                color: '#443725',
                fontWeight: 800,
              }}
            >
              {appointment.type}
            </p>

            <p
              style={{
                margin: '4px 0 0',
                color: '#9f6d47',
                fontSize: 13,
              }}
            >
              {formatTime(appointment.time)}
              {appointment.clinic ? ` · ${appointment.clinic}` : ''}
            </p>

            {appointment.location && (
              <p
                style={{
                  margin: '5px 0 0',
                  color: '#766858',
                  fontSize: 13,
                }}
              >
                {appointment.location}
              </p>
            )}

            {appointment.hcgResult !== undefined &&
              appointment.hcgResult !== '' && (
                <div
                  style={{
                    marginTop: 10,
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: '#f4eee5',
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      color: '#443725',
                      fontSize: 13,
                      fontWeight: 800,
                    }}
                  >
                    HCG result
                  </p>

                  <p
                    style={{
                      margin: '4px 0 0',
                      color: '#766858',
                      fontSize: 13,
                    }}
                  >
                    {appointment.hcgResult}
                  </p>
                </div>
              )}

            {hasEggCollectionResults && (
              <div
                style={{
                  marginTop: 10,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: '#f4eee5',
                }}
              >
                <p
                  style={{
                    margin: 0,
                    color: '#443725',
                    fontSize: 13,
                    fontWeight: 800,
                  }}
                >
                  Egg collection results
                </p>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: '7px 12px',
                    marginTop: 8,
                  }}
                >
                  {appointment.eggsCollected !== undefined &&
                    appointment.eggsCollected !== '' && (
                      <p
                        style={{
                          margin: 0,
                          color: '#766858',
                          fontSize: 13,
                        }}
                      >
                        Collected:{' '}
                        <strong style={{ color: '#443725' }}>
                          {appointment.eggsCollected}
                        </strong>
                      </p>
                    )}

                  {appointment.eggsMature !== undefined &&
                    appointment.eggsMature !== '' && (
                      <p
                        style={{
                          margin: 0,
                          color: '#766858',
                          fontSize: 13,
                        }}
                      >
                        Mature:{' '}
                        <strong style={{ color: '#443725' }}>
                          {appointment.eggsMature}
                        </strong>
                      </p>
                    )}

                  {appointment.eggsFertilised !== undefined &&
                    appointment.eggsFertilised !== '' && (
                      <p
                        style={{
                          margin: 0,
                          color: '#766858',
                          fontSize: 13,
                        }}
                      >
                        Fertilised:{' '}
                        <strong style={{ color: '#443725' }}>
                          {appointment.eggsFertilised}
                        </strong>
                      </p>
                    )}

                  {appointment.blastocysts !== undefined &&
                    appointment.blastocysts !== '' && (
                      <p
                        style={{
                          margin: 0,
                          color: '#766858',
                          fontSize: 13,
                        }}
                      >
                        Blastocysts:{' '}
                        <strong style={{ color: '#443725' }}>
                          {appointment.blastocysts}
                        </strong>
                      </p>
                    )}
                </div>
              </div>
            )}

            {hasDocuments && (
              <div
                style={{
                  marginTop: 10,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: '#f4eee5',
                }}
              >
                <p
                  style={{
                    margin: 0,
                    color: '#443725',
                    fontSize: 13,
                    fontWeight: 800,
                  }}
                >
                  Documents
                </p>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: 7,
                    marginTop: 8,
                  }}
                >
                  {appointment.documents!.map((document) => (
                    <a
                      key={document.id}
                      href={document.dataUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        color: '#9f6d47',
                        fontSize: 13,
                        fontWeight: 700,
                        textDecoration: 'underline',
                        textUnderlineOffset: 3,
                        overflowWrap: 'anywhere',
                      }}
                    >
                      Open {document.name}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {appointment.notes && (
              <p
                style={{
                  margin: '10px 0 0',
                  color: '#766858',
                  fontSize: 13,
                  lineHeight: 1.5,
                }}
              >
                {appointment.notes}
              </p>
            )}
          </div>
          <ChevronRight />
        </button>
      );
    })
  )}
</section>
            <button
  type="button"
  onClick={() => {
    if (saveDailyLog(selectedDate)) {
      setIsSheetOpen(false);
    }
  }}
  style={{
    position: 'sticky',
    bottom: 0,
    marginTop: 20,
    width: '100%',
    padding: '14px',
    background: '#33291f',
    color: '#fbf8f2',
    border: 'none',
    borderRadius: 999,
    fontSize: 15,
    fontWeight: 700,
    fontFamily: 'inherit',
    cursor: 'pointer',
    boxShadow: '0 -10px 20px -6px #fbf8f2, 0 10px 24px -12px rgba(51,41,31,0.6)',
  }}
>
  Save
</button>
          </div>
          
        </div>
        
      )}
      {cropRequest && (
        <TestPhotoCropper
          src={cropRequest.src}
          title={cropRequest.kind === 'ovulation' ? 'Ovulation (LH) test' : 'Pregnancy test'}
          accent={cropRequest.kind === 'ovulation' ? '#5f7f9f' : '#9a5560'}
          onCancel={() => setCropRequest(null)}
          onDone={(strip) => {
            if (cropRequest.kind === 'ovulation') setOvulationTestPhoto(strip);
            else setPregnancyTestPhoto(strip);
            setCropRequest(null);
          }}
        />
      )}
      {progressionKind && (
        <TestLineProgression
          title={progressionKind === 'ovulation' ? 'Ovulation (LH) tests' : 'Pregnancy tests'}
          accent={progressionKind === 'ovulation' ? '#5f7f9f' : '#9a5560'}
          soft={progressionKind === 'ovulation' ? '#eef3f8' : '#fbeff0'}
          entries={(() => {
            const byDate: Record<string, { date: string; photo: string; result?: string }> = {};
            Object.entries(dailyLogs).forEach(([date, log]) => {
              const photo = progressionKind === 'ovulation' ? log?.ovulationTestPhoto : log?.pregnancyTestPhoto;
              const result = progressionKind === 'ovulation' ? log?.ovulationTest : log?.pregnancyTest;
              if (photo) byDate[date] = { date, photo, result: result || undefined };
            });
            const key = getDateKey(selectedDate);
            const current = progressionKind === 'ovulation' ? ovulationTestPhoto : pregnancyTestPhoto;
            const currentResult = progressionKind === 'ovulation' ? ovulationTest : pregnancyTest;
            if (current) byDate[key] = { date: key, photo: current, result: currentResult || undefined };
            else delete byDate[key];
            return Object.values(byDate);
          })()}
          onClose={() => setProgressionKind(null)}
        />
      )}
    </div>
  );
}
