/**
 * "Our milestones": the big steps and little moments of the journey, from first
 * referral onwards, added by either of you. Shared like the little notes, so a
 * linked partner can add to them too.
 */
import { DEMO, demoAsPartner, demoPartner } from "./demo";
import { getSyncState } from "./sync";
import { myTogetherId, todayKey } from "./together";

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

/** Common milestones to pick from, in the order they usually happen. */
export function milestoneIdeas(treatmentType?: string): { group: string; items: string[] }[] {
  const start = ["Referred by GP", "First consultation", "Tests done", "Chose our clinic", "Funding approved", "Consent forms signed"];
  const treatment =
    treatmentType === "IUI"
      ? ["Started medication", "First scan", "Trigger injection", "IUI day", "Test day"]
      : ["First injection", "First scan", "Trigger injection", "Egg collection", "Embryos frozen", "Embryo transfer", "Frozen embryo transfer", "Test day"];
  return [
    { group: "Getting started", items: start },
    { group: "Treatment", items: treatment },
    { group: "Along the way", items: ["Told family", "Told work", "Date night", "A good day", "A hard day"] },
  ];
}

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

/** All moments, oldest first, so it reads like a story. */
export function sortedMoments(): Moment[] {
  return readMoments().sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
}

/** A couple of sample moments for the preview. */
export function seedTimelineDemo() {
  if (!DEMO || localStorage.getItem(MOMENTS_KEY)) return;
  const ago = (days: number) => todayKey(new Date(Date.now() - days * 86400_000));
  const partner = demoPartner();
  const moments: Moment[] = [
    { id: "demo-t0", title: "Referred by GP", date: ago(160), by: "me", createdAt: new Date().toISOString() },
    { id: "demo-t1", title: "First consultation", date: ago(75), note: "So much information. Pub lunch after to take it all in.", by: "me", createdAt: new Date().toISOString() },
    { id: "demo-t2", title: "Egg collection", date: ago(60), note: "Sore but so relieved.", by: "me", createdAt: new Date().toISOString() },
  ];
  if (partner) moments.push({ id: "demo-t3", title: "Date night", date: ago(9), note: "No treatment talk allowed!", by: "demo-partner", name: partner, createdAt: new Date().toISOString() });
  localStorage.setItem(MOMENTS_KEY, JSON.stringify({ v: 1, moments }));
}
