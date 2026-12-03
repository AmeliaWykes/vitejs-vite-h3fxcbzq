import { useEffect, useState, type CSSProperties } from "react";
import { askConfirm } from "./ConfirmSheet";
import { DateField } from "./Pickers";
import { niceDate, todayKey } from "../lib/treatmentDates";

/**
 * hCG blood test readings and how fast they're rising (doubling time and
 * 48-hour rise), worked out from each pair of tests. Information only:
 * the clinic interprets the results.
 */

export const HCG_KEY = "ivf-hcg-readings";
const CHANGED = "ivf-hcg-readings-updated";

interface Reading {
  id: string;
  date: string; // YYYY-MM-DD
  value: number; // mIU/mL (same as IU/L)
}

function readReadings(): Reading[] {
  try {
    const v = JSON.parse(localStorage.getItem(HCG_KEY) || "[]");
    return Array.isArray(v) ? v.filter((r) => r && typeof r.id === "string" && typeof r.date === "string" && Number(r.value) > 0) : [];
  } catch {
    return [];
  }
}

function writeReadings(list: Reading[]) {
  try {
    localStorage.setItem(HCG_KEY, JSON.stringify(list));
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(CHANGED));
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const num = (s: unknown) => {
  const n = parseFloat(String(s ?? "").replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

/** hCG numbers already typed elsewhere in the app (Beta hCG results, appointment hCG results). */
function readingsFromElsewhere(): Reading[] {
  const found: Reading[] = [];
  try {
    const results = JSON.parse(localStorage.getItem("ivf-results") || "[]");
    if (Array.isArray(results))
      for (const r of results)
        if (r && /hcg/i.test(`${r.resultFor} ${r.customResultFor ?? ""}`) && num(r.value) && typeof r.date === "string")
          found.push({ id: `result-${r.id}`, date: r.date, value: num(r.value) });
  } catch {
    /* ignore */
  }
  try {
    const raw = JSON.parse(localStorage.getItem("ivf-appointments") || "[]");
    const appts = Array.isArray(raw) ? raw : raw?.appointments ?? [];
    for (const a of appts)
      if (a && typeof a.date === "string" && num(a.hcgResult)) found.push({ id: `appt-${a.id}`, date: a.date, value: num(a.hcgResult) });
  } catch {
    /* ignore */
  }
  return found;
}

/** Hours between two readings. Blood tests are usually in the morning, so whole days are used. */
const hoursBetween = (a: string, b: string) => (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 3600000;

export function compare(first: Reading, second: Reading) {
  const hours = hoursBetween(first.date, second.date);
  if (hours <= 0 || first.value <= 0 || second.value <= 0) return null;
  const ratio = second.value / first.value;
  const rise48 = (Math.pow(ratio, 48 / hours) - 1) * 100;
  const doubling = ratio > 1 ? (hours * Math.LN2) / Math.log(ratio) : null;
  return { hours, ratio, rise48, doubling };
}

const S = {
  card: { borderRadius: 24, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.16)", padding: 18, marginBottom: 16, boxShadow: "0 10px 24px -22px rgba(51,41,31,0.5)" } as CSSProperties,
  title: { margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.35rem", color: "#33291f" } as CSSProperties,
  sub: { margin: "4px 0 0", fontSize: 14, lineHeight: 1.5, color: "#6f6457" } as CSSProperties,
  btn: { minHeight: 46, padding: "0 18px", border: "none", borderRadius: 999, background: "#6c7150", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  link: { border: "none", background: "none", padding: "8px 0", font: "inherit", fontSize: 14, fontWeight: 700, color: "#5f6447", cursor: "pointer" } as CSSProperties,
  input: { width: "100%", boxSizing: "border-box", minHeight: 46, padding: "10px 12px", borderRadius: 14, border: "1px solid rgba(125,129,93,0.3)", background: "#fffdf9", font: "inherit", fontSize: 17, color: "#33291f" } as CSSProperties,
};

const fmt = (n: number) => n.toLocaleString("en-GB", { maximumFractionDigits: n < 10 ? 1 : 0 });

export default function HcgCalculator() {
  const [readings, setReadings] = useState<Reading[]>(readReadings);
  const [adding, setAdding] = useState(false);
  const [date, setDate] = useState(todayKey());
  const [value, setValue] = useState("");

  useEffect(() => {
    const refresh = () => setReadings(readReadings());
    window.addEventListener(CHANGED, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(CHANGED, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  // Bring in numbers already saved elsewhere, once each.
  const extra = readingsFromElsewhere().filter((e) => !readings.some((r) => r.id === e.id || (r.date === e.date && r.value === e.value)));

  const save = (next: Reading[]) => {
    setReadings(next);
    writeReadings(next);
  };

  const add = () => {
    const v = num(value);
    if (!date || !v) return;
    save([...readReadings(), { id: newId(), date, value: v }]);
    setValue("");
    setAdding(false);
  };

  const remove = async (r: Reading) => {
    const ok = await askConfirm({ title: "Remove this reading?", body: `${fmt(r.value)} on ${niceDate(r.date)}`, yes: "Remove", danger: true });
    if (ok) save(readReadings().filter((x) => x.id !== r.id));
  };

  const sorted = [...readings].sort((a, b) => a.date.localeCompare(b.date));
  const max = Math.max(...sorted.map((r) => r.value), 1);

  return (
    <section style={S.card} aria-labelledby="hcg-title">
      <h2 id="hcg-title" style={S.title}>hCG rise</h2>
      <p style={S.sub}>Add your hCG blood test results to see how much they've risen between tests.</p>

      {extra.length > 0 && (
        <div style={{ marginTop: 12, padding: "10px 12px", borderRadius: 16, background: "#eef0e3", fontSize: 14, color: "#33291f" }}>
          Found {extra.length === 1 ? "an hCG result" : `${extra.length} hCG results`} you saved elsewhere in the app.{" "}
          <button type="button" style={{ ...S.link, padding: 0 }} onClick={() => save([...readReadings(), ...extra])}>
            Add {extra.length === 1 ? "it" : "them"} here
          </button>
        </div>
      )}

      {sorted.length > 0 && (
        <ol style={{ listStyle: "none", margin: "14px 0 0", padding: 0, display: "grid", gap: 8 }}>
          {sorted.map((r, i) => {
            const c = i > 0 ? compare(sorted[i - 1], r) : null;
            return (
              <li key={r.id}>
                {c && (
                  <p style={{ margin: "0 0 8px 14px", paddingLeft: 12, borderLeft: "2px solid rgba(125,129,93,0.35)", fontSize: 14, lineHeight: 1.5, color: "#4d443a" }}>
                    {c.rise48 >= 0 ? "Up" : "Down"} {fmt(Math.abs((c.ratio - 1) * 100))}% in {c.hours / 24} {c.hours === 24 ? "day" : "days"}
                    <br />
                    <span style={{ color: "#6f6457" }}>
                      {c.hours !== 48 && <>That's about {c.rise48 >= 0 ? "" : "−"}{fmt(Math.abs(c.rise48))}% per 48 hours. </>}
                      {c.doubling ? <>Doubling time about {fmt(c.doubling)} hours.</> : null}
                    </span>
                  </p>
                )}
                <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", borderRadius: 16, background: "#f7f3ea" }}>
                  <span style={{ flex: 1 }}>
                    <strong style={{ display: "block", fontSize: 15, color: "#33291f" }}>{niceDate(r.date)}</strong>
                    <span aria-hidden="true" style={{ display: "block", marginTop: 6, height: 8, borderRadius: 999, background: "rgba(125,129,93,0.14)" }}>
                      <span style={{ display: "block", width: `${Math.max(4, (r.value / max) * 100)}%`, height: "100%", borderRadius: 999, background: "#8d9470" }} />
                    </span>
                  </span>
                  <strong style={{ fontSize: 18, color: "#33291f" }}>{fmt(r.value)}</strong>
                  <button type="button" aria-label={`Remove reading from ${niceDate(r.date)}`} onClick={() => void remove(r)} style={{ border: "none", background: "none", color: "#776a5a", fontSize: 20, cursor: "pointer", padding: 4 }}>
                    ×
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {adding ? (
        <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
          <DateField label="Date of blood test" value={date} onChange={setDate} max={todayKey()} required />
          <label style={{ display: "grid", gap: 6, fontSize: 14, fontWeight: 700, color: "#4d443a" }}>
            hCG level (mIU/mL or IU/L, they're the same)
            <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder="e.g. 120" style={S.input} />
          </label>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <button type="button" style={S.btn} onClick={add} disabled={!num(value) || !date}>Save reading</button>
            <button type="button" style={S.link} onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <button type="button" style={{ ...S.btn, marginTop: 14, width: "100%" }} onClick={() => { setDate(todayKey()); setAdding(true); }}>
          Add an hCG result
        </button>
      )}

      {sorted.length > 0 && (
        <p style={{ ...S.sub, marginTop: 12, fontSize: 13 }}>
          In early pregnancy, hCG often rises by at least about a third (35%) every 48 hours, but every pregnancy is different and one number on its own doesn't say much.
          Your clinic will look at your results and tell you what they mean, so please check with them before drawing conclusions.
        </p>
      )}
    </section>
  );
}
