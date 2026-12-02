/**
 * Injection site rotation, shared by the Medication page and the Community
 * "Injection Tips" page so a spot logged in one shows in the other. Saved under
 * an "ivf-" key so it's backed up and shared with a partner who can see
 * Medication.
 */
export const INJECTION_SITES = [
  { id: "left-stomach", label: "Left stomach" },
  { id: "right-stomach", label: "Right stomach" },
  { id: "left-thigh", label: "Left thigh" },
  { id: "right-thigh", label: "Right thigh" },
] as const;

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
    return Array.isArray(parsed) ? parsed.filter((e) => e && typeof e.siteId === "string") : [];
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

export function siteLabel(siteId: string) {
  return INJECTION_SITES.find((s) => s.id === siteId)?.label ?? siteId;
}

/** The next spot in the rotation after the last one used. */
export function suggestedSite(log: SiteLogEntry[]) {
  const last = log[log.length - 1];
  const index = last ? INJECTION_SITES.findIndex((s) => s.id === last.siteId) : -1;
  return INJECTION_SITES[(index + 1) % INJECTION_SITES.length];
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
