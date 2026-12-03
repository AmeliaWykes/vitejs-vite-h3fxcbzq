import { useEffect, useState, type CSSProperties } from "react";
import { askConfirm } from "./ConfirmSheet";
import { DateField } from "./Pickers";
import { addDays, COLLECTION_MATCH, niceDate, todayKey } from "../lib/treatmentDates";

/**
 * Embryo updates diary: the calls from the lab after egg collection (day 1, 3, 5, 6),
 * so the numbers are in one place instead of in your head.
 */

export const UPDATES_KEY = "ivf-embryo-updates";
const CHANGED = "ivf-embryo-updates-updated";

type StepId = "collected" | "mature" | "fertilised" | "day3" | "day5" | "day6" | "frozen" | "transferred";

interface Round {
  id: string;
  collectionDate: string;
  counts: Partial<Record<StepId, string>>;
  notes: Partial<Record<StepId, string>>;
  createdAt: string;
}

const STEPS: { id: StepId; day: number | null; label: string; hint: string }[] = [
  { id: "collected", day: 0, label: "Eggs collected", hint: "Egg collection day" },
  { id: "mature", day: 0, label: "Mature eggs", hint: "Often told on the day, or with the day 1 call" },
  { id: "fertilised", day: 1, label: "Fertilised", hint: "Day 1 call" },
  { id: "day3", day: 3, label: "Still developing on day 3", hint: "Day 3 update (not every clinic calls)" },
  { id: "day5", day: 5, label: "Blastocysts on day 5", hint: "Day 5 update" },
  { id: "day6", day: 6, label: "Blastocysts by day 6", hint: "Final update, total so far" },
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

/** Most recent egg collection appointment, to start a round from (with any numbers already noted there). */
function latestCollection(): Record<string, string> | undefined {
  try {
    const raw = JSON.parse(localStorage.getItem("ivf-appointments") || "[]");
    const list: Record<string, string>[] = (Array.isArray(raw) ? raw : raw?.appointments ?? []).filter(
      (a: Record<string, unknown>) => a && typeof a.type === "string" && typeof a.date === "string",
    );
    return list.filter((a) => COLLECTION_MATCH.test(a.type)).sort((a, b) => b.date.localeCompare(a.date))[0];
  } catch {
    return undefined;
  }
}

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

function Funnel({ round }: { round: Round }) {
  const bars = STEPS.filter((s) => s.id !== "transferred" && round.counts[s.id]?.trim()).map((s) => ({ label: s.label, n: Number(round.counts[s.id]) || 0 }));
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

export default function EmbryoUpdates() {
  const [rounds, setRounds] = useState<Round[]>(readRounds);
  const [openId, setOpenId] = useState<string | null>(() => readRounds().sort((a, b) => b.collectionDate.localeCompare(a.collectionDate))[0]?.id ?? null);
  const [starting, setStarting] = useState(false);
  const [newDate, setNewDate] = useState(() => latestCollection()?.date ?? "");

  useEffect(() => {
    const refresh = () => setRounds(readRounds());
    window.addEventListener(CHANGED, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(CHANGED, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const save = (next: Round[]) => {
    setRounds(next);
    writeRounds(next);
  };

  const start = () => {
    if (!newDate) return;
    const appt = latestCollection();
    const fromAppt = appt && appt.date === newDate;
    const round: Round = {
      id: newId(),
      collectionDate: newDate,
      counts: fromAppt
        ? { collected: str(appt.eggsCollected), mature: str(appt.eggsMature), fertilised: str(appt.eggsFertilised), day5: str(appt.blastocysts) }
        : {},
      notes: {},
      createdAt: new Date().toISOString(),
    };
    save([...readRounds(), round]);
    setOpenId(round.id);
    setStarting(false);
  };

  const update = (id: string, field: "counts" | "notes", step: StepId, value: string) =>
    save(readRounds().map((r) => (r.id === id ? { ...r, [field]: { ...r[field], [step]: value } } : r)));

  const remove = async (r: Round) => {
    const ok = await askConfirm({ title: "Delete this round's updates?", body: `Egg collection ${niceDate(r.collectionDate)}`, yes: "Delete", danger: true });
    if (ok) save(readRounds().filter((x) => x.id !== r.id));
  };

  const sorted = [...rounds].sort((a, b) => b.collectionDate.localeCompare(a.collectionDate));
  const today = todayKey();

  return (
    <section style={S.card} aria-labelledby="embryo-updates-title">
      <h2 id="embryo-updates-title" style={S.title}>Embryo updates</h2>
      <p style={S.sub}>After egg collection, the lab calls with updates. Note the numbers here as they come in.</p>

      {sorted.map((r) => {
        const open = openId === r.id;
        const latest = [...STEPS].reverse().find((s) => r.counts[s.id]?.trim());
        return (
          <div key={r.id} style={{ marginTop: 14, borderTop: "1px solid rgba(125,129,93,0.16)", paddingTop: 12 }}>
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpenId(open ? null : r.id)}
              style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "4px 0", border: "none", background: "none", font: "inherit", textAlign: "left", cursor: "pointer" }}
            >
              <span style={{ flex: 1 }}>
                <strong style={{ display: "block", fontSize: 16, color: "#33291f" }}>Egg collection {niceDate(r.collectionDate)}</strong>
                <span style={{ display: "block", fontSize: 13, color: "#6f6457" }}>
                  {latest ? `${latest.label}: ${r.counts[latest.id]}` : "No updates yet"}
                </span>
              </span>
              <span aria-hidden="true" style={{ color: "#776a5a", fontSize: 20, transform: open ? "rotate(90deg)" : "none" }}>›</span>
            </button>

            {open && (
              <>
                <Funnel round={r} />
                <ul style={{ listStyle: "none", margin: "8px 0 0", padding: 0, display: "grid", gap: 12 }}>
                  {STEPS.map((s) => {
                    const date = s.day !== null ? addDays(r.collectionDate, s.day) : null;
                    const due = date === today;
                    return (
                      <li key={s.id} style={{ padding: "10px 12px", borderRadius: 16, background: due ? "#eef0e3" : "#f7f3ea" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <label htmlFor={`${r.id}-${s.id}`} style={{ flex: 1 }}>
                            <strong style={{ display: "block", fontSize: 15, color: "#33291f" }}>{s.label}</strong>
                            <span style={{ display: "block", fontSize: 13, color: "#6f6457" }}>
                              {s.hint}
                              {date ? ` · ${niceDate(date)}` : ""}
                              {due ? " · today" : ""}
                            </span>
                          </label>
                          <input
                            id={`${r.id}-${s.id}`}
                            inputMode="numeric"
                            pattern="[0-9]*"
                            value={r.counts[s.id] ?? ""}
                            onChange={(e) => update(r.id, "counts", s.id, e.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
                            placeholder="–"
                            style={S.num}
                          />
                        </div>
                        {(r.counts[s.id] || r.notes[s.id]) && (
                          <input
                            value={r.notes[s.id] ?? ""}
                            onChange={(e) => update(r.id, "notes", s.id, e.target.value)}
                            placeholder="Anything else they said? (grades, etc.)"
                            aria-label={`Notes for ${s.label}`}
                            style={S.note}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
                <p style={{ ...S.sub, marginTop: 12 }}>
                  It's normal for numbers to drop at each stage. Your embryologist can explain what yours mean.
                </p>
                <button type="button" style={{ ...S.link, color: "#a65d68" }} onClick={() => void remove(r)}>
                  Delete this round
                </button>
              </>
            )}
          </div>
        );
      })}

      {starting ? (
        <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
          <DateField label="Egg collection date" value={newDate} onChange={setNewDate} max={today} placeholder="When was egg collection?" />
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <button type="button" style={S.btn} onClick={start} disabled={!newDate}>Start</button>
            <button type="button" style={S.link} onClick={() => setStarting(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <button type="button" style={{ ...S.btn, marginTop: 14, width: "100%" }} onClick={() => { setNewDate(latestCollection()?.date ?? ""); setStarting(true); }}>
          {rounds.length ? "Start updates for another round" : "Start embryo updates"}
        </button>
      )}
    </section>
  );
}
