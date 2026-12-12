/**
 * "What I need today" and "Thinking of you": small ways for two linked people to
 * look after each other. Both are kept per person in shared keys, so each phone
 * sees both. The reminder service sends the other person a notification when
 * someone saves what they need or taps "Thinking of you".
 */
import { DEMO, demoAsPartner, demoPartner } from "./demo";
import { getSyncState, isPartnerMode } from "./sync";

export const NEEDS_KEY = "ivf-needs-today";
export const LOVE_KEY = "ivf-thinking-of-you";
export const TOGETHER_EVENT = "ivf-together-updated";

export const NEEDS = [
  { id: "hug", label: "A hug", icon: "hands" },
  { id: "space", label: "A bit of space", icon: "leaf" },
  { id: "talk", label: "To talk", icon: "chat" },
  { id: "distraction", label: "A distraction", icon: "sparkle" },
  { id: "near", label: "Just be near me", icon: "sofa" },
  { id: "food", label: "Food sorted", icon: "bowl" },
  { id: "jobs", label: "Help with jobs", icon: "basket" },
  { id: "quiet", label: "A quiet night", icon: "moon" },
] as const;
export type NeedId = (typeof NEEDS)[number]["id"];
export const MAX_NEEDS = 3;

export interface NeedsEntry {
  date: string; // YYYY-MM-DD, local
  needs: NeedId[];
  note?: string;
  /** The chosen labels in words, for the notification. */
  text: string;
  name?: string;
  at: string;
}
export interface LoveEntry {
  at: string;
  name?: string;
}

/** Who "I" am: the signed-in person, or "me" before logging in (and in the preview). */
export function myTogetherId() {
  return getSyncState().session?.user.id ?? (demoAsPartner() ? "demo-partner" : "me");
}

/** My first name for what I share (the pretend partner's name in the preview). */
function myName() {
  return getSyncState().myName || (demoAsPartner() ? demoPartner() : "") || undefined;
}

export function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function readPeople<T>(key: string): Record<string, T> {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || "null");
    if (parsed && parsed.v === 1 && parsed.people && typeof parsed.people === "object") return parsed.people as Record<string, T>;
  } catch {
    /* nothing saved yet */
  }
  return {};
}
function writePeople<T>(key: string, people: Record<string, T>) {
  localStorage.setItem(key, JSON.stringify({ v: 1, people }));
  window.dispatchEvent(new Event(TOGETHER_EVENT));
}

const validNeeds = (x: unknown): NeedId[] =>
  Array.isArray(x) ? (x.filter((n) => NEEDS.some((o) => o.id === n)) as NeedId[]).slice(0, MAX_NEEDS) : [];

/** Today's needs: mine, and the newest from anyone else. Old days are ignored. */
export function readNeeds(): { mine: NeedsEntry | null; theirs: NeedsEntry | null } {
  const me = myTogetherId();
  const today = todayKey();
  const people = readPeople<NeedsEntry>(NEEDS_KEY);
  const fresh = (e?: NeedsEntry) => (e && e.date === today && validNeeds(e.needs).length ? { ...e, needs: validNeeds(e.needs) } : null);
  const theirs = Object.entries(people)
    .filter(([id]) => id !== me)
    .map(([, e]) => fresh(e))
    .filter((e): e is NeedsEntry => !!e)
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  return { mine: fresh(people[me]), theirs: theirs ?? null };
}

export function saveMyNeeds(needs: NeedId[], note: string) {
  const people = readPeople<NeedsEntry>(NEEDS_KEY);
  const me = myTogetherId();
  const chosen = validNeeds(needs);
  if (!chosen.length) delete people[me];
  else {
    const labels = chosen.map((id) => NEEDS.find((n) => n.id === id)!.label);
    people[me] = {
      date: todayKey(),
      needs: chosen,
      ...(note.trim() ? { note: note.trim().slice(0, 140) } : {}),
      text: labels.join(" · "),
      name: myName(),
      at: new Date().toISOString(),
    };
  }
  writePeople(NEEDS_KEY, people);
}

/** The latest "thinking of you" someone else sent, if it was today. */
export function readLoveForMe(): LoveEntry | null {
  const me = myTogetherId();
  const today = todayKey();
  const latest = Object.entries(readPeople<LoveEntry>(LOVE_KEY))
    .filter(([id, e]) => id !== me && e?.at && todayKey(new Date(e.at)) === today)
    .map(([, e]) => e)
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  return latest ?? null;
}

/** When I last sent one (to stop lots of taps sending lots of notifications). */
export function myLastLove(): number {
  const e = readPeople<LoveEntry>(LOVE_KEY)[myTogetherId()];
  const t = e ? new Date(e.at).getTime() : 0;
  return Number.isFinite(t) ? t : 0;
}

export const LOVE_GAP_MS = 60_000;

export function sendThinkingOfYou() {
  const people = readPeople<LoveEntry>(LOVE_KEY);
  people[myTogetherId()] = { at: new Date().toISOString(), name: myName() };
  writePeople(LOVE_KEY, people);
}

export function needInfo(id: NeedId) {
  return NEEDS.find((x) => x.id === id)!;
}

// ----- A supporter's own check-in: private, and it never leaves their phone -----
export const CHECKIN_MOODS = ["Good", "Calm", "Okay", "Low", "Struggling"] as const;
export type CheckinMood = (typeof CHECKIN_MOODS)[number];
export const CHECKIN_WORDS: Record<CheckinMood, string> = {
  Good: "Feeling good",
  Calm: "Feeling calm",
  Okay: "Feeling okay",
  Low: "Feeling low",
  Struggling: "Having a hard day",
};
export interface MyCheckin {
  mood: CheckinMood;
  note?: string;
}

const isMood = (m: unknown): m is CheckinMood => CHECKIN_MOODS.includes(m as CheckinMood);
/** Not an "ivf-" key, so it is never synced or seen by anyone else. */
const historyKey = () => `my-checkins:${myTogetherId()}`;

export function readMyCheckins(): Record<string, MyCheckin> {
  try {
    const v = JSON.parse(localStorage.getItem(historyKey()) || "{}");
    if (v && typeof v === "object") {
      const out: Record<string, MyCheckin> = {};
      for (const [d, e] of Object.entries(v as Record<string, MyCheckin>)) if (e && isMood(e.mood)) out[d] = { mood: e.mood, ...(e.note ? { note: e.note } : {}) };
      return out;
    }
  } catch {
    /* nothing saved yet */
  }
  return {};
}

export function myCheckinToday(): MyCheckin | null {
  return readMyCheckins()[todayKey()] ?? null;
}

export function saveMyCheckin(mood: CheckinMood | null, note: string) {
  const today = todayKey();
  const history = readMyCheckins();
  const text = note.trim().slice(0, 140);
  if (mood) history[today] = { mood, ...(text ? { note: text } : {}) };
  else delete history[today];
  // Keep a fortnight, which is plenty for the week view.
  for (const d of Object.keys(history).sort().slice(0, -14)) delete history[d];
  try {
    localStorage.setItem(historyKey(), JSON.stringify(history));
  } catch {
    /* storage full or blocked */
  }
  window.dispatchEvent(new Event(TOGETHER_EVENT));
}

// ----- "I'll be there" on appointments -----
export const ATTEND_KEY = "ivf-attending";
export type AttendStatus = "yes" | "no" | "ask";
export interface AttendEntry {
  s: AttendStatus;
  at: string;
  name?: string;
  /** What and when, so the notification can say which appointment. */
  what: string;
  date: string;
  time?: string;
}
type AttendPeople = Record<string, Record<string, AttendEntry>>;

/** Whether I'm the supporter (the person who joined someone else's journey). */
export function amSupporter() {
  return isPartnerMode(getSyncState()) || demoAsPartner();
}

function readAttendPeople(): AttendPeople {
  const people = readPeople<Record<string, AttendEntry>>(ATTEND_KEY);
  const out: AttendPeople = {};
  for (const [id, appts] of Object.entries(people)) {
    if (!appts || typeof appts !== "object") continue;
    out[id] = {};
    for (const [apptId, e] of Object.entries(appts)) if (e && (e.s === "yes" || e.s === "no" || e.s === "ask") && typeof e.at === "string") out[id][apptId] = e;
  }
  return out;
}

/** For one appointment: my answer (or my ask) and the other person's. */
export function readAttendance(apptId: string): { mine: AttendEntry | null; theirs: AttendEntry | null } {
  const me = myTogetherId();
  const people = readAttendPeople();
  const theirs = Object.entries(people)
    .filter(([id]) => id !== me)
    .map(([, a]) => a[apptId])
    .filter((e): e is AttendEntry => !!e)
    .sort((a, b) => b.at.localeCompare(a.at))[0];
  return { mine: people[me]?.[apptId] ?? null, theirs: theirs ?? null };
}

export function setAttendance(appt: { id: string; type: string; date: string; time?: string }, status: AttendStatus | null) {
  const people = readAttendPeople();
  const me = myTogetherId();
  const mine = { ...(people[me] ?? {}) };
  if (status) mine[appt.id] = { s: status, at: new Date().toISOString(), name: myName(), what: appt.type, date: appt.date, ...(appt.time ? { time: appt.time } : {}) };
  else delete mine[appt.id];
  // Forget appointments more than a fortnight ago.
  const cutoff = todayKey(new Date(Date.now() - 14 * 86400_000));
  for (const [id, e] of Object.entries(mine)) if (e.date < cutoff) delete mine[id];
  people[me] = mine;
  writePeople(ATTEND_KEY, people);
}

/** Sample entries for the preview, so the card shows what the other person sees. */
export function seedTogetherDemo() {
  const name = demoPartner();
  if (!DEMO || !name) return;
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
  if (!localStorage.getItem("my-checkins:demo-partner")) {
    // A few days of check-ins on "Sam's phone", for the week view.
    const days: [number, CheckinMood][] = [[1, "Low"], [2, "Okay"], [4, "Calm"], [5, "Good"]];
    const history: Record<string, MyCheckin> = {};
    for (const [n, mood] of days) history[todayKey(new Date(Date.now() - n * 86400_000))] = { mood };
    localStorage.setItem("my-checkins:demo-partner", JSON.stringify(history));
  }
  if (!localStorage.getItem(ATTEND_KEY)) {
    // Sam has said they'll be at the next appointment.
    try {
      const appts = (JSON.parse(localStorage.getItem("ivf-appointments") || "[]") as { id: string; type: string; date: string; time?: string }[])
        .filter((a) => a && a.date >= todayKey())
        .sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
      if (appts[0]) {
        const a = appts[0];
        localStorage.setItem(ATTEND_KEY, JSON.stringify({ v: 1, people: { "demo-partner": { [a.id]: { s: "yes", at: hoursAgo(5), name, what: a.type, date: a.date, time: a.time } } } }));
      }
    } catch {
      /* no sample appointments */
    }
  }
  if (localStorage.getItem(NEEDS_KEY)) return;
  localStorage.setItem(
    NEEDS_KEY,
    JSON.stringify({
      v: 1,
      people: {
        "demo-partner": { date: todayKey(), needs: ["near", "distraction"], text: "Just be near me · A distraction", note: "Long day at work. Film night?", name, at: hoursAgo(2) },
      },
    }),
  );
  localStorage.setItem(LOVE_KEY, JSON.stringify({ v: 1, people: { "demo-partner": { at: hoursAgo(1), name } } }));
  if (!localStorage.getItem("ivf-partner-note")) {
    localStorage.setItem(
      "ivf-partner-note",
      JSON.stringify({ v: 2, notes: { "demo-partner": { text: "So proud of how you're handling all of this. Pizza and a film tonight?", at: hoursAgo(3), name } } }),
    );
  }
}
