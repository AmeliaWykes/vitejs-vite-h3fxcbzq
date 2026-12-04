/**
 * Injection site rotation, shared by the Medication page and the Community
 * "Injection Tips" page so a spot logged in one shows in the other. Saved under
 * an "ivf-" key so it's backed up and shared with a partner who can see
 * Medication.
 */
export const INJECTION_SITES = [
  { id: "stomach-upper-left", label: "Left upper tummy", area: "tummy" },
  { id: "stomach-upper-right", label: "Right upper tummy", area: "tummy" },
  { id: "stomach-lower-left", label: "Left lower tummy", area: "tummy" },
  { id: "stomach-lower-right", label: "Right lower tummy", area: "tummy" },
  { id: "thigh-left", label: "Left thigh", area: "thigh" },
  { id: "thigh-right", label: "Right thigh", area: "thigh" },
  { id: "bottom-left", label: "Left bottom", area: "bottom" },
  { id: "bottom-right", label: "Right bottom", area: "bottom" },
] as const;

/** The four spots the app used to offer, mapped onto the body map. */
const LEGACY: Record<string, string> = {
  "left-stomach": "stomach-lower-left",
  "right-stomach": "stomach-lower-right",
  "left-thigh": "thigh-left",
  "right-thigh": "thigh-right",
};

export interface SiteLogEntry {
  siteId: string;
  dateKey: string; // YYYY-MM-DD, local time
  time?: string; // HH:mm
  medication?: string;
}

const KEY = "ivf-injection-sites";
const OLD_KEY = "injection-site-log"; // before it was backed up
export const SITES_EVENT = "ivf-injection-sites-updated";

export function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function loadSiteLog(): SiteLogEntry[] {
  try {
    let raw = localStorage.getItem(KEY);
    if (!raw) {
      const old = localStorage.getItem(OLD_KEY);
      if (old) {
        localStorage.setItem(KEY, old);
        localStorage.removeItem(OLD_KEY);
        raw = old;
      }
    }
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed
          .filter((e) => e && typeof e.siteId === "string")
          .map((e) => (LEGACY[e.siteId] ? { ...e, siteId: LEGACY[e.siteId] } : e))
      : [];
  } catch {
    return [];
  }
}

export function logInjectionSite(siteId: string, medication?: string) {
  const now = new Date();
  const entry: SiteLogEntry = {
    siteId,
    dateKey: localDateKey(now),
    time: `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`,
    ...(medication ? { medication } : {}),
  };
  const next = [...loadSiteLog(), entry].slice(-200);
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(SITES_EVENT));
}

/** Takes back the most recent entry (for "Undo"). */
export function removeLastSite() {
  const log = loadSiteLog();
  if (!log.length) return;
  localStorage.setItem(KEY, JSON.stringify(log.slice(0, -1)));
  window.dispatchEvent(new Event(SITES_EVENT));
}

export function siteLabel(siteId: string) {
  const id = LEGACY[siteId] ?? siteId;
  return INJECTION_SITES.find((s) => s.id === id)?.label ?? siteId;
}

/** Whole days since each spot was last used (undefined if never). */
export function daysSinceUsed(log: SiteLogEntry[]): Record<string, number> {
  const out: Record<string, number> = {};
  const today = new Date(`${localDateKey()}T12:00:00`).getTime();
  for (const e of log) {
    const d = Math.round((today - new Date(`${e.dateKey}T12:00:00`).getTime()) / 86400000);
    if (Number.isFinite(d) && (out[e.siteId] === undefined || d < out[e.siteId])) out[e.siteId] = d;
  }
  return out;
}

/**
 * The best next spot for an under-the-skin injection: the tummy or thigh spot that has
 * rested longest (never-used first), and never the one used last time.
 */
export function suggestedSite(log: SiteLogEntry[]) {
  const last = log[log.length - 1]?.siteId;
  const lastIndex: Record<string, number> = {};
  log.forEach((e, i) => (lastIndex[e.siteId] = i));
  const options = INJECTION_SITES.filter((s) => s.area !== "bottom" && s.id !== last);
  return [...options].sort((a, b) => (lastIndex[a.id] ?? -1) - (lastIndex[b.id] ?? -1))[0];
}

export function describeDay(dateKey: string) {
  const today = localDateKey();
  const y = new Date();
  y.setDate(y.getDate() - 1);
  if (dateKey === today) return "today";
  if (dateKey === localDateKey(y)) return "yesterday";
  const [yy, mm, dd] = dateKey.split("-").map(Number);
  return `on ${new Date(yy, mm - 1, dd).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;
}
