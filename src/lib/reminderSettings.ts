/** One reminder setting for every medication (read by the reminder service too). */
export const REMINDER_SETTINGS_KEY = "ivf-reminder-settings";

export const REMINDER_TIMINGS = [
  { value: 0, label: "At dose time" },
  { value: 5, label: "5 mins" },
  { value: 10, label: "10 mins" },
  { value: 15, label: "15 mins" },
  { value: 30, label: "30 mins" },
  { value: 60, label: "1 hour" },
] as const;

export interface ReminderSettings {
  minutesBefore: number;
  hideNames: boolean;
  /** Evening before (7pm) and 1 hour before each appointment. */
  appointments: boolean;
  /** 10am alert when tracked stock covers 3 days or less. */
  lowStock: boolean;
  /** 8am summary of the day. Not set = on for a supporting partner, off for the person having treatment. */
  morningSummary?: boolean;
  /** Each dose (not set = on). */
  doses?: boolean;
  /** Trigger injection reminders (not set = on). */
  trigger?: boolean;
  /** "Time to leave" before appointments with a travel time (not set = on). */
  leave?: boolean;
  /** When the other person leaves a note (not set = on). */
  notes?: boolean;
  /** Morning nudge to log temperature and sleep (not set = on), and when. */
  morningLog?: boolean;
  morningLogTime?: string;
}

export const MORNING_LOG_TIMES = ["06:30", "07:00", "07:30", "08:00", "08:30"] as const;

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = { minutesBefore: 15, hideNames: false, appointments: true, lowStock: true };

export function readReminderSettings(): ReminderSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(REMINDER_SETTINGS_KEY) || "null");
    return {
      minutesBefore: REMINDER_TIMINGS.some((t) => t.value === saved?.minutesBefore)
        ? saved.minutesBefore
        : DEFAULT_REMINDER_SETTINGS.minutesBefore,
      hideNames: saved?.hideNames === true,
      appointments: saved?.appointments !== false,
      lowStock: saved?.lowStock !== false,
      ...(typeof saved?.morningSummary === "boolean" ? { morningSummary: saved.morningSummary } : {}),
      ...Object.fromEntries(
        (["doses", "trigger", "leave", "notes", "morningLog"] as const).filter((k) => typeof saved?.[k] === "boolean").map((k) => [k, saved[k]]),
      ),
      ...(typeof saved?.morningLogTime === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(saved.morningLogTime) ? { morningLogTime: saved.morningLogTime } : {}),
    };
  } catch {
    return DEFAULT_REMINDER_SETTINGS;
  }
}

export function saveReminderSettings(settings: ReminderSettings) {
  localStorage.setItem(REMINDER_SETTINGS_KEY, JSON.stringify(settings));
}
