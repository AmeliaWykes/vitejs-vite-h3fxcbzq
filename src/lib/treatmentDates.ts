import { readAppointments, type Appointment } from "../components/HomeAppointmentSummary";

/** Today's date as YYYY-MM-DD, in the phone's own time zone. */
export function todayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, days: number): string {
  const d = parseKey(key);
  d.setDate(d.getDate() + days);
  return todayKey(d);
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseKey(b).getTime() - parseKey(a).getTime()) / 86400000);
}

export function niceDate(key: string, withWeekday = true): string {
  return parseKey(key).toLocaleDateString("en-GB", {
    weekday: withWeekday ? "short" : undefined,
    day: "numeric",
    month: "short",
  });
}

export function niceTime(time: string): string {
  if (!/^\d{1,2}:\d{2}/.test(time)) return "";
  const [h, m] = time.split(":").map(Number);
  const d = new Date(2000, 0, 1, h, m);
  return d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).replace(" ", "");
}

const isKey = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** A real embryo transfer (not a mock or trial one). */
export const TRANSFER_MATCH = /^(?!.*\b(mock|trial)\b).*(embryo transfer|\bfet\b|\btransfer\b)/i;
export const COLLECTION_MATCH = /egg collection|oocyte aspiration|egg retrieval/i;
const TEST_MATCH = /\bhcg\b|pregnancy test|\bbeta\b/i;
/** IUI (intrauterine insemination) appointments start a two-week wait too. */
export const IUI_MATCH = /\biui\b|insemination/i;

export type ProcedureKind = "collection" | "transfer";

export function procedureKind(type: string): ProcedureKind | null {
  if (COLLECTION_MATCH.test(type)) return "collection";
  if (TRANSFER_MATCH.test(type)) return "transfer";
  return null;
}

function keyDate(): { label: string; date: string } | null {
  try {
    const v = JSON.parse(localStorage.getItem("ivf-key-date") || "null");
    return v && typeof v.label === "string" && isKey(v.date) ? v : null;
  } catch {
    return null;
  }
}

export function readTestDate(): string | null {
  try {
    const v = localStorage.getItem("ivf-test-date");
    return isKey(v) ? v : null;
  } catch {
    return null;
  }
}

/** Upcoming appointments, soonest first (today included). */
export function upcomingAppointments(today = todayKey()): Appointment[] {
  return readAppointments()
    .filter((a) => isKey(a.date) && a.date >= today)
    .sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
}

/** The next egg collection or embryo transfer, if one is booked. */
export function nextProcedure(today = todayKey()): (Appointment & { kind: ProcedureKind }) | null {
  for (const a of upcomingAppointments(today)) {
    const kind = procedureKind(a.type);
    if (kind) return { ...a, kind };
  }
  return null;
}

/**
 * The two-week wait we're in right now, if any: the most recent transfer (from appointments
 * or the countdown date) and the test date (saved test date, or an hCG blood test after it).
 */
/** The most recent transfer (within `withinDays`) and its test date, whether or not test day has passed. */
export type WaitKind = "transfer" | "iui";

/**
 * The most recent transfer or IUI, and its test day. `transfer` is the date the wait started
 * (kept as "transfer" so saved results still match), `kind` says which it was.
 */
export function lastWait(today = todayKey(), withinDays = 60): { transfer: string; test: string | null; kind: WaitKind } | null {
  const starts: { date: string; kind: WaitKind }[] = readAppointments()
    .filter((a) => isKey(a.date) && a.date <= today && (TRANSFER_MATCH.test(a.type) || IUI_MATCH.test(a.type)))
    .map((a) => ({ date: a.date, kind: IUI_MATCH.test(a.type) ? "iui" : "transfer" }));
  const kd = keyDate();
  if (kd && kd.date <= today && /transfer/i.test(kd.label)) starts.push({ date: kd.date, kind: "transfer" });
  if (kd && kd.date <= today && IUI_MATCH.test(kd.label)) starts.push({ date: kd.date, kind: "iui" });
  if (!starts.length) return null;
  const latest = starts.sort((a, b) => a.date.localeCompare(b.date)).pop()!;
  const transfer = latest.date;
  if (daysBetween(transfer, today) > withinDays) return null;

  let test = readTestDate();
  if (!test || test <= transfer) {
    const hcg = readAppointments()
      .filter((a) => isKey(a.date) && a.date > transfer && TEST_MATCH.test(a.type))
      .map((a) => a.date)
      .sort()[0];
    test = hcg ?? null;
  }
  return { transfer, test, kind: latest.kind };
}

export function currentWait(today = todayKey()): { transfer: string; test: string | null; kind: WaitKind } | null {
  const wait = lastWait(today, 21);
  if (!wait) return null;
  if (wait.test && wait.test < today) return null;
  if (!wait.test && daysBetween(wait.transfer, today) > 14) return null;
  return wait;
}
