import { addDays, format, startOfWeek } from 'date-fns';
import { getDosesForDate } from './HomeMedicationSummary';
import { readAppointments } from './HomeAppointmentSummary';
import { MiniCalendar, MiniPeriodDay, PeriodDropBehind, MiniHeart, MiniMucus, MiniShield, MiniSupplement, MiniSymptom, MiniSyringe, MiniOvulation, MiniRise, MiniTest, readBbtRiseDates, readOvulationDates, readSymptomDates } from './LogIcons';

const PERIOD_RANGES_STORAGE_KEY = 'ivf-period-ranges';
const CYCLE_LOGS_STORAGE_KEY = 'ivf-cycle-logs';

type PeriodRange = {
  start: string;
  lengthDays: number;
};

type DailyLog = {
  sexualActivity?: 'Unprotected' | 'Protected';
  ovulationTest?: 'Negative' | 'Positive' | string;
  pregnancyTest?: 'Negative' | 'Positive' | string;
  symptoms?: string[];
  supplements?: string[];
  cervicalMucus?: string;
};

type HomeWeekCalendarProps = {
  onSelectDate: (dateKey: string) => void;
  /** When the section heading above already says "This week". */
  hideTitle?: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseDDMMYYYY(value: string): Date | null {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value);
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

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

function readPeriodRanges(): PeriodRange[] {
  try {
    const saved = localStorage.getItem(PERIOD_RANGES_STORAGE_KEY);
    if (!saved) return [];

    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item) => isRecord(item))
      .map((item) => {
        const start =
          typeof item.start === 'string' ? item.start : '';

        const lengthDays =
          typeof item.lengthDays === 'number'
            ? item.lengthDays
            : Number(item.lengthDays);

        return { start, lengthDays };
      })
      .filter(
        (range) =>
          Boolean(range.start) &&
          Number.isFinite(range.lengthDays) &&
          Number.isInteger(range.lengthDays) &&
          range.lengthDays >= 1 &&
          range.lengthDays <= 3650,
      );
  } catch {
    return [];
  }
}

function readDailyLogs(): Record<string, DailyLog> {
  try {
    const saved = localStorage.getItem(CYCLE_LOGS_STORAGE_KEY);
    if (!saved) return {};

    const parsed: unknown = JSON.parse(saved);
    if (!isRecord(parsed)) return {};

    return parsed as Record<string, DailyLog>;
  } catch {
    return {};
  }
}

function periodDateCovered(
  ranges: PeriodRange[],
  date: Date,
): boolean {
  const candidateKey = format(date, 'yyyy-MM-dd');

  for (const range of ranges) {
    const startDate = parseDDMMYYYY(range.start);
    if (!startDate) continue;

    const endDate = addDays(startDate, range.lengthDays - 1);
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

export default function HomeWeekCalendar({
  onSelectDate,
  hideTitle = false,
}: HomeWeekCalendarProps) {
  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });

  const weekDates = Array.from(
    { length: 7 },
    (_, index) => addDays(weekStart, index),
  );

  const periodRanges = readPeriodRanges();
  const dailyLogs = readDailyLogs();
  const todayKey = format(today, 'yyyy-MM-dd');
  const appointmentDates = new Set(readAppointments().map((a) => a.date));
  const dayInfo = weekDates.map((date) => {
    const key = format(date, 'yyyy-MM-dd');
    return { meds: getDosesForDate(key).length > 0, appointment: appointmentDates.has(key) };
  });
  const symptomDates = readSymptomDates();
  const riseDates = readBbtRiseDates();
  const ovulationDates = readOvulationDates();
  const extrasFor = (key: string) => {
    const log = dailyLogs[key];
    return {
      symptoms: Boolean(log?.symptoms?.length) || symptomDates.has(key),
      supplements: Boolean(log?.supplements?.length),
      mucus: Boolean(log?.cervicalMucus),
      rise: riseDates.has(key),
      ovulation: ovulationDates.has(key),
    };
  };
  const weekExtras = weekDates.map((date) => extrasFor(format(date, 'yyyy-MM-dd')));
  const showKey = dayInfo.some((d) => d.meds || d.appointment) || weekExtras.some((e) => e.symptoms || e.supplements || e.mucus || e.rise || e.ovulation);

  return (
    <section
      aria-label="This week"
      style={{
        padding: '16px 12px 14px',
        border: '1px solid rgba(125, 129, 93, 0.16)',
        borderRadius: 24,
        background: 'rgba(255, 253, 249, 0.85)',
        boxShadow: '0 8px 24px -18px rgba(51, 41, 31, 0.35)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: hideTitle ? 'flex-end' : 'space-between',
          margin: '0 4px 10px',
        }}
      >
        {!hideTitle && (
          <span style={{ color: '#33291f', fontFamily: '"DM Serif Text", Georgia, serif', fontSize: 16, fontWeight: 600 }}>
            This week
          </span>
        )}
        <span style={{ color: '#776a5a', fontSize: 12 }}>Tap a day to open it</span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: 5,
        }}
      >
        {weekDates.map((date, dayIndex) => {
          const dateKey = format(date, 'yyyy-MM-dd');
          const dailyLog = dailyLogs[dateKey];
          const sexualActivity = dailyLog?.sexualActivity;

          const hasPeriod = periodDateCovered(
            periodRanges,
            date,
          );

          const isToday = dateKey === todayKey;

          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => onSelectDate(dateKey)}
              aria-label={format(date, 'EEEE d MMMM yyyy')}
              style={{
                minWidth: 0,
                minHeight: 70,
                padding: '8px 2px 6px',
                border: isToday
                  ? '1.5px solid #7d815d'
                  : '1px solid transparent',
                borderRadius: 16,
                background: isToday ? '#eef0e3' : '#fbf8f2',
                color: '#443725',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              <span
                style={{
                  display: 'block',
                  marginBottom: 5,
                  color: '#6f6457',
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                }}
              >
                {format(date, 'EEE')}
              </span>

              <span
                title={hasPeriod ? 'Period day' : weekExtras[dayIndex].ovulation ? 'Likely ovulation' : undefined}
                style={{
                  display: 'grid',
                  placeItems: 'center',
                  width: 26,
                  height: 26,
                  margin: '0 auto 2px',
                  borderRadius: '50%',
                  position: 'relative',
                  background: !hasPeriod && weekExtras[dayIndex].ovulation ? '#d6e3f0' : 'transparent',
                  boxShadow: !hasPeriod && weekExtras[dayIndex].ovulation ? 'inset 0 0 0 1.5px #8fa9c4' : undefined,
                  fontSize: 15,
                  fontWeight: isToday ? 700 : 600,
                }}
              >
                {hasPeriod && <PeriodDropBehind width={26} />}
                <span style={{ position: 'relative', zIndex: 1, paddingTop: hasPeriod ? 3 : 0 }}>{format(date, 'd')}</span>
              </span>

              <span
                style={{
                  display: 'flex',
                  minHeight: 16,
                  alignContent: 'flex-start',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  gap: 3,
                }}
              >
                {dayInfo[dayIndex].meds && (
                  <span title="Medication" style={{ display: 'flex' }}><MiniSyringe size={12} /></span>
                )}
                {dayInfo[dayIndex].appointment && (
                  <span title="Appointment" style={{ display: 'flex' }}><MiniCalendar size={12} /></span>
                )}
                {sexualActivity === 'Unprotected' && (
                  <span title="Unprotected" style={{ display: 'flex' }}>
                    <MiniHeart size={12} />
                  </span>
                )}
                {sexualActivity === 'Protected' && (
                  <span title="Protected" style={{ display: 'flex' }}>
                    <MiniShield size={12} />
                  </span>
                )}
                {(dailyLog?.ovulationTest === 'Positive' || dailyLog?.ovulationTest === 'Negative') && (
                  <span title={`${dailyLog.ovulationTest} ovulation (LH) test`} style={{ display: 'flex' }}>
                    <MiniTest result={dailyLog.ovulationTest} color="#8fa9c4" size={11} />
                  </span>
                )}
                {(dailyLog?.pregnancyTest === 'Positive' || dailyLog?.pregnancyTest === 'Negative') && (
                  <span title={`${dailyLog.pregnancyTest} pregnancy test`} style={{ display: 'flex' }}>
                    <MiniTest result={dailyLog.pregnancyTest} color="#e58aa3" size={11} />
                  </span>
                )}
                {weekExtras[dayIndex].symptoms && (
                  <span title="Symptoms" style={{ display: 'flex' }}>
                    <MiniSymptom size={12} />
                  </span>
                )}
                {weekExtras[dayIndex].supplements && (
                  <span title="Supplements" style={{ display: 'flex' }}>
                    <MiniSupplement size={12} />
                  </span>
                )}
                {weekExtras[dayIndex].mucus && (
                  <span title="Cervical mucus" style={{ display: 'flex' }}>
                    <MiniMucus size={12} />
                  </span>
                )}
                {weekExtras[dayIndex].rise && (
                  <span title="Temperature rise confirmed" style={{ display: 'flex' }}>
                    <MiniRise size={12} />
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      {showKey && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', margin: '10px 4px 0', fontSize: 11.5, color: '#766858' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <MiniSyringe size={11} /> Medication
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <MiniCalendar size={11} /> Appointment
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <MiniPeriodDay size={10} /> Period
          </span>
          {weekExtras.some((e) => e.symptoms) && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <MiniSymptom size={10} /> Symptoms
            </span>
          )}
          {weekExtras.some((e) => e.supplements) && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <MiniSupplement size={10} /> Supplements
            </span>
          )}
          {weekExtras.some((e) => e.mucus) && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <MiniMucus size={10} /> Cervical mucus
            </span>
          )}
          {weekExtras.some((e) => e.ovulation) && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <MiniOvulation size={10} /> Likely ovulation day
            </span>
          )}
          {weekExtras.some((e) => e.rise) && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <MiniRise size={10} /> Temperature rise
            </span>
          )}
        </div>
      )}
    </section>
  );
}