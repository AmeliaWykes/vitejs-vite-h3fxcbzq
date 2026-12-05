import { Icon } from "./Icon";
import { useState, type CSSProperties } from "react";
import { addDays, daysBetween, niceDate, todayKey } from "../lib/treatmentDates";

/**
 * Some clinics need ID checks, virology / sexual health screening and a baseline scan
 * redone if they're more than about 3 months old. When one is getting close to that
 * (and nothing newer is booked), this suggests booking another, with an option to ignore it.
 */

const DISMISS_KEY = "ivf-retest-dismissed";
const WARN_FROM_DAYS = 75; // about 2 and a half months
const VALID_DAYS = 91; // about 3 months

const KINDS = [
  { id: "id", label: "ID check", match: /\bid check|identity/i, book: "ID Check" },
  { id: "virology", label: "Virology and sexual health screening", match: /virology|sexual health|blood test \(screening\)|hiv|hepatitis/i, book: "Blood test (Virology & Sexual Health Screening)" },
  { id: "baseline", label: "Baseline scan", match: /baseline/i, book: "Ultrasound (Baseline)" },
] as const;

interface Appt {
  id: string;
  date: string;
  type: string;
}

function readAppts(): Appt[] {
  try {
    const raw = JSON.parse(localStorage.getItem("ivf-appointments") || "[]");
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.appointments) ? raw.appointments : [];
    return list.filter((a: Appt) => a && typeof a.id === "string" && typeof a.type === "string" && /^\d{4}-\d{2}-\d{2}$/.test(a.date));
  } catch {
    return [];
  }
}

function readDismissed(): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(DISMISS_KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

export interface RetestDue {
  kind: (typeof KINDS)[number];
  last: Appt;
  expires: string;
  daysLeft: number;
}

/** Checks that are close to (or past) 3 months old, with nothing newer booked, and not dismissed. */
export function retestsDue(today = todayKey()): RetestDue[] {
  const appts = readAppts();
  const dismissed = readDismissed();
  const out: RetestDue[] = [];
  for (const kind of KINDS) {
    const mine = appts.filter((a) => kind.match.test(a.type)).sort((a, b) => a.date.localeCompare(b.date));
    const last = mine[mine.length - 1];
    if (!last || last.date > today) continue; // nothing yet, or the next one is already booked
    if (dismissed[kind.id] === last.id) continue;
    const age = daysBetween(last.date, today);
    if (age < WARN_FROM_DAYS) continue;
    const expires = addDays(last.date, VALID_DAYS);
    out.push({ kind, last, expires, daysLeft: daysBetween(today, expires) });
  }
  return out;
}

const S = {
  card: { padding: "14px 16px", borderRadius: 20, background: "#fbf0dc", border: "1px solid rgba(201,154,116,0.35)" } as CSSProperties,
  book: { minHeight: 42, padding: "0 16px", border: "none", borderRadius: 999, background: "#33291f", color: "#fbf8f2", font: "inherit", fontSize: 14.5, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  ignore: { minHeight: 42, padding: "0 6px", border: "none", background: "none", font: "inherit", fontSize: 14, fontWeight: 700, color: "#776a5a", cursor: "pointer" } as CSSProperties,
};

export default function RetestReminders({ onBook }: { onBook: (type: string) => void }) {
  const [, refresh] = useState(0);
  const due = retestsDue();
  if (!due.length) return null;

  const dismiss = (d: RetestDue) => {
    const next = { ...readDismissed(), [d.kind.id]: d.last.id };
    try {
      localStorage.setItem(DISMISS_KEY, JSON.stringify(next));
    } catch {
      /* fine */
    }
    refresh((n) => n + 1);
  };

  return (
    <div style={{ display: "grid", gap: 10 }}>
      {due.map((d) => (
        <section key={d.kind.id} style={S.card} aria-label={`${d.kind.label} may need redoing`}>
          <p style={{ margin: 0, fontSize: 15.5, fontWeight: 800, color: "#33291f" }}>
            <Icon name="hourglass" size={17} style={{ marginRight: 6 }} />
            {d.kind.label}: {d.daysLeft > 0 ? `3 months is up in ${d.daysLeft} day${d.daysLeft === 1 ? "" : "s"}` : "over 3 months ago"}
          </p>
          <p style={{ margin: "4px 0 0", fontSize: 14, lineHeight: 1.5, color: "#5a4c3c" }}>
            Your last one was {niceDate(d.last.date)}. Some clinics need this redone every 3 months, so it may be worth booking another. Check with your clinic.
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
            <button type="button" style={S.book} onClick={() => onBook(d.kind.book)}>
              Add appointment
            </button>
            <button type="button" style={S.ignore} onClick={() => dismiss(d)}>
              My clinic doesn't need it
            </button>
          </div>
        </section>
      ))}
    </div>
  );
}
