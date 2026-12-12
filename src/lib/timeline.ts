/**
 * "Our journey": a timeline built from what's already in the app (appointments,
 * medication, embryos, test day) plus moments either of you adds yourselves.
 * Your own moments are shared like the little notes, so a linked partner can add
 * to them too.
 */
import { DEMO, demoAsPartner, demoPartner } from "./demo";
import { getSyncState } from "./sync";
import { myTogetherId, todayKey } from "./together";
import { readTestDate } from "./treatmentDates";

export const MOMENTS_KEY = "ivf-timeline";
export const TIMELINE_EVENT = "ivf-timeline-updated";

export interface Moment {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  note?: string;
  by: string;
  name?: string;
  createdAt: string;
}

export interface TimelineItem {
  key: string;
  date: string;
  title: string;
  detail?: string;
  icon: string;
  kind: "appointment" | "medication" | "embryos" | "test" | "moment";
  moment?: Moment;
}

export const MOMENT_IDEAS = ["Started treatment", "First injection", "Told family", "A good day", "A hard day", "Date night"];

const isDate = (d: unknown): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d);

function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}

export function readMoments(): Moment[] {
  const v = readJson(MOMENTS_KEY) as { v?: number; moments?: unknown } | null;
  if (!v || v.v !== 1 || !Array.isArray(v.moments)) return [];
  return v.moments.filter(
    (m): m is Moment => !!m && typeof m.id === "string" && typeof m.title === "string" && isDate(m.date) && typeof m.by === "string",
  );
}

function writeMoments(moments: Moment[]) {
  localStorage.setItem(MOMENTS_KEY, JSON.stringify({ v: 1, moments }));
  window.dispatchEvent(new Event(TIMELINE_EVENT));
}

export function saveMoment(input: { id?: string; title: string; date: string; note: string }) {
  const moments = readMoments();
  const title = input.title.trim().slice(0, 80);
  const note = input.note.trim().slice(0, 280);
  if (!title || !isDate(input.date)) return;
  const existing = input.id ? moments.find((m) => m.id === input.id) : undefined;
  if (existing) {
    Object.assign(existing, { title, date: input.date, note: note || undefined });
  } else {
    moments.push({
      id: `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      date: input.date,
      ...(note ? { note } : {}),
      by: myTogetherId(),
      name: getSyncState().myName || (demoAsPartner() ? demoPartner() : "") || undefined,
      createdAt: new Date().toISOString(),
    });
  }
  writeMoments(moments.slice(-300));
}

export function deleteMoment(id: string) {
  writeMoments(readMoments().filter((m) => m.id !== id));
}

/** Medication names grouped by the day they started. */
function medicationStarts(): TimelineItem[] {
  const meds = readJson("ivf-medications");
  if (!Array.isArray(meds)) return [];
  const byDay = new Map<string, string[]>();
  for (const m of meds) {
    if (!m || !isDate(m.startDate) || typeof m.name !== "string" || !m.name.trim()) continue;
    // "Estradiol valerate (Progynova)" reads better as just the first part.
    const name = m.name.trim().replace(/\s*\(.*\)\s*$/, "");
    byDay.set(m.startDate, [...(byDay.get(m.startDate) ?? []), name]);
  }
  return [...byDay].map(([date, names]) => ({
    key: `med-${date}`,
    date,
    title: names.length === 1 ? `Started ${names[0]}` : `Started ${names.length} medicines`,
    detail: names.length > 1 ? names.join(", ") : undefined,
    icon: "pill",
    kind: "medication",
  }));
}

function appointmentItems(): TimelineItem[] {
  const appts = readJson("ivf-appointments");
  if (!Array.isArray(appts)) return [];
  return appts
    .filter((a) => a && isDate(a.date) && typeof a.type === "string")
    .map((a) => ({
      key: `appt-${a.id ?? a.date}`,
      date: a.date,
      title: a.type,
      detail: typeof a.clinic === "string" && a.clinic.trim() ? a.clinic.trim() : undefined,
      icon: /collection/i.test(a.type) ? "egg" : /transfer/i.test(a.type) ? "sparkle" : "calendar",
      kind: "appointment" as const,
    }));
}

function embryoItems(): TimelineItem[] {
  const bank = readJson("ivf-embryo-bank");
  if (!Array.isArray(bank)) return [];
  const byDay = new Map<string, number>();
  for (const e of bank) {
    const d = isDate(e?.dateFertilised) ? e.dateFertilised : isDate(e?.dateCollected) ? e.dateCollected : null;
    if (d) byDay.set(d, (byDay.get(d) ?? 0) + 1);
  }
  return [...byDay].map(([date, n]) => ({
    key: `emb-${date}`,
    date,
    title: n === 1 ? "1 embryo frozen" : `${n} embryos frozen`,
    icon: "snow",
    kind: "embryos",
  }));
}

function testDayItem(): TimelineItem[] {
  const date = readTestDate();
  return date ? [{ key: `test-${date}`, date, title: "Test day", icon: "heart", kind: "test" }] : [];
}

/** Everything, newest first, split into what's been and what's coming. */
export function buildTimeline(show: { appointments: boolean; medication: boolean; embryos: boolean; countdown: boolean }) {
  const moments: TimelineItem[] = readMoments().map((m) => ({
    key: m.id,
    date: m.date,
    title: m.title,
    detail: m.note,
    icon: "sprout",
    kind: "moment",
    moment: m,
  }));
  const all = [
    ...moments,
    ...(show.appointments ? appointmentItems() : []),
    ...(show.medication ? medicationStarts() : []),
    ...(show.embryos ? embryoItems() : []),
    ...(show.countdown ? testDayItem() : []),
  ];
  // Appointments with the same title on the same day (a test day booked as an appointment) only once.
  const seen = new Set<string>();
  const unique = all.filter((i) => {
    const k = `${i.date}|${i.title.toLowerCase()}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const today = todayKey();
  const past = unique.filter((i) => i.date <= today).sort((a, b) => b.date.localeCompare(a.date) || (a.kind === "moment" ? -1 : 1));
  const coming = unique.filter((i) => i.date > today && i.kind !== "medication").sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  return { past, coming };
}

/** A couple of sample moments for the preview. */
export function seedTimelineDemo() {
  if (!DEMO || localStorage.getItem(MOMENTS_KEY)) return;
  const ago = (days: number) => todayKey(new Date(Date.now() - days * 86400_000));
  const partner = demoPartner();
  const moments: Moment[] = [
    { id: "demo-t1", title: "Our first consultation", date: ago(75), note: "So much information. Pub lunch after to take it all in.", by: "me", createdAt: new Date().toISOString() },
    { id: "demo-t2", title: "Egg collection done", date: ago(60), note: "Sore but so relieved.", by: "me", createdAt: new Date().toISOString() },
  ];
  if (partner) moments.push({ id: "demo-t3", title: "Date night", date: ago(9), note: "No treatment talk allowed!", by: "demo-partner", name: partner, createdAt: new Date().toISOString() });
  localStorage.setItem(MOMENTS_KEY, JSON.stringify({ v: 1, moments }));
}
