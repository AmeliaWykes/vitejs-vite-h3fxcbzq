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
}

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
    };
  } catch {
    return DEFAULT_REMINDER_SETTINGS;
  }
}

export function saveReminderSettings(settings: ReminderSettings) {
  localStorage.setItem(REMINDER_SETTINGS_KEY, JSON.stringify(settings));
}
