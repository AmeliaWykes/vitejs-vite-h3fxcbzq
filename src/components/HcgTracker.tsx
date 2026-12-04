import { useEffect, useState, type CSSProperties } from "react";
import { CollapsibleCard } from "./CollapsibleCard";
import { DateField } from "./Pickers";
import { niceDate, todayKey } from "../lib/treatmentDates";

/**
 * Beta hCG blood tests after transfer. Readings are saved as ordinary "Beta hCG" results
 * (so they also appear in the results list), and this card works out how fast they're rising.
 */

const RESULTS_KEY = "ivf-results";
export const RESULTS_EVENT = "ivf-results-updated";

interface Reading {
  id: string;
  date: string;
  value: number;
}

type Saved = { id: string; date: string; resultFor: string; value?: string; unit?: string; createdAt?: string; updatedAt?: string };

function readAll(): Saved[] {
  try {
    const v = JSON.parse(localStorage.getItem(RESULTS_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function readHcg(): Reading[] {
  return readAll()
    .filter((r) => r && r.resultFor === "Beta hCG" && r.date)
    .map((r) => ({ id: r.id, date: r.date, value: Number(String(r.value ?? "").replace(/[^\d.]/g, "")) }))
    .filter((r) => Number.isFinite(r.value) && r.value >= 0)
    .sort((a, b) => a.date.localeCompare(b.date));
}

const daysBetween = (a: string, b: string) => Math.round((new Date(`${b}T12:00:00`).getTime() - new Date(`${a}T12:00:00`).getTime()) / 86400000);

/** Hours for the level to double, and the rise scaled to 48 hours. */
export function hcgChange(a: Reading, b: Reading) {
  const days = daysBetween(a.date, b.date);
  if (days <= 0 || a.value <= 0 || b.value <= 0) return null;
  const ratio = b.value / a.value;
  const rise48 = (Math.pow(ratio, 2 / days) - 1) * 100;
  const doublingHours = ratio > 1 ? (days * 24 * Math.LN2) / Math.log(ratio) : null;
  return { days, rise48, doublingHours };
}

const S = {
  p: { margin: "8px 0 0", fontSize: 14, lineHeight: 1.55, color: "#6f6457" } as CSSProperties,
  input: { width: "100%", boxSizing: "border-box", minHeight: 46, padding: "10px 12px", borderRadius: 14, border: "1px solid #d8cebf", background: "#fffdf9", font: "inherit", fontSize: 16, color: "#33291f" } as CSSProperties,
  label: { display: "grid", gap: 6, fontSize: 14, fontWeight: 700, color: "#4a3f33" } as CSSProperties,
  save: { minHeight: 46, padding: "0 22px", border: "none", borderRadius: 999, background: "#33291f", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  ghost: { minHeight: 46, padding: "0 18px", border: "1px solid rgba(125,129,93,0.3)", borderRadius: 999, background: "#fffdf9", color: "#5f6544", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
};

export default function HcgTracker() {
  const [readings, setReadings] = useState<Reading[]>(readHcg);
  const [adding, setAdding] = useState(false);
  const [date, setDate] = useState(todayKey());
  const [value, setValue] = useState("");

  useEffect(() => {
    const refresh = () => setReadings(readHcg());
    window.addEventListener(RESULTS_EVENT, refresh);
    window.addEventListener("hcg-results-saved", refresh);
    window.addEventListener("ivf-sync-changed", refresh);
    return () => {
      window.removeEventListener("hcg-results-saved", refresh);
      window.removeEventListener(RESULTS_EVENT, refresh);
      window.removeEventListener("ivf-sync-changed", refresh);
    };
  }, []);

  const n = Number(value.replace(/,/g, ""));
  const valid = value.trim() !== "" && Number.isFinite(n) && n >= 0 && Boolean(date);

  const save = () => {
    if (!valid) return;
    const now = new Date().toISOString();
    const id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `result-${Date.now()}`;
    const next = [...readAll(), { id, createdAt: now, updatedAt: now, date, resultFor: "Beta hCG", value: String(n), unit: "IU/L" }];
    localStorage.setItem(RESULTS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(RESULTS_EVENT));
    setValue("");
    setAdding(false);
  };

  const last = readings[readings.length - 1];
  const prev = readings[readings.length - 2];
  const change = last && prev ? hcgChange(prev, last) : null;
  const max = Math.max(1, ...readings.map((r) => r.value));

  const summary = last ? `${last.value.toLocaleString("en-GB")} IU/L on ${niceDate(last.date, false)}` : "Add your first result after your test";

  return (
    <CollapsibleCard id="hcg-title" title="hCG blood tests" icon="🩸" storageKey="ui-results-hcg-open" defaultOpen summary={summary}>
      <p style={S.p}>After a positive test, clinics often check hCG (the pregnancy hormone) in your blood a couple of times, a few days apart, to see that it's rising.</p>

      {readings.length > 0 && (
        <ol style={{ listStyle: "none", margin: "14px 0 0", padding: 0, display: "grid", gap: 8 }}>
          {readings.map((r, i) => {
            const c = i > 0 ? hcgChange(readings[i - 1], r) : null;
            return (
              <li key={r.id} style={{ display: "grid", gap: 4 }}>
                <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
                  <span style={{ fontSize: 14, color: "#6f6457" }}>{niceDate(r.date, false)}</span>
                  <strong style={{ fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.2rem", color: "#33291f" }}>
                    {r.value.toLocaleString("en-GB")} <span style={{ fontFamily: '"DM Sans", sans-serif', fontSize: 12, color: "#776a5a" }}>IU/L</span>
                  </strong>
                </div>
                <div aria-hidden="true" style={{ height: 8, borderRadius: 999, background: "#f1ece2", overflow: "hidden" }}>
                  <div style={{ width: `${Math.max(3, (r.value / max) * 100)}%`, height: "100%", borderRadius: 999, background: "linear-gradient(90deg, #d9a3ae, #b5636f)" }} />
                </div>
                {c && (
                  <span style={{ fontSize: 12.5, color: "#776a5a" }}>
                    {c.rise48 >= 0 ? `Up ${Math.round(c.rise48)}%` : `Down ${Math.round(-c.rise48)}%`} over 48 hours
                    {c.doublingHours ? ` · doubling about every ${Math.round(c.doublingHours)} hours` : ""}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {change && (
        <div style={{ marginTop: 14, padding: "12px 14px", borderRadius: 16, background: "#f6f2ea" }}>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "#4a3f33" }}>
            {change.rise48 >= 35
              ? "Your level is going up. In early pregnancy clinics usually like to see a rise of at least about a third to a half every two days, and often it doubles."
              : change.rise48 >= 0
                ? "Your level has gone up, a bit more slowly than clinics usually expect. This doesn't tell you what will happen. Your clinic may want another test to see the pattern."
                : "Your level has gone down. This can be very hard to see. Please speak to your clinic, who will explain what it means for you and what happens next."}
          </p>
          <p style={{ ...S.p, fontSize: 12.5 }}>Every pregnancy is different and only your clinic can interpret your results.</p>
        </div>
      )}

      {adding ? (
        <div style={{ display: "grid", gap: 12, marginTop: 14 }}>
          <DateField label="Date of blood test" value={date} onChange={setDate} max={todayKey()} required quick={["today"]} />
          <label style={S.label}>
            hCG level (IU/L)
            <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder="e.g. 120" style={S.input} />
          </label>
          <p style={{ ...S.p, margin: 0, fontSize: 12.5 }}>IU/L and mIU/mL are the same, so you can use either number.</p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" style={{ ...S.save, opacity: valid ? 1 : 0.5 }} disabled={!valid} onClick={save}>
              Save result
            </button>
            <button type="button" style={S.ghost} onClick={() => setAdding(false)}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button type="button" style={{ ...S.ghost, width: "100%", marginTop: 14 }} onClick={() => { setDate(todayKey()); setAdding(true); }}>
          + Add an hCG result
        </button>
      )}
    </CollapsibleCard>
  );
}
