import { otherPersonName } from "../lib/sync";
import { useState, type CSSProperties } from "react";
import { askConfirm } from "./ConfirmSheet";
import { CollapsibleCard } from "./CollapsibleCard";
import { DateField } from "./Pickers";
import { niceDate, todayKey } from "../lib/treatmentDates";

/**
 * Cervical screening (smear test) history: dates and results, and roughly when the next one is due.
 * Many fertility clinics ask that screening is up to date before treatment starts.
 */

export const SMEAR_KEY = "ivf-smear-tests";

const RESULTS = [
  { id: "waiting", label: "Waiting for results", next: null, note: "" },
  { id: "hpv-neg", label: "HPV negative (all clear)", next: 60, note: "Some people are still on 3-yearly tests and move to every 5 years after their next clear result. Your result letter says when you're next due." },
  { id: "hpv-pos-normal", label: "HPV positive, no abnormal cells", next: 12, note: "You'll usually be invited back in 1 year, to check the HPV has cleared." },
  { id: "hpv-pos-abnormal", label: "HPV positive, with abnormal cells", next: null, note: "You'll usually be referred for a colposcopy (a closer look at the cervix). Let your fertility clinic know, as they may want to wait for the result." },
  { id: "inadequate", label: "Inadequate sample (needs repeating)", next: 3, note: "It's usually repeated after 3 months. This is common and nothing to worry about." },
  { id: "colposcopy", label: "Colposcopy or treatment done", next: null, note: "Follow the plan your colposcopy team gave you for your next test." },
  { id: "other", label: "Other", next: null, note: "" },
] as const;
type ResultId = (typeof RESULTS)[number]["id"];

interface SmearTest {
  id: string;
  date: string;
  result: ResultId;
  /** For a clear result: years until the next invite (3 or 5). */
  years?: 3 | 5;
  notes?: string;
}

function readTests(): SmearTest[] {
  try {
    const v = JSON.parse(localStorage.getItem(SMEAR_KEY) || "[]");
    return Array.isArray(v) ? v.filter((t) => t && typeof t.date === "string" && typeof t.result === "string") : [];
  } catch {
    return [];
  }
}

function writeTests(list: SmearTest[]) {
  try {
    localStorage.setItem(SMEAR_KEY, JSON.stringify(list));
  } catch {
    /* storage blocked */
  }
}

const addMonths = (key: string, months: number) => {
  const d = new Date(`${key}T12:00:00`);
  d.setMonth(d.getMonth() + months);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const fullDate = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
/** Before July 2025, clear results in England under 50 were usually followed by a 3-year invite. */
const defaultYears = (date: string): 3 | 5 => (date && date < "2025-07-01" ? 3 : 5);
const monthsUntilNext = (t: SmearTest): number | null => (t.result === "hpv-neg" ? (t.years ?? defaultYears(t.date)) * 12 : resultInfo(t.result).next);
const monthYear = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
const resultInfo = (id: string) => RESULTS.find((r) => r.id === id) ?? RESULTS[RESULTS.length - 1];
const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

const S = {
  card: { padding: 18, borderRadius: 24, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.16)", boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)" } as CSSProperties,
  h2: { margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.3rem", color: "#33291f" } as CSSProperties,
  small: { margin: "8px 0 0", fontSize: 13, lineHeight: 1.5, color: "#6f6457" } as CSSProperties,
  label: { display: "grid", gap: 6, fontSize: 14, fontWeight: 700, color: "#4a3f33" } as CSSProperties,
  input: { width: "100%", boxSizing: "border-box", minHeight: 46, padding: "10px 12px", borderRadius: 14, border: "1px solid #d8cebf", background: "#fffdf9", font: "inherit", fontSize: 16, color: "#33291f" } as CSSProperties,
  save: { minHeight: 46, padding: "0 22px", border: "none", borderRadius: 999, background: "#33291f", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  ghost: { minHeight: 46, padding: "0 18px", border: "1px solid rgba(125,129,93,0.3)", borderRadius: 999, background: "#fffdf9", color: "#5f6544", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  link: { border: "none", background: "none", padding: "6px 0", font: "inherit", fontSize: 14, fontWeight: 700, color: "#6c7150", cursor: "pointer" } as CSSProperties,
};

/** The most recent test, for the treatment summary. */
export function latestSmear(): { date: string; result: string; nextDue: string | null; notes?: string } | null {
  const latest = [...readTests()].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!latest) return null;
  const months = monthsUntilNext(latest);
  return {
    date: fullDate(latest.date),
    result: resultInfo(latest.result).label,
    nextDue: months ? monthYear(addMonths(latest.date, months)) : null,
    notes: latest.notes,
  };
}

export default function CervicalScreening() {
  const [tests, setTests] = useState<SmearTest[]>(readTests);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [result, setResult] = useState<ResultId>("hpv-neg");
  const [notes, setNotes] = useState("");
  const [years, setYears] = useState<3 | 5 | null>(null);

  const sorted = [...tests].sort((a, b) => b.date.localeCompare(a.date));
  const latest = sorted[0];
  const info = latest ? resultInfo(latest.result) : null;
  const nextMonths = latest ? monthsUntilNext(latest) : null;
  const nextDue = latest && nextMonths ? addMonths(latest.date, nextMonths) : null;
  const today = todayKey();
  const overdue = nextDue !== null && nextDue <= today;
  const soon = nextDue !== null && !overdue && nextDue <= addMonths(today, 3);

  const save = (list: SmearTest[]) => {
    setTests(list);
    writeTests(list);
  };
  const open = (t?: SmearTest) => {
    setEditingId(t?.id ?? null);
    setDate(t?.date ?? "");
    setResult(t?.result ?? "hpv-neg");
    setNotes(t?.notes ?? "");
    setYears(t?.years ?? null);
    setAdding(true);
  };
  const submit = () => {
    if (!date) return;
    const entry: SmearTest = {
      id: editingId ?? newId(),
      date,
      result,
      ...(result === "hpv-neg" ? { years: years ?? defaultYears(date) } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    };
    save(editingId ? tests.map((t) => (t.id === editingId ? entry : t)) : [...tests, entry]);
    setAdding(false);
  };
  const remove = async (t: SmearTest) => {
    const ok = await askConfirm({ title: "Remove this test?", body: `The smear test from ${fullDate(t.date)} will be removed.`, yes: "Remove", danger: true });
    if (ok) save(tests.filter((x) => x.id !== t.id));
  };

  return (
    <CollapsibleCard
      id="smear-title"
      title="Cervical screening"
      icon="🌸"
      storageKey="ui-health-smear-open"
      defaultOpen
      summary={latest && info ? `Last test ${fullDate(latest.date)} · ${info.label}${nextDue ? ` · next around ${monthYear(nextDue)}` : ""}` : "No tests added"}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
        <p style={S.small}>Your smear tests and results. Many fertility clinics ask that screening is up to date before you start treatment.</p>
        {!adding && latest && (
          <button type="button" style={{ ...S.link, whiteSpace: "nowrap", marginTop: 2 }} onClick={() => open()}>
            + Add a test
          </button>
        )}
      </div>

      {latest && info && !adding && (
        <div style={{ marginTop: 12, padding: "14px 16px", borderRadius: 18, background: overdue ? "#fbe8e4" : soon ? "#fbf0dc" : "#eef0e3" }}>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "#7d815d" }}>Last test</p>
          <p style={{ margin: "4px 0 0", fontFamily: '"DM Serif Text", Georgia, serif', fontSize: "1.25rem", color: "#33291f" }}>{fullDate(latest.date)}</p>
          <p style={{ margin: "2px 0 0", fontSize: 15, fontWeight: 700, color: "#4a3f33" }}>{info.label}</p>
          {nextDue && (
            <p style={{ margin: "8px 0 0", fontSize: 14.5, color: overdue ? "#8a3b2e" : "#4a3f33" }}>
              {overdue ? `Your next test was due around ${monthYear(nextDue)}. Your GP surgery can book it.` : `Next one due around ${monthYear(nextDue)}.`}
            </p>
          )}
          {info.note && <p style={S.small}>{info.note}</p>}
        </div>
      )}

      {adding && (
        <div style={{ display: "grid", gap: 12, marginTop: 14 }}>
          <div style={S.label}>
            Date of test
            <DateField value={date} onChange={setDate} label="Date of test" quick={["today"]} max={today} />
            <span style={{ fontSize: 12.5, fontWeight: 500, color: "#776a5a" }}>Tap the month at the top of the calendar to jump to another year.</span>
          </div>
          <label style={S.label}>
            Result
            <select value={result} onChange={(e) => setResult(e.target.value as ResultId)} style={S.input}>
              {RESULTS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
          {result === "hpv-neg" && (
            <div style={S.label}>
              When does your letter say your next test is?
              <div style={{ display: "flex", gap: 8 }} role="group" aria-label="Next test in">
                {([3, 5] as const).map((y) => {
                  const on = (years ?? defaultYears(date)) === y;
                  return (
                    <button
                      key={y}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setYears(y)}
                      style={{ ...S.ghost, minHeight: 42, flex: 1, ...(on ? { background: "#33291f", color: "#fbf8f2", borderColor: "#33291f" } : {}) }}
                    >
                      In {y} years
                    </button>
                  );
                })}
              </div>
              <span style={{ fontSize: 12.5, fontWeight: 500, color: "#776a5a" }}>Some people are still on 3 years, and move to 5 years after their next clear test.</span>
            </div>
          )}
          <label style={S.label}>
            Notes (optional)
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. colposcopy booked for March" style={S.input} />
          </label>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" style={{ ...S.save, opacity: date ? 1 : 0.5 }} disabled={!date} onClick={submit}>
              {editingId ? "Save changes" : "Save test"}
            </button>
            <button type="button" style={S.ghost} onClick={() => setAdding(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {sorted.length > 0 && !adding && (
        <ul style={{ listStyle: "none", margin: "12px 0 0", padding: 0 }}>
          {sorted.map((t, i) => (
            <li key={t.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderTop: i ? "1px solid rgba(125,129,93,0.14)" : "none" }}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ display: "block", fontSize: 15, color: "#33291f" }}>{fullDate(t.date)}</strong>
                <span style={{ display: "block", fontSize: 13.5, color: "#6f6457" }}>
                  {resultInfo(t.result).label}
                  {t.notes ? ` · ${t.notes}` : ""}
                </span>
              </span>
              <button type="button" style={S.link} onClick={() => open(t)}>
                Edit
              </button>
              <button type="button" style={{ ...S.link, color: "#9a4a55" }} onClick={() => void remove(t)} aria-label={`Remove test from ${fullDate(t.date)}`}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      {!latest && !adding && (
        <button type="button" style={{ ...S.ghost, marginTop: 12 }} onClick={() => open()}>
          Add your last smear test
        </button>
      )}

      <p style={S.small}>
        Across the UK, people aged 25 to 64 are invited every 3 or 5 years. Some people are still on 3-yearly tests, and move to every 5 years after their next clear result. Your result letter says when you're next due. Book through your GP surgery or a sexual health clinic.
        These details are only on your account and aren't shared with {otherPersonName() || "anyone you link with"}.
      </p>
    </CollapsibleCard>
  );
}
