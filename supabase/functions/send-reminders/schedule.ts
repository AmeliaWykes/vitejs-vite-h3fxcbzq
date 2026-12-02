// Works out which medication doses fall on a date, using the same rules as the
// app (src/components/HomeMedicationSummary.tsx), so reminders match the app.
// Dates are handled as plain "YYYY-MM-DD" strings and times as "HH:mm".

export type MedicationRecord = Record<string, unknown>;
export type DoseHistory = Record<string, { status: "taken" | "skipped" }>;

export interface Dose {
  medicationId: string;
  occurrenceKey: string;
  name: string;
  dose: string;
  route: string;
  date: string;
  time: string;
  timezone: string;
  remindersEnabled: boolean;
  offsetMinutes: number;
  privateNotification: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function dayNumber(dateString: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000;
}

function normalizeTime(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const m = /^(\d{1,2}):(\d{2})/.exec(value.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

function normalizeTimes(value: unknown): string[] {
  const values = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  return [...new Set(values.map(normalizeTime).filter((t): t is string => t !== null))].sort();
}

export function readMedicationArray(value: unknown): MedicationRecord[] {
  if (Array.isArray(value)) return value.filter(isRecord);
  if (isRecord(value) && Array.isArray(value.medications)) return value.medications.filter(isRecord);
  return [];
}

export function parseDoseHistory(value: unknown): DoseHistory {
  const history: DoseHistory = {};
  const norm = (v: unknown) =>
    v === "taken" || v === "skipped"
      ? { status: v }
      : isRecord(v) && (v.status === "taken" || v.status === "skipped")
        ? { status: v.status as "taken" | "skipped" }
        : null;
  if (Array.isArray(value)) {
    value.forEach((e) => {
      if (isRecord(e) && typeof e.occurrenceKey === "string") {
        const n = norm(e);
        if (n) history[e.occurrenceKey] = n;
      }
    });
    return history;
  }
  if (isRecord(value)) {
    Object.entries(value).forEach(([k, v]) => {
      const n = norm(v);
      if (n) history[k] = n;
    });
  }
  return history;
}

function getString(med: MedicationRecord, schedule: Record<string, unknown>, ...keys: string[]): string {
  for (const key of keys) {
    const s = schedule[key];
    if (typeof s === "string" && s.trim()) return s.trim();
    const m = med[key];
    if (typeof m === "string" && m.trim()) return m.trim();
  }
  return "";
}

function getTimes(med: MedicationRecord, schedule: Record<string, unknown>, frequency: string): string[] {
  for (const value of [schedule.times, med.times, schedule.time, med.time]) {
    const times = normalizeTimes(value);
    if (times.length) return times;
  }
  const f = frequency.toLowerCase();
  if (f.includes("twice")) return ["08:00", "20:00"];
  if (f.includes("three times")) return ["08:00", "14:00", "20:00"];
  return ["20:00"];
}

export function occursOn(frequency: string, daysSinceStart: number): boolean {
  if (daysSinceStart < 0) return false;
  const f = frequency.toLowerCase();
  if (f.includes("one-time") || f.includes("one time") || f.includes("once only")) return daysSinceStart === 0;
  if (f.includes("every other")) return daysSinceStart % 2 === 0;
  if (f.includes("every third")) return daysSinceStart % 3 === 0;
  if (f.includes("every fourth")) return daysSinceStart % 4 === 0;
  if (f.includes("weekly")) return daysSinceStart % 7 === 0;
  return true;
}

const OFFSETS: Record<string, number> = {
  "At dose time": 0,
  "5 minutes before": 5,
  "10 minutes before": 10,
  "15 minutes before": 15,
  "30 minutes before": 30,
  "1 hour before": 60,
};

export function dosesOn(dateString: string, medications: MedicationRecord[]): Dose[] {
  const day = dayNumber(dateString);
  if (day === null) return [];
  const doses: Dose[] = [];
  medications.forEach((med, index) => {
    const schedule = isRecord(med.schedule) ? med.schedule : {};
    const medicationId = getString(med, schedule, "id") || `medication-${index}`;
    const legacy = typeof med.schedule === "string" ? med.schedule : "";
    const frequency = getString(med, schedule, "frequency") || legacy || "Once daily";
    const start = dayNumber(getString(med, schedule, "startDate") || dateString);
    if (start === null) return;
    const endString = getString(med, schedule, "endDate");
    const end = endString ? dayNumber(endString) : null;
    if (day < start || (end !== null && day > end)) return;
    if (!occursOn(frequency, day - start)) return;
    for (const time of getTimes(med, schedule, frequency)) {
      doses.push({
        medicationId,
        occurrenceKey: `${medicationId}|${dateString}|${time}`,
        name: getString(med, schedule, "name", "medicationName") || "Medication",
        dose: getString(med, schedule, "dose", "exactDose"),
        route: getString(med, schedule, "route", "administrationRoute"),
        date: dateString,
        time,
        timezone: getString(med, schedule, "timezone") || "Europe/London",
        remindersEnabled: med.remindersEnabled !== false,
        offsetMinutes: OFFSETS[getString(med, schedule, "reminderOffset")] ?? 0,
        privateNotification: med.privateNotification === true,
      });
    }
  });
  return doses;
}

/** "YYYY-MM-DD" for an instant, in a time zone. */
export function dateInZone(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(instant);
  return parts; // en-CA formats as YYYY-MM-DD
}

function zoneOffsetMinutes(instant: Date, timeZone: string): number {
  const f = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  const get = (t: string) => Number(f.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return Math.round((asUtc - instant.getTime()) / 60_000);
}

/** The real instant of a wall-clock date and time in a time zone (handles BST/GMT). */
export function zonedInstant(dateString: string, time: string, timeZone: string): Date {
  const [y, m, d] = dateString.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, h, min);
  let instant = guess - zoneOffsetMinutes(new Date(guess), timeZone) * 60_000;
  instant = guess - zoneOffsetMinutes(new Date(instant), timeZone) * 60_000;
  return new Date(instant);
}

export function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hour}${suffix}` : `${hour}:${String(m).padStart(2, "0")}${suffix}`;
}

export interface LowStock {
  medicationId: string;
  name: string;
  quantity: number;
  unit: string;
  daysLeft: number;
}

/**
 * Medications with stock tracking whose recorded stock will run out within
 * 3 days of scheduled doses (0 = already out). Doses already marked today
 * have had their stock taken off by the app, so they're not counted again.
 */
export function lowStock(medications: MedicationRecord[], statuses: DoseHistory, today: string): LowStock[] {
  const results: LowStock[] = [];
  const [y, m, d] = today.split("-").map(Number);
  medications.forEach((med, index) => {
    if (med.stockTrackingEnabled !== true) return;
    const quantity = Number(med.stockQuantity);
    const perDose = Number(med.stockUsedPerDose) > 0 ? Number(med.stockUsedPerDose) : 1;
    if (!Number.isFinite(quantity)) return;
    const schedule = isRecord(med.schedule) ? med.schedule : {};
    const id = getString(med, schedule, "id") || `medication-${index}`;
    let remaining = quantity;
    let daysLeft: number | null = null;
    let anyDoses = false;
    for (let offset = 0; offset <= 3; offset++) {
      const date = new Date(Date.UTC(y, m - 1, d + offset)).toISOString().slice(0, 10);
      const due = dosesOn(date, [med]).filter((x) => !statuses[`${id}|${x.date}|${x.time}`]);
      if (!due.length) continue;
      anyDoses = true;
      remaining -= due.length * perDose;
      if (remaining < 0) {
        daysLeft = offset;
        break;
      }
    }
    if (!anyDoses || daysLeft === null) return;
    const unitRaw = med.stockUnit === "Other" ? med.customStockUnit : med.stockUnit;
    results.push({
      medicationId: id,
      name: getString(med, schedule, "name", "medicationName") || "your medication",
      quantity,
      unit: typeof unitRaw === "string" ? unitRaw.toLowerCase() : "",
      daysLeft,
    });
  });
  return results;
}
