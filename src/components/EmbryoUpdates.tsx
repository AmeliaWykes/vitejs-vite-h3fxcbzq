import { Icon } from "./Icon";
import { useEffect, useState, type CSSProperties } from "react";
import { addDays, niceDate, todayKey } from "../lib/treatmentDates";
import { BANK_CHANGED, addLabEmbryosToBank, bankGradesFor, describeGap, gapFor, syncBlastocystsToBank } from "../lib/embryoLink";

/**
 * Embryo updates diary: the calls from the lab after egg collection (day 1, 3, 5, 6),
 * so the numbers are in one place instead of in your head.
 */

export const UPDATES_KEY = "ivf-embryo-updates";
const CHANGED = "ivf-embryo-updates-updated";

type StepId = "collected" | "mature" | "fertilised" | "day3" | "day5" | "day6" | "frozen" | "transferred";

interface Round {
  id: string;
  appointmentId?: string;
  collectionDate: string;
  counts: Partial<Record<StepId, string>>;
  notes: Partial<Record<StepId, string>>;
  /** Grade of each blastocyst, in order: day 5 ones, then day 6 ones. */
  grades?: { day5?: string[]; day6?: string[] };
  createdAt: string;
}

type GradeDay = "day5" | "day6";
const MAX_GRADED = 30;
const blastCount = (v: string | undefined) => Math.min(MAX_GRADED, Math.max(0, Number(v?.trim() || 0) || 0));

const STEPS: { id: StepId; day: number | null; label: string; hint: string }[] = [
  { id: "collected", day: 0, label: "Eggs collected", hint: "Egg collection day" },
  { id: "mature", day: 0, label: "Mature eggs", hint: "Often told on the day, or with the day 1 call" },
  { id: "fertilised", day: 1, label: "Fertilised", hint: "Day 1 call" },
  { id: "day3", day: 3, label: "Still developing on day 3", hint: "Day 3 update (not every clinic calls)" },
  { id: "day5", day: 5, label: "Blastocysts on day 5", hint: "Day 5 update" },
  { id: "day6", day: 6, label: "Extra blastocysts on day 6", hint: "Any more that reached blastocyst on day 6" },
  { id: "transferred", day: null, label: "Transferred (fresh)", hint: "If you had a fresh transfer" },
  { id: "frozen", day: null, label: "Frozen", hint: "Embryos frozen for later" },
];

function readRounds(): Round[] {
  try {
    const v = JSON.parse(localStorage.getItem(UPDATES_KEY) || "[]");
    return Array.isArray(v) ? v.filter((r) => r && typeof r.id === "string") : [];
  } catch {
    return [];
  }
}

function writeRounds(list: Round[]) {
  try {
    localStorage.setItem(UPDATES_KEY, JSON.stringify(list));
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(CHANGED));
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const str = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : "");

const S = {
  card: { borderRadius: 24, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.16)", padding: 18, marginBottom: 16, boxShadow: "0 10px 24px -22px rgba(51,41,31,0.5)" } as CSSProperties,
  title: { margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.35rem", color: "#33291f" } as CSSProperties,
  sub: { margin: "4px 0 0", fontSize: 14, lineHeight: 1.5, color: "#6f6457" } as CSSProperties,
  btn: { minHeight: 46, padding: "0 18px", border: "none", borderRadius: 999, background: "#6c7150", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  link: { border: "none", background: "none", padding: "8px 0", font: "inherit", fontSize: 14, fontWeight: 700, color: "#5f6447", cursor: "pointer" } as CSSProperties,
  num: { width: 64, boxSizing: "border-box", padding: "10px 8px", borderRadius: 12, border: "1px solid rgba(125,129,93,0.3)", background: "#fffdf9", font: "inherit", fontSize: 17, fontWeight: 700, textAlign: "center", color: "#33291f" } as CSSProperties,
  note: { display: "block", width: "100%", boxSizing: "border-box", marginTop: 6, padding: "9px 12px", borderRadius: 12, border: "1px solid rgba(125,129,93,0.22)", background: "#fbf8f2", font: "inherit", fontSize: 15, color: "#33291f" } as CSSProperties,
};

/** Blastocysts from day 5 and day 6 added together ("" if neither is filled in). */
export function totalBlastocysts(counts: Round["counts"]): string {
  const d5 = counts.day5?.trim() ?? "";
  const d6 = counts.day6?.trim() ?? "";
  if (!d5 && !d6) return "";
  return String((Number(d5) || 0) + (Number(d6) || 0));
}

function Funnel({ round }: { round: Round }) {
  const blasts = totalBlastocysts(round.counts);
  const bars = STEPS.filter((s) => s.id !== "transferred" && s.id !== "day5" && s.id !== "day6" && round.counts[s.id]?.trim()).map((s) => ({ id: s.id, label: s.label, n: Number(round.counts[s.id]) || 0 }));
  if (blasts) bars.splice(bars.findIndex((b) => b.id === "frozen") === -1 ? bars.length : bars.findIndex((b) => b.id === "frozen"), 0, { id: "day5", label: "Blastocysts (day 5 + 6)", n: Number(blasts) });
  if (bars.length < 2) return null;
  const max = Math.max(...bars.map((b) => b.n), 1);
  return (
    <div aria-hidden="true" style={{ display: "grid", gap: 6, margin: "14px 0 4px" }}>
      {bars.map((b) => (
        <div key={b.label} style={{ display: "grid", gridTemplateColumns: "1fr auto", alignItems: "center", gap: 10 }}>
          <div style={{ position: "relative", height: 24, borderRadius: 999, background: "rgba(125,129,93,0.12)", overflow: "hidden" }}>
            <div style={{ width: `${Math.max(6, (b.n / max) * 100)}%`, height: "100%", borderRadius: 999, background: "linear-gradient(90deg, #d6dbbd, #b5bc95)" }} />
            <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", paddingLeft: 10, color: "#33291f", fontSize: 12, fontWeight: 700, whiteSpace: "nowrap" }}>{b.label}</span>
          </div>
          <strong style={{ minWidth: 24, textAlign: "right", fontSize: 16, color: "#33291f" }}>{b.n}</strong>
        </div>
      ))}
    </div>
  );
}

export interface CollectionAppointment {
  id: string;
  date: string;
  eggsCollected?: string;
  eggsMature?: string;
  eggsFertilised?: string;
  blastocysts?: string;
}

/** Keeps the appointment's own egg numbers in step, so the treatment summary and rounds still see them. */
function copyToAppointment(appointmentId: string, counts: Round["counts"]) {
  try {
    const raw = JSON.parse(localStorage.getItem("ivf-appointments") || "[]");
    const wrapped = !Array.isArray(raw) && Array.isArray(raw?.appointments);
    const list: Record<string, unknown>[] = wrapped ? raw.appointments : Array.isArray(raw) ? raw : [];
    let changed = false;
    const next = list.map((a) => {
      if (a?.id !== appointmentId) return a;
      const blasts = totalBlastocysts(counts);
      const patch = { eggsCollected: counts.collected ?? "", eggsMature: counts.mature ?? "", eggsFertilised: counts.fertilised ?? "", blastocysts: blasts };
      if (Object.entries(patch).every(([k, v]) => (a[k] ?? "") === v)) return a;
      changed = true;
      return { ...a, ...patch, updatedAt: new Date().toISOString() };
    });
    if (!changed) return;
    localStorage.setItem("ivf-appointments", JSON.stringify(wrapped ? { ...raw, appointments: next } : next));
    window.dispatchEvent(new Event("ivf-appointments-updated"));
  } catch {
    /* ignore */
  }
}

/** Makes every egg collection appointment's numbers match its embryo updates (used by the Results page). */
export function syncEmbryoTotals() {
  let appts: { id?: unknown; date?: unknown; type?: unknown }[] = [];
  try {
    const raw = JSON.parse(localStorage.getItem("ivf-appointments") || "[]");
    appts = Array.isArray(raw) ? raw : Array.isArray(raw?.appointments) ? raw.appointments : [];
  } catch {
    /* ignore */
  }
  for (const r of readRounds()) {
    const id =
      r.appointmentId ??
      appts.find((a) => a?.date === r.collectionDate && typeof a.type === "string" && /egg collection|oocyte aspiration|egg retrieval/i.test(a.type))?.id;
    if (typeof id === "string") copyToAppointment(id, r.counts);
  }
}

/** Embryo updates for one egg collection, shown on that appointment's card. */
const SAVE_BTN: CSSProperties = {
  padding: "10px 22px",
  borderRadius: 999,
  border: "none",
  background: "#33291f",
  color: "#fbf8f2",
  font: "inherit",
  fontSize: 15,
  fontWeight: 700,
  cursor: "pointer",
};
const CANCEL_BTN: CSSProperties = { border: "none", background: "none", padding: 0, font: "inherit", fontSize: 14, fontWeight: 700, color: "#776a5a", cursor: "pointer" };

export default function EmbryoUpdates({ appointment }: { appointment: CollectionAppointment }) {
  const [rounds, setRounds] = useState<Round[]>(readRounds);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const refresh = () => setRounds(readRounds());
    window.addEventListener(CHANGED, refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener(BANK_CHANGED, refresh);
    return () => {
      window.removeEventListener(CHANGED, refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener(BANK_CHANGED, refresh);
    };
  }, []);

  const findRound = (list: Round[]) =>
    list.find((r) => r.appointmentId === appointment.id) ?? list.find((r) => !r.appointmentId && r.collectionDate === appointment.date);

  const fromAppointment = (): Round => ({
    id: newId(),
    appointmentId: appointment.id,
    collectionDate: appointment.date,
    counts: {
      collected: str(appointment.eggsCollected),
      mature: str(appointment.eggsMature),
      fertilised: str(appointment.eggsFertilised),
      day5: str(appointment.blastocysts),
    },
    notes: {},
    createdAt: new Date().toISOString(),
  });

  const round = findRound(rounds) ?? fromAppointment();

  /** Typed changes wait here until Save is pressed. */
  const [draft, setDraft] = useState<Pick<Round, "counts" | "notes" | "grades"> | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const update = (field: "counts" | "notes", step: StepId, value: string) => {
    setJustSaved(false);
    setDraft((d) => {
      const base = d ?? { counts: round.counts, notes: round.notes, grades: round.grades };
      return { ...base, [field]: { ...base[field], [step]: value } };
    });
  };

  // Grades: what's typed, else what was saved here, else what's in the embryo bank.
  const [bankGrades, setBankGrades] = useState<Record<string, string>>(() => bankGradesFor(appointment.date));
  useEffect(() => {
    const refresh = () => setBankGrades(bankGradesFor(appointment.date));
    window.addEventListener(BANK_CHANGED, refresh);
    return () => window.removeEventListener(BANK_CHANGED, refresh);
  }, [appointment.date]);
  const gradeOf = (g: Round["grades"] | undefined, day: GradeDay, i: number) =>
    g?.[day]?.[i] ?? round.grades?.[day]?.[i] ?? bankGrades[`${day}-${i + 1}`] ?? "";
  const updateGrade = (day: GradeDay, i: number, value: string) => {
    setJustSaved(false);
    setDraft((d) => {
      const base = d ?? { counts: round.counts, notes: round.notes, grades: round.grades };
      const n = blastCount(base.counts[day]);
      const list = Array.from({ length: n }, (_, k) => gradeOf(base.grades, day, k));
      list[i] = value.slice(0, 12);
      return { ...base, grades: { ...base.grades, [day]: list } };
    });
  };
  const [bankSaved, setBankSaved] = useState("");

  const saveDraft = () => {
    if (!draft) return;
    const list = readRounds();
    const existing = findRound(list);
    const base = existing ?? round;
    const n5 = blastCount(draft.counts.day5);
    const n6 = blastCount(draft.counts.day6);
    const grades = {
      day5: Array.from({ length: n5 }, (_, i) => gradeOf(draft.grades, "day5", i).trim()),
      day6: Array.from({ length: n6 }, (_, i) => gradeOf(draft.grades, "day6", i).trim()),
    };
    const next: Round = { ...base, appointmentId: appointment.id, collectionDate: appointment.date, counts: draft.counts, notes: draft.notes, grades };
    const saved = existing ? list.map((r) => (r === existing ? next : r)) : [...list, next];
    setRounds(saved);
    writeRounds(saved);
    copyToAppointment(appointment.id, next.counts);
    if (n5 + n6 > 0) {
      syncBlastocystsToBank(appointment.date, grades.day5, grades.day6);
      setBankSaved(`${n5 + n6} ${n5 + n6 === 1 ? "embryo is" : "embryos are"} in your embryo bank`);
    } else setBankSaved("");
    setDraft(null);
    setJustSaved(true);
  };

  const today = todayKey();
  const latest = [...STEPS].reverse().find((s) => round.counts[s.id]?.trim());
  const blastTotal = totalBlastocysts(round.counts);
  const summary = !latest
    ? "Note the lab's calls as they come in"
    : latest.id === "day5" || latest.id === "day6"
      ? `Blastocysts: ${blastTotal}${round.counts.day6?.trim() ? ` (${round.counts.day5?.trim() || 0} on day 5, ${round.counts.day6.trim()} on day 6)` : ""}`
      : `${latest.label}: ${round.counts[latest.id]}`;

  // Bring the appointment's numbers up to date (e.g. after the day 6 count started adding to day 5).
  const saved = findRound(rounds);
  useEffect(() => {
    if (saved) copyToAppointment(appointment.id, saved.counts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved ? JSON.stringify(saved.counts) : ""]);
  const r = draft ? { ...round, ...draft } : round;
  const gap = saved && !draft ? gapFor(appointment.date) : undefined;
  const [bankNote, setBankNote] = useState("");

  return (
    <div style={{ marginTop: 12, borderRadius: 18, border: "1px solid rgba(125,129,93,0.2)", background: "#fbf8f2" }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "12px 14px", border: "none", background: "none", font: "inherit", textAlign: "left", cursor: "pointer" }}
      >
        <span aria-hidden="true" style={{ color: "#7d815d", display: "inline-flex" }}><Icon name="dish" size={20} /></span>
        <span style={{ flex: 1 }}>
          <strong style={{ display: "block", fontSize: 15, color: "#33291f" }}>Embryo updates</strong>
          <span style={{ display: "block", fontSize: 13, color: "#6f6457" }}>
            {summary}
          </span>
        </span>
        <span aria-hidden="true" style={{ color: "#776a5a", fontSize: 20, transform: open ? "rotate(90deg)" : "none" }}>›</span>
      </button>

      {open && (
        <div style={{ padding: "0 12px 12px" }}>
          <Funnel round={r} />
          <ul style={{ listStyle: "none", margin: "8px 0 0", padding: 0, display: "grid", gap: 10 }}>
            {STEPS.map((s) => {
              const date = s.day !== null ? addDays(r.collectionDate, s.day) : null;
              const due = date === today;
              const inputId = `${appointment.id}-${s.id}`;
              return (
                <li key={s.id} style={{ padding: "10px 12px", borderRadius: 16, background: due ? "#eef0e3" : "#fffdf9" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <label htmlFor={inputId} style={{ flex: 1 }}>
                      <strong style={{ display: "block", fontSize: 15, color: "#33291f" }}>{s.label}</strong>
                      <span style={{ display: "block", fontSize: 13, color: "#6f6457" }}>
                        {s.hint}
                        {date ? ` · ${niceDate(date)}` : ""}
                        {due ? " · today" : ""}
                      </span>
                    </label>
                    <input
                      id={inputId}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={r.counts[s.id] ?? ""}
                      onChange={(e) => update("counts", s.id, e.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
                      placeholder="–"
                      style={S.num}
                    />
                  </div>
                  {(r.counts[s.id] || r.notes[s.id]) && (
                    <input
                      value={r.notes[s.id] ?? ""}
                      onChange={(e) => update("notes", s.id, e.target.value)}
                      placeholder={s.id === "day5" || s.id === "day6" ? "Anything else they said?" : "Anything else they said? (grades, etc.)"}
                      aria-label={`Notes for ${s.label}`}
                      style={S.note}
                    />
                  )}
                  {(s.id === "day5" || s.id === "day6") && blastCount(r.counts[s.id]) > 0 && (
                    <div style={{ marginTop: 10 }}>
                      <p style={{ margin: "0 0 6px", fontSize: 13, fontWeight: 700, color: "#5f6447" }}>Grades</p>
                      <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6 }}>
                        {Array.from({ length: blastCount(r.counts[s.id]) }, (_, i) => {
                          const number = (s.id === "day6" ? blastCount(r.counts.day5) : 0) + i + 1;
                          const gid = `${appointment.id}-${s.id}-grade-${i}`;
                          return (
                            <li key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <label htmlFor={gid} style={{ flex: 1, fontSize: 15, color: "#33291f" }}>
                                Embryo {number}
                              </label>
                              <input
                                id={gid}
                                value={gradeOf(draft?.grades, s.id as GradeDay, i)}
                                onChange={(e) => updateGrade(s.id as GradeDay, i, e.target.value)}
                                placeholder="e.g. 4AA"
                                autoCapitalize="characters"
                                autoComplete="off"
                                aria-label={`Grade for embryo ${number}`}
                                style={{ ...S.num, width: 110, fontSize: 16 }}
                              />
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {(draft || justSaved) && (
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 12 }}>
              {draft && (
                <>
                  <button type="button" onClick={saveDraft} style={SAVE_BTN}>
                    Save
                  </button>
                  <button type="button" onClick={() => setDraft(null)} style={CANCEL_BTN}>
                    Cancel
                  </button>
                </>
              )}
              {!draft && justSaved && (
                <span role="status" style={{ fontSize: 14, fontWeight: 700, color: "#5f6447" }}>
                  Saved ✓{bankSaved && (
                    <>
                      {" "}· {bankSaved}.{" "}
                      <a href="#about/embryos" style={{ color: "#5f6447" }}>See embryo bank →</a>
                    </>
                  )}
                </span>
              )}
            </div>
          )}
          {gap && gap.missingFrozen + gap.missingTransferred > 0 && (
            <div style={{ marginTop: 12, padding: "12px 14px", borderRadius: 16, background: "#eef0e3" }}>
              <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.5, color: "#33291f" }}>
                Add {describeGap(gap)} to your embryo bank? You can then add grades and test results for each one.
              </p>
              <button
                type="button"
                onClick={() => {
                  const n = addLabEmbryosToBank(appointment.date);
                  setBankNote(n ? `Added ${n} to your embryo bank (Round ${gap.roundNumber}).` : "");
                  setRounds(readRounds());
                }}
                style={{ ...S.btn, marginTop: 10 }}
              >
                Add to embryo bank
              </button>
            </div>
          )}
          {gap && gap.missingFrozen + gap.missingTransferred === 0 && (gap.inBankFrozen + gap.inBankTransferred > 0) && (
            <p style={{ ...S.sub, marginTop: 12 }}>
              {bankNote ? `✓ ${bankNote} ` : `In your embryo bank: ${gap.inBankFrozen} frozen${gap.inBankTransferred ? `, ${gap.inBankTransferred} transferred` : ""}. `}
              <a href="#about/embryos" style={{ fontWeight: 700, color: "#5f6447" }}>See embryo bank →</a>
            </p>
          )}
          <p style={{ ...S.sub, marginTop: 12 }}>
            It's normal for numbers to drop at each stage. Your embryologist can explain what yours mean.
          </p>
        </div>
      )}
    </div>
  );
}
