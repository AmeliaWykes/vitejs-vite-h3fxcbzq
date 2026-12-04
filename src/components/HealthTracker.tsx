import { useState, type CSSProperties } from "react";
import { askConfirm } from "./ConfirmSheet";
import { DateField } from "./Pickers";
import { addDays, niceDate, todayKey } from "../lib/treatmentDates";

/**
 * Height, weight, BMI and daily steps. Kept private to the person tracking it
 * (the key isn't shared with a partner). Phones don't let web apps read step
 * counts from Apple Health or Google Fit, so steps are typed in.
 */

export const HEALTH_KEY = "ivf-health";

interface WeightEntry {
  date: string;
  kg: number;
}
interface StepsEntry {
  date: string;
  steps: number;
}
interface Health {
  heightCm: number | null;
  units: "metric" | "imperial";
  weights: WeightEntry[];
  steps: StepsEntry[];
  stepGoal: number;
}

const EMPTY: Health = { heightCm: null, units: "metric", weights: [], steps: [], stepGoal: 7000 };

function readHealth(): Health {
  try {
    const v = JSON.parse(localStorage.getItem(HEALTH_KEY) || "null");
    if (!v || typeof v !== "object") return EMPTY;
    return {
      heightCm: typeof v.heightCm === "number" && v.heightCm > 0 ? v.heightCm : null,
      units: v.units === "imperial" ? "imperial" : "metric",
      weights: Array.isArray(v.weights) ? v.weights.filter((w: WeightEntry) => w && typeof w.kg === "number" && typeof w.date === "string") : [],
      steps: Array.isArray(v.steps) ? v.steps.filter((s: StepsEntry) => s && typeof s.steps === "number" && typeof s.date === "string") : [],
      stepGoal: typeof v.stepGoal === "number" && v.stepGoal > 0 ? v.stepGoal : 7000,
    };
  } catch {
    return EMPTY;
  }
}

function writeHealth(h: Health) {
  try {
    localStorage.setItem(HEALTH_KEY, JSON.stringify(h));
  } catch {
    /* storage blocked */
  }
}

const KG_PER_LB = 0.45359237;
const toNum = (s: string) => Number(s.trim().replace(",", "."));
const kgToStLb = (kg: number) => {
  const totalLb = kg / KG_PER_LB;
  let st = Math.floor(totalLb / 14);
  let lb = Math.round((totalLb - st * 14) * 10) / 10;
  if (lb >= 14) {
    st += 1;
    lb -= 14;
  }
  return { st, lb };
};
const fmtWeight = (kg: number, units: Health["units"]) => {
  if (units === "metric") return `${kg.toFixed(1)} kg`;
  const { st, lb } = kgToStLb(kg);
  return `${st} st ${lb % 1 === 0 ? lb : lb.toFixed(1)} lb`;
};
const cmToFtIn = (cm: number) => {
  const totalIn = cm / 2.54;
  let ft = Math.floor(totalIn / 12);
  let inch = Math.round(totalIn - ft * 12);
  if (inch === 12) {
    ft += 1;
    inch = 0;
  }
  return { ft, inch };
};
const fmtHeight = (cm: number, units: Health["units"]) => {
  if (units === "metric") return `${Math.round(cm)} cm`;
  const { ft, inch } = cmToFtIn(cm);
  return `${ft} ft ${inch} in`;
};

/* ---------- styles ---------- */
const S = {
  card: { padding: 18, borderRadius: 24, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.16)", boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)" } as CSSProperties,
  h2: { margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.3rem", color: "#33291f" } as CSSProperties,
  p: { margin: "6px 0 0", fontSize: 15, lineHeight: 1.55, color: "#4a3f33" } as CSSProperties,
  small: { margin: "8px 0 0", fontSize: 13, lineHeight: 1.5, color: "#6f6457" } as CSSProperties,
  label: { display: "grid", gap: 6, fontSize: 14, fontWeight: 700, color: "#4a3f33" } as CSSProperties,
  input: { width: "100%", boxSizing: "border-box", minHeight: 46, padding: "10px 12px", borderRadius: 14, border: "1px solid #d8cebf", background: "#fffdf9", font: "inherit", fontSize: 16, color: "#33291f" } as CSSProperties,
  save: { minHeight: 46, padding: "0 22px", border: "none", borderRadius: 999, background: "#33291f", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  ghost: { minHeight: 46, padding: "0 18px", border: "1px solid rgba(125,129,93,0.3)", borderRadius: 999, background: "#fffdf9", color: "#5f6544", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  link: { border: "none", background: "none", padding: "6px 0", font: "inherit", fontSize: 14, fontWeight: 700, color: "#6c7150", cursor: "pointer" } as CSSProperties,
  stat: { flex: 1, minWidth: 0, padding: "12px 14px", borderRadius: 18, background: "#f6f2ea" } as CSSProperties,
  statNum: { display: "block", fontFamily: '"DM Serif Text", Georgia, serif', fontSize: "1.5rem", color: "#33291f", lineHeight: 1.15 } as CSSProperties,
  statLabel: { display: "block", fontSize: 12.5, fontWeight: 700, color: "#6f6457" } as CSSProperties,
  saved: { margin: "8px 0 0", fontSize: 14, fontWeight: 700, color: "#5f6447" } as CSSProperties,
};

function UnitSwitch({ units, onChange }: { units: Health["units"]; onChange: (u: Health["units"]) => void }) {
  return (
    <div role="group" aria-label="Units" style={{ display: "inline-flex", padding: 3, borderRadius: 999, background: "#f1ece2" }}>
      {(["metric", "imperial"] as const).map((u) => (
        <button
          key={u}
          type="button"
          aria-pressed={units === u}
          onClick={() => onChange(u)}
          style={{ minHeight: 34, padding: "0 12px", border: "none", borderRadius: 999, background: units === u ? "#33291f" : "transparent", color: units === u ? "#fbf8f2" : "#5f6544", font: "inherit", fontSize: 13, fontWeight: 700, cursor: "pointer" }}
        >
          {u === "metric" ? "kg / cm" : "st / ft"}
        </button>
      ))}
    </div>
  );
}

function WeightChart({ entries, units }: { entries: WeightEntry[]; units: Health["units"] }) {
  const pts = entries.slice(-10);
  if (pts.length < 2) return null;
  const W = 320;
  const H = 120;
  const pad = { l: 8, r: 8, t: 14, b: 22 };
  const vals = pts.map((p) => p.kg);
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  if (hi - lo < 2) {
    lo -= 1;
    hi += 1;
  }
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / (pts.length - 1);
  const y = (kg: number) => pad.t + ((hi - kg) * (H - pad.t - pad.b)) / (hi - lo);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.kg).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Weight over your last ${pts.length} readings`} style={{ display: "block", marginTop: 12 }}>
      <path d={d} fill="none" stroke="#8f9b5d" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => (
        <circle key={p.date} cx={x(i)} cy={y(p.kg)} r={i === pts.length - 1 ? 5 : 3.5} fill={i === pts.length - 1 ? "#6c7150" : "#fffdf9"} stroke="#6c7150" strokeWidth="2">
          <title>{`${niceDate(p.date, false)}: ${fmtWeight(p.kg, units)}`}</title>
        </circle>
      ))}
      <text x={pad.l} y={H - 4} fontSize="11" fill="#776a5a">{niceDate(pts[0].date, false)}</text>
      <text x={W - pad.r} y={H - 4} fontSize="11" fill="#776a5a" textAnchor="end">{niceDate(pts[pts.length - 1].date, false)}</text>
    </svg>
  );
}

function StepsChart({ entries, goal }: { entries: StepsEntry[]; goal: number }) {
  const today = todayKey();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const byDate = new Map(entries.map((e) => [e.date, e.steps]));
  const max = Math.max(goal, ...days.map((d) => byDate.get(d) ?? 0)) * 1.1;
  return (
    <div role="img" aria-label="Steps over the last 7 days" style={{ position: "relative", display: "flex", alignItems: "flex-end", gap: 6, height: 130, marginTop: 14, padding: "0 2px" }}>
      <div aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, bottom: 22 + (goal / max) * 100, borderTop: "1.5px dashed #c99a74" }} />
      {days.map((d) => {
        const n = byDate.get(d);
        const h = n ? Math.max(4, (n / max) * 100) : 0;
        return (
          <div key={d} style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
            <div style={{ width: "100%", maxWidth: 30, height: 100, display: "flex", alignItems: "flex-end" }}>
              <div
                title={n ? `${niceDate(d, false)}: ${n.toLocaleString("en-GB")} steps` : `${niceDate(d, false)}: not added`}
                style={{ width: "100%", height: `${h}%`, borderRadius: 8, background: n && n >= goal ? "#8f9b5d" : "#c9cfae" }}
              />
            </div>
            <span style={{ fontSize: 11.5, fontWeight: d === today ? 800 : 600, color: "#6f6457" }}>
              {d === today ? "Today" : new Date(`${d}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short" }).slice(0, 2)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function HealthTracker() {
  const [h, setH] = useState<Health>(readHealth);
  const update = (next: Health) => {
    setH(next);
    writeHealth(next);
  };

  /* ---- height ---- */
  const [editingHeight, setEditingHeight] = useState(h.heightCm === null);
  const [cm, setCm] = useState(h.heightCm ? String(Math.round(h.heightCm)) : "");
  const initFtIn = h.heightCm ? cmToFtIn(h.heightCm) : null;
  const [ft, setFt] = useState(initFtIn ? String(initFtIn.ft) : "");
  const [inch, setInch] = useState(initFtIn ? String(initFtIn.inch) : "");
  const heightDraftCm = h.units === "metric" ? toNum(cm) : toNum(ft || "0") * 30.48 + toNum(inch || "0") * 2.54;
  const heightValid = Number.isFinite(heightDraftCm) && heightDraftCm >= 120 && heightDraftCm <= 230;
  const saveHeight = () => {
    if (!heightValid) return;
    update({ ...h, heightCm: Math.round(heightDraftCm * 10) / 10 });
    setEditingHeight(false);
  };

  /* ---- weight ---- */
  const [wDate, setWDate] = useState(todayKey());
  const [kg, setKg] = useState("");
  const [st, setSt] = useState("");
  const [lb, setLb] = useState("");
  const [weightSaved, setWeightSaved] = useState(false);
  const weightDraftKg = h.units === "metric" ? toNum(kg) : (toNum(st || "0") * 14 + toNum(lb || "0")) * KG_PER_LB;
  const weightValid = Number.isFinite(weightDraftKg) && weightDraftKg >= 30 && weightDraftKg <= 250;
  const saveWeight = () => {
    if (!weightValid || !wDate) return;
    const weights = [...h.weights.filter((w) => w.date !== wDate), { date: wDate, kg: Math.round(weightDraftKg * 10) / 10 }].sort((a, b) => a.date.localeCompare(b.date));
    update({ ...h, weights });
    setKg("");
    setSt("");
    setLb("");
    setWeightSaved(true);
  };
  const removeWeight = async (date: string) => {
    const ok = await askConfirm({ title: "Remove this weight?", body: `The reading from ${niceDate(date)} will be removed.`, yes: "Remove", danger: true });
    if (ok) update({ ...h, weights: h.weights.filter((w) => w.date !== date) });
  };

  const latest = h.weights[h.weights.length - 1];
  const bmi = latest && h.heightCm ? latest.kg / (h.heightCm / 100) ** 2 : null;
  const kgAt = (target: number) => (h.heightCm ? target * (h.heightCm / 100) ** 2 : null);
  const kg30 = kgAt(30);
  const kg19 = kgAt(19);
  const inRange = bmi !== null && bmi >= 19 && bmi <= 30;

  /* ---- steps ---- */
  const [sDate, setSDate] = useState(todayKey());
  const [steps, setSteps] = useState("");
  const [stepsSaved, setStepsSaved] = useState(false);
  const [editingGoal, setEditingGoal] = useState(false);
  const [goal, setGoal] = useState(String(h.stepGoal));
  const stepsNum = Number(steps.replace(/[^\d]/g, ""));
  const saveSteps = () => {
    if (!sDate || !steps.trim() || !Number.isFinite(stepsNum)) return;
    const list = [...h.steps.filter((s) => s.date !== sDate), { date: sDate, steps: stepsNum }].sort((a, b) => a.date.localeCompare(b.date));
    update({ ...h, steps: list.slice(-400) });
    setSteps("");
    setStepsSaved(true);
  };
  const last7 = h.steps.filter((s) => s.date > addDays(todayKey(), -7));
  const avg = last7.length ? Math.round(last7.reduce((n, s) => n + s.steps, 0) / last7.length) : null;
  const todaySteps = h.steps.find((s) => s.date === todayKey())?.steps;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {/* ---------- weight & BMI ---------- */}
      <section style={S.card} aria-labelledby="health-weight-title">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
          <h2 id="health-weight-title" style={S.h2}>Weight and BMI</h2>
          <UnitSwitch units={h.units} onChange={(units) => update({ ...h, units })} />
        </div>

        {(bmi !== null || latest) && (
          <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
            {latest && (
              <div style={S.stat}>
                <span style={S.statNum}>{fmtWeight(latest.kg, h.units)}</span>
                <span style={S.statLabel}>Latest, {niceDate(latest.date, false)}</span>
              </div>
            )}
            {bmi !== null && (
              <div style={S.stat}>
                <span style={S.statNum}>{bmi.toFixed(1)}</span>
                <span style={S.statLabel}>BMI</span>
              </div>
            )}
          </div>
        )}

        {bmi !== null && (
          <div style={{ marginTop: 12, padding: "12px 14px", borderRadius: 16, background: inRange ? "#eef0e3" : "#fbf3ea" }}>
            <p style={{ ...S.p, margin: 0 }}>
              {inRange
                ? "Your BMI is in the 19 to 30 range that most NHS areas ask for."
                : bmi > 30
                  ? `Most NHS areas ask for a BMI of 30 or under. At your height, that's ${kg30 ? fmtWeight(kg30, h.units) : ""} or less.`
                  : `Most NHS areas ask for a BMI of at least 19. At your height, that's ${kg19 ? fmtWeight(kg19, h.units) : ""} or more.`}
            </p>
          </div>
        )}
        <p style={S.small}>
          NHS funding rules for IVF and IUI vary by area, and some also look at your partner's BMI. Your GP or clinic can tell you your local criteria. BMI is only a rough guide to health.
        </p>

        {/* height */}
        <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid rgba(125,129,93,0.15)" }}>
          {!editingHeight && h.heightCm ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <p style={{ ...S.p, margin: 0 }}>
                Height: <strong>{fmtHeight(h.heightCm, h.units)}</strong>
              </p>
              <button type="button" style={S.link} onClick={() => setEditingHeight(true)}>
                Change
              </button>
            </div>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {h.units === "metric" ? (
                <label style={S.label}>
                  Your height (cm)
                  <input inputMode="decimal" value={cm} onChange={(e) => setCm(e.target.value)} placeholder="e.g. 165" style={S.input} />
                </label>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <label style={S.label}>
                    Feet
                    <input inputMode="numeric" value={ft} onChange={(e) => setFt(e.target.value)} placeholder="5" style={S.input} />
                  </label>
                  <label style={S.label}>
                    Inches
                    <input inputMode="numeric" value={inch} onChange={(e) => setInch(e.target.value)} placeholder="5" style={S.input} />
                  </label>
                </div>
              )}
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <button type="button" style={{ ...S.save, opacity: heightValid ? 1 : 0.5 }} disabled={!heightValid} onClick={saveHeight}>
                  Save height
                </button>
                {h.heightCm && (
                  <button type="button" style={S.link} onClick={() => setEditingHeight(false)}>
                    Cancel
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* add weight */}
        <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid rgba(125,129,93,0.15)", display: "grid", gap: 10 }}>
          <p style={{ ...S.p, margin: 0, fontWeight: 700 }}>Add a weight</p>
          <DateField label="Date weighed" value={wDate} onChange={(v) => { setWDate(v); setWeightSaved(false); }} max={todayKey()} required quick={["today"]} />
          {h.units === "metric" ? (
            <label style={S.label}>
              Weight (kg)
              <input inputMode="decimal" value={kg} onChange={(e) => { setKg(e.target.value); setWeightSaved(false); }} placeholder="e.g. 68.4" style={S.input} />
            </label>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <label style={S.label}>
                Stone
                <input inputMode="numeric" value={st} onChange={(e) => { setSt(e.target.value); setWeightSaved(false); }} placeholder="10" style={S.input} />
              </label>
              <label style={S.label}>
                Pounds
                <input inputMode="decimal" value={lb} onChange={(e) => { setLb(e.target.value); setWeightSaved(false); }} placeholder="7" style={S.input} />
              </label>
            </div>
          )}
          <div>
            <button type="button" style={{ ...S.save, opacity: weightValid ? 1 : 0.5 }} disabled={!weightValid} onClick={saveWeight}>
              Save weight
            </button>
            {weightSaved && <p role="status" style={S.saved}>Saved ✓</p>}
          </div>
        </div>

        {h.weights.length > 0 && (
          <details style={{ marginTop: 14, borderTop: "1px solid rgba(125,129,93,0.15)" }}>
            <summary style={{ cursor: "pointer", padding: "12px 0 4px", fontSize: 15, fontWeight: 700, color: "#33291f" }}>
              Your weights ({h.weights.length})
            </summary>
            <WeightChart entries={h.weights} units={h.units} />
            <ul style={{ listStyle: "none", margin: "10px 0 0", padding: 0 }}>
              {[...h.weights].reverse().map((w) => (
                <li key={w.date} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0", borderTop: "1px solid rgba(125,129,93,0.1)" }}>
                  <span style={{ flex: 1, fontSize: 15, color: "#4a3f33" }}>{niceDate(w.date)}</span>
                  <strong style={{ fontSize: 15, color: "#33291f" }}>{fmtWeight(w.kg, h.units)}</strong>
                  <button type="button" onClick={() => void removeWeight(w.date)} aria-label={`Remove weight from ${niceDate(w.date)}`} style={{ ...S.link, minWidth: 40, minHeight: 40, color: "#776a5a" }}>
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {/* ---------- steps ---------- */}
      <section style={S.card} aria-labelledby="health-steps-title">
        <h2 id="health-steps-title" style={S.h2}>Steps</h2>
        <p style={S.p}>Gentle, regular movement like walking is good for you before and during treatment, unless your clinic says otherwise.</p>

        <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
          <div style={S.stat}>
            <span style={S.statNum}>{todaySteps !== undefined ? todaySteps.toLocaleString("en-GB") : "–"}</span>
            <span style={S.statLabel}>Today</span>
          </div>
          <div style={S.stat}>
            <span style={S.statNum}>{avg !== null ? avg.toLocaleString("en-GB") : "–"}</span>
            <span style={S.statLabel}>Daily average, 7 days</span>
          </div>
        </div>

        <StepsChart entries={h.steps} goal={h.stepGoal} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 6 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: "#6f6457" }}>
            <span aria-hidden="true" style={{ width: 16, borderTop: "1.5px dashed #c99a74" }} /> Goal: {h.stepGoal.toLocaleString("en-GB")} a day
          </span>
          {!editingGoal && (
            <button type="button" style={S.link} onClick={() => setEditingGoal(true)}>
              Change goal
            </button>
          )}
        </div>
        {editingGoal && (
          <div style={{ display: "flex", gap: 10, alignItems: "flex-end", marginTop: 8 }}>
            <label style={{ ...S.label, flex: 1 }}>
              Daily goal
              <input inputMode="numeric" value={goal} onChange={(e) => setGoal(e.target.value.replace(/[^\d]/g, ""))} style={S.input} />
            </label>
            <button
              type="button"
              style={S.save}
              onClick={() => {
                const g = Number(goal);
                if (g >= 500 && g <= 50000) update({ ...h, stepGoal: g });
                setEditingGoal(false);
              }}
            >
              Save
            </button>
          </div>
        )}

        <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid rgba(125,129,93,0.15)", display: "grid", gap: 10 }}>
          <p style={{ ...S.p, margin: 0, fontWeight: 700 }}>Add your steps</p>
          <DateField label="Day" value={sDate} onChange={(v) => { setSDate(v); setStepsSaved(false); }} max={todayKey()} required quick={["today"]} />
          <label style={S.label}>
            Steps
            <input
              inputMode="numeric"
              value={steps}
              onChange={(e) => {
                setSteps(e.target.value.replace(/[^\d,]/g, ""));
                setStepsSaved(false);
              }}
              placeholder="e.g. 6,500"
              style={S.input}
            />
          </label>
          <div>
            <button type="button" style={{ ...S.save, opacity: steps.trim() ? 1 : 0.5 }} disabled={!steps.trim()} onClick={saveSteps}>
              Save steps
            </button>
            {stepsSaved && <p role="status" style={S.saved}>Saved ✓</p>}
          </div>
          <p style={S.small}>
            Phones don't let apps like this one read your step count directly. You'll find it in the Health app on an iPhone, or Google Fit or Samsung Health on Android, and can copy the number here.
          </p>
        </div>
      </section>

      <p style={{ ...S.small, textAlign: "center" }}>Your weight and steps are only on your account. They aren't shared with your partner.</p>
    </div>
  );
}
