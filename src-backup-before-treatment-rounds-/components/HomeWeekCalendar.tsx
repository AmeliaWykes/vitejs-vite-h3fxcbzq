import { addDays, format, startOfWeek } from 'date-fns';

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
};

type HomeWeekCalendarProps = {
  onSelectDate: (dateKey: string) => void;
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

function PeriodMarkerIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        d="M12 22s7-6.1 7-13a7 7 0 1 0-14 0c0 6.9 7 13 7 13Z"
        fill="#eaa4b8"
        stroke="#d7849f"
        strokeWidth="1.4"
      />
      <circle cx="12" cy="9" r="2.6" fill="#f4c1d2" />
    </svg>
  );
}

export default function HomeWeekCalendar({
  onSelectDate,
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

  return (
    <section
      aria-label="This week"
      style={{
        marginBottom: 18,
        padding: '16px 12px',
        border: '1px solid #ded5c7',
        borderRadius: 18,
        background: '#f8f3e9',
      }}
    >
      <div
        style={{
          marginBottom: 13,
          color: '#443725',
          fontSize: 15,
          fontWeight: 700,
        }}
      >
        This week
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: 5,
        }}
      >
        {weekDates.map((date) => {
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
                minHeight: 84,
                padding: '8px 2px 6px',
                border: isToday
                  ? '2px solid #8f9b5d'
                  : '1px solid #ded5c7',
                borderRadius: 13,
                background: isToday ? '#edf0df' : '#fffaf1',
                color: '#443725',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              <span
                style={{
                  display: 'block',
                  marginBottom: 5,
                  color: '#776d60',
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                }}
              >
                {format(date, 'EEE')}
              </span>

              <span
                style={{
                  display: 'block',
                  marginBottom: 7,
                  fontSize: 15,
                  fontWeight: isToday ? 700 : 600,
                }}
              >
                {format(date, 'd')}
              </span>

              <span
                style={{
                  display: 'flex',
                  minHeight: 30,
                  alignContent: 'flex-start',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  gap: 3,
                }}
              >
                {hasPeriod && (
                  <span title="Period day">
                    <PeriodMarkerIcon />
                  </span>
                )}

                {sexualActivity === 'Unprotected' && (
                  <span
                    title="Unprotected"
                    style={{
                      color: '#e88ca3',
                      fontSize: 13,
                    }}
                  >
                    ❤️
                  </span>
                )}

                {sexualActivity === 'Protected' && (
                  <span
                    title="Protected"
                    style={{
                      color: '#e88ca3',
                      fontSize: 13,
                    }}
                  >
                    🛡️
                  </span>
                )}

                {dailyLog?.pregnancyTest === 'Positive' && (
                  <span
                    title="Positive pregnancy test"
                    style={{
                      color: '#e88a9b',
                      fontSize: 14,
                      fontWeight: 700,
                    }}
                  >
                    +
                  </span>
                )}

                {dailyLog?.pregnancyTest === 'Negative' && (
                  <span
                    title="Negative pregnancy test"
                    style={{
                      color: '#e88a9b',
                      fontSize: 14,
                      fontWeight: 700,
                    }}
                  >
                    −
                  </span>
                )}

                {dailyLog?.ovulationTest === 'Positive' && (
                  <span
                    title="Positive ovulation test"
                    style={{
                      color: '#6f93b3',
                      fontSize: 14,
                      fontWeight: 700,
                    }}
                  >
                    +
                  </span>
                )}

                {dailyLog?.ovulationTest === 'Negative' && (
                  <span
                    title="Negative ovulation test"
                    style={{
                      color: '#6f93b3',
                      fontSize: 14,
                      fontWeight: 700,
                    }}
                  >
                    −
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}