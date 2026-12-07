import { Icon } from "./Icon";
import { useState, type CSSProperties } from "react";
import { askConfirm } from "./ConfirmSheet";
import { DateField } from "./Pickers";
import { CollapsibleCard, MoreButton } from "./CollapsibleCard";
import { addDays, niceDate, todayKey } from "../lib/treatmentDates";

/**
 * Smaller daily trackers for the Health tab: water and caffeine, sleep, blood pressure,
 * and a card for your partner's health (weight, BMI and semen analysis).
 * All private to the person using the app.
 */

export const DRINKS_KEY = "ivf-drinks";
export const SLEEP_KEY = "ivf-sleep";
export const BP_KEY = "ivf-blood-pressure";
export const PARTNER_HEALTH_KEY = "ivf-partner-health";
/** Your own semen analysis results (two men, where either of you might give the sample). */
export const OWN_SEMEN_KEY = "ivf-own-semen";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const v = JSON.parse(raw);
    return v && typeof v === "object" ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked */
  }
}
const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
const lastDays = (n: number) => Array.from({ length: n }, (_, i) => addDays(todayKey(), i - (n - 1)));
const dayLetter = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString("en-GB", { weekday: "narrow" });
const toNum = (s: string) => Number(s.trim().replace(",", "."));

const S = {
  p: { margin: "8px 0 0", fontSize: 14, lineHeight: 1.55, color: "#6f6457" } as CSSProperties,
  label: { display: "grid", gap: 6, fontSize: 14, fontWeight: 700, color: "#4a3f33" } as CSSProperties,
  input: { width: "100%", boxSizing: "border-box", minHeight: 46, padding: "10px 12px", borderRadius: 14, border: "1px solid #d8cebf", background: "#fffdf9", font: "inherit", fontSize: 16, color: "#33291f" } as CSSProperties,
  save: { minHeight: 46, padding: "0 22px", border: "none", borderRadius: 999, background: "#33291f", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  link: { border: "none", background: "none", padding: "6px 0", font: "inherit", fontSize: 14, fontWeight: 700, color: "#6c7150", cursor: "pointer" } as CSSProperties,
  stat: { flex: 1, minWidth: 0, padding: "12px 14px", borderRadius: 18, background: "#f6f2ea" } as CSSProperties,
  statNum: { display: "block", fontFamily: '"DM Serif Text", Georgia, serif', fontSize: "1.5rem", color: "#33291f", lineHeight: 1.15 } as CSSProperties,
  statLabel: { display: "block", fontSize: 12.5, fontWeight: 700, color: "#6f6457" } as CSSProperties,
  round: { width: 48, height: 48, borderRadius: 999, border: "1px solid rgba(125,129,93,0.3)", background: "#fffdf9", font: "inherit", fontSize: 22, fontWeight: 700, color: "#5f6544", cursor: "pointer", flex: "none" } as CSSProperties,
  divider: { marginTop: 16, paddingTop: 14, borderTop: "1px solid rgba(125,129,93,0.15)" } as CSSProperties,
  row: { display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderTop: "1px solid rgba(125,129,93,0.1)" } as CSSProperties,
};

/** Seven little bars for the last week. */
function WeekBars({ values, max, goal, colour }: { values: { date: string; v: number }[]; max: number; goal?: number; colour: string }) {
  const top = Math.max(max, goal ?? 0, 1);
  return (
    <div aria-hidden="true" style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 78, marginTop: 14, position: "relative" }}>
      {goal ? <div style={{ position: "absolute", left: 0, right: 0, bottom: 18 + (goal / top) * 56, borderTop: "1.5px dashed #c99a74" }} /> : null}
      {values.map(({ date, v }) => (
        <div key={date} style={{ flex: 1, display: "grid", justifyItems: "center", gap: 4 }}>
          <div style={{ width: "100%", maxWidth: 26, height: Math.max(3, (v / top) * 56), borderRadius: 8, background: v ? colour : "#ece6da" }} />
          <span style={{ fontSize: 11, fontWeight: 700, color: date === todayKey() ? "#33291f" : "#8a7e70" }}>{dayLetter(date)}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------------- water and caffeine ---------------- */

type Drinks = Record<string, { water?: number; caffeine?: number }>;
const WATER_GOAL = 8;

export function DrinksCard() {
  const [d, setD] = useState<Drinks>(() => read<Drinks>(DRINKS_KEY, {}));
  const today = todayKey();
  const t = d[today] ?? {};
  const water = t.water ?? 0;
  const caffeine = t.caffeine ?? 0;
  const change = (field: "water" | "caffeine", by: number) => {
    const next = { ...d, [today]: { ...t, [field]: Math.max(0, (t[field] ?? 0) + by) } };
    // keep about 3 months
    const cutoff = addDays(today, -90);
    Object.keys(next).forEach((k) => k < cutoff && delete next[k]);
    setD(next);
    write(DRINKS_KEY, next);
  };
  const week = lastDays(7);

  const counter = (field: "water" | "caffeine", label: string, value: number, unit: string, icon: string) => (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 18, background: "#f6f2ea" }}>
      <span aria-hidden="true" style={{ color: "#7d815d", display: "inline-flex" }}><Icon name={icon} size={24} /></span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <strong style={{ display: "block", fontSize: 15, color: "#33291f" }}>{label}</strong>
        <span style={{ fontSize: 13.5, color: "#6f6457" }}>
          {value} {unit}
          {value === 1 ? "" : "s"} today
        </span>
      </span>
      <button type="button" style={S.round} onClick={() => change(field, -1)} disabled={!value} aria-label={`One less ${unit}`}>
        −
      </button>
      <button type="button" style={{ ...S.round, background: "#33291f", color: "#fbf8f2", border: "none" }} onClick={() => change(field, 1)} aria-label={`One more ${unit}`}>
        +
      </button>
    </div>
  );

  return (
    <CollapsibleCard
      id="drinks-title"
      title="Water and caffeine"
      icon="💧"
      storageKey="ui-health-drinks-open"
      defaultOpen
      summary={`${water} of ${WATER_GOAL} glasses of water · ${caffeine} caffeine drink${caffeine === 1 ? "" : "s"} today`}
    >
      <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
        {counter("water", "Water", water, "glass", "💧")}
        {counter("caffeine", "Tea, coffee or cola", caffeine, "cup", "☕")}
      </div>
      <WeekBars values={week.map((k) => ({ date: k, v: d[k]?.water ?? 0 }))} max={WATER_GOAL} goal={WATER_GOAL} colour="#8fb3c4" />
      <p style={S.p}>
        The NHS suggests 6 to 8 glasses of fluid a day. If you become pregnant, keep caffeine under 200mg a day: about 2 mugs of instant coffee or 2 to 3 mugs of tea. Many clinics suggest cutting down before then too.
      </p>
    </CollapsibleCard>
  );
}

/* ---------------- sleep ---------------- */

type Sleep = Record<string, { hours: number; quality: 1 | 2 | 3 }>;
const QUALITY = [
  { v: 1, icon: "😣", label: "Poor" },
  { v: 2, icon: "😐", label: "Okay" },
  { v: 3, icon: "😊", label: "Good" },
] as const;

export function SleepCard() {
  const [sl, setSl] = useState<Sleep>(() => read<Sleep>(SLEEP_KEY, {}));
  const [more, setMore] = useState(false);
  const [date, setDate] = useState(todayKey());
  const [hours, setHours] = useState("");
  const [quality, setQuality] = useState<1 | 2 | 3>(2);
  const [saved, setSaved] = useState(false);
  const week = lastDays(7);
  const logged = week.filter((k) => sl[k]);
  const avg = logged.length ? logged.reduce((n, k) => n + sl[k].hours, 0) / logged.length : null;
  const last = sl[todayKey()] ?? sl[addDays(todayKey(), -1)];
  const h = toNum(hours);
  const valid = Number.isFinite(h) && h > 0 && h <= 16;

  const save = () => {
    if (!valid || !date) return;
    const next = { ...sl, [date]: { hours: Math.round(h * 2) / 2, quality } };
    const cutoff = addDays(todayKey(), -120);
    Object.keys(next).forEach((k) => k < cutoff && delete next[k]);
    setSl(next);
    write(SLEEP_KEY, next);
    setHours("");
    setSaved(true);
  };

  return (
    <CollapsibleCard
      id="sleep-title"
      title="Sleep"
      icon="🌙"
      storageKey="ui-health-sleep-open"
      summary={avg !== null ? `${avg.toFixed(1)} hours a night this week${last ? ` · last night ${QUALITY[last.quality - 1].label.toLowerCase()}` : ""}` : "Not logged yet"}
    >
      <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
        <div style={S.stat}>
          <span style={S.statNum}>{last ? `${last.hours}h` : "–"}</span>
          <span style={S.statLabel}>Last night {last ? QUALITY[last.quality - 1].icon : ""}</span>
        </div>
        <div style={S.stat}>
          <span style={S.statNum}>{avg !== null ? `${avg.toFixed(1)}h` : "–"}</span>
          <span style={S.statLabel}>Average, 7 days</span>
        </div>
      </div>
      <WeekBars values={week.map((k) => ({ date: k, v: sl[k]?.hours ?? 0 }))} max={9} goal={7} colour="#9d97c4" />

      <MoreButton open={more} onClick={() => setMore(!more)} label="Log sleep" />
      {more && (
        <div style={{ display: "grid", gap: 12, marginTop: 14 }}>
          <DateField label="Night of" value={date} onChange={(v) => { setDate(v); setSaved(false); }} max={todayKey()} required quick={["today"]} />
          <label style={S.label}>
            Hours slept
            <input inputMode="decimal" value={hours} onChange={(e) => { setHours(e.target.value); setSaved(false); }} placeholder="e.g. 7.5" style={S.input} />
          </label>
          <div style={S.label}>
            How did you sleep?
            <div style={{ display: "flex", gap: 8 }} role="group" aria-label="How did you sleep">
              {QUALITY.map((q) => (
                <button
                  key={q.v}
                  type="button"
                  aria-pressed={quality === q.v}
                  onClick={() => setQuality(q.v)}
                  style={{ flex: 1, minHeight: 50, borderRadius: 16, border: "1px solid rgba(125,129,93,0.3)", background: quality === q.v ? "#33291f" : "#fffdf9", color: quality === q.v ? "#fbf8f2" : "#4a3f33", font: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer" }}
                >
                  <Icon name={q.icon} size={17} style={{ marginRight: 5 }} color={quality === q.v ? "inherit" : undefined} />
                  {q.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <button type="button" style={{ ...S.save, opacity: valid ? 1 : 0.5 }} disabled={!valid} onClick={save}>
              Save sleep
            </button>
            {saved && <p role="status" style={{ ...S.p, fontWeight: 700, color: "#5f6447" }}>Saved ✓</p>}
          </div>
        </div>
      )}
      <p style={S.p}>Treatment, hormones and worry can all affect sleep. If it's a struggle for more than a few weeks, it's worth mentioning to your GP or clinic.</p>
    </CollapsibleCard>
  );
}

/* ---------------- blood pressure ---------------- */

export interface BpReading {
  id: string;
  date: string;
  sys: number;
  dia: number;
  pulse?: number;
}

export function readBp(): BpReading[] {
  const v = read<BpReading[]>(BP_KEY, []);
  return Array.isArray(v) ? v.filter((r) => r && typeof r.sys === "number" && typeof r.dia === "number").sort((a, b) => a.date.localeCompare(b.date)) : [];
}

export function bpCategory(sys: number, dia: number): { label: string; tone: "low" | "ok" | "raised" | "high" } {
  if (sys >= 140 || dia >= 90) return { label: "High", tone: "high" };
  if (sys < 90 || dia < 60) return { label: "Low", tone: "low" };
  if (sys >= 120 || dia >= 80) return { label: "Slightly raised", tone: "raised" };
  return { label: "Healthy", tone: "ok" };
}
const TONE_BG = { ok: "#eef0e3", low: "#f6f2ea", raised: "#fbf0dc", high: "#fbe8e4" };

export function BloodPressureCard() {
  const [list, setList] = useState<BpReading[]>(readBp);
  const [more, setMore] = useState(false);
  const [date, setDate] = useState(todayKey());
  const [sys, setSys] = useState("");
  const [dia, setDia] = useState("");
  const [pulse, setPulse] = useState("");
  const latest = list[list.length - 1];
  const cat = latest ? bpCategory(latest.sys, latest.dia) : null;
  const sN = Number(sys);
  const dN = Number(dia);
  const valid = sN >= 60 && sN <= 250 && dN >= 30 && dN <= 160 && sN > dN;

  const save = () => {
    if (!valid) return;
    const pN = Number(pulse);
    const next = [...list, { id: newId(), date, sys: sN, dia: dN, ...(pN >= 30 && pN <= 220 ? { pulse: pN } : {}) }].sort((a, b) => a.date.localeCompare(b.date));
    setList(next);
    write(BP_KEY, next);
    setSys("");
    setDia("");
    setPulse("");
  };
  const remove = async (r: BpReading) => {
    const ok = await askConfirm({ title: "Remove this reading?", body: `${r.sys}/${r.dia} from ${niceDate(r.date)} will be removed.`, yes: "Remove", danger: true });
    if (!ok) return;
    const next = list.filter((x) => x.id !== r.id);
    setList(next);
    write(BP_KEY, next);
  };

  return (
    <CollapsibleCard
      id="bp-title"
      title="Blood pressure"
      icon="🩸"
      storageKey="ui-health-bp-open"
      summary={latest && cat ? `${latest.sys}/${latest.dia} · ${cat.label} · ${niceDate(latest.date, false)}` : "No readings yet"}
    >
      {latest && cat ? (
        <div style={{ marginTop: 14, padding: "14px 16px", borderRadius: 18, background: TONE_BG[cat.tone] }}>
          <span style={S.statNum}>
            {latest.sys}/{latest.dia}
            {latest.pulse ? <span style={{ fontSize: "0.95rem", color: "#6f6457" }}> · pulse {latest.pulse}</span> : null}
          </span>
          <span style={S.statLabel}>
            {cat.label} · {niceDate(latest.date, false)}
          </span>
          {cat.tone === "high" && (
            <p style={{ ...S.p, color: "#8a3b2e" }}>
              This is higher than it should be. Take it again after resting for 5 minutes. If it stays high, speak to your GP or clinic. If you have a bad headache, blurred vision or chest pain, call 111 or 999.
            </p>
          )}
        </div>
      ) : (
        <p style={S.p}>Some clinics ask for your blood pressure before treatment or transfer. Pharmacies can check it for free if you're 40 or over.</p>
      )}

      <MoreButton open={more} onClick={() => setMore(!more)} label="Add a reading" />
      {more && (
        <div style={{ display: "grid", gap: 12, marginTop: 14 }}>
          <DateField label="Date" value={date} onChange={setDate} max={todayKey()} required quick={["today"]} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            <label style={S.label}>
              Top
              <input inputMode="numeric" value={sys} onChange={(e) => setSys(e.target.value.replace(/\D/g, ""))} placeholder="120" style={S.input} />
            </label>
            <label style={S.label}>
              Bottom
              <input inputMode="numeric" value={dia} onChange={(e) => setDia(e.target.value.replace(/\D/g, ""))} placeholder="80" style={S.input} />
            </label>
            <label style={S.label}>
              Pulse
              <input inputMode="numeric" value={pulse} onChange={(e) => setPulse(e.target.value.replace(/\D/g, ""))} placeholder="70" style={S.input} />
            </label>
          </div>
          <div>
            <button type="button" style={{ ...S.save, opacity: valid ? 1 : 0.5 }} disabled={!valid} onClick={save}>
              Save reading
            </button>
          </div>
          {list.length > 0 && (
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {[...list].reverse().slice(0, 10).map((r) => (
                <li key={r.id} style={S.row}>
                  <span style={{ flex: 1, fontSize: 14.5, color: "#4a3f33" }}>{niceDate(r.date)}</span>
                  <strong style={{ fontSize: 15, color: "#33291f" }}>
                    {r.sys}/{r.dia}
                  </strong>
                  <span style={{ fontSize: 12.5, color: "#6f6457", minWidth: 64 }}>{bpCategory(r.sys, r.dia).label}</span>
                  <button type="button" style={{ ...S.link, color: "#776a5a", minWidth: 36 }} onClick={() => void remove(r)} aria-label={`Remove reading from ${niceDate(r.date)}`}>
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <p style={S.p}>A healthy reading is usually between 90/60 and 120/80. Readings show on your treatment summary.</p>
    </CollapsibleCard>
  );
}

/* ---------------- partner's health ---------------- */

interface SemenResult {
  id: string;
  date: string;
  volume?: number;
  concentration?: number;
  total?: number;
  motility?: number;
  progressive?: number;
  morphology?: number;
  notes?: string;
}
interface PartnerHealth {
  name: string;
  heightCm: number | null;
  weightKg: number | null;
  weighedOn?: string;
  semen: SemenResult[];
}
const EMPTY_PARTNER: PartnerHealth = { name: "", heightCm: null, weightKg: null, semen: [] };

/** WHO 2021 lower reference limits. Below these isn't a diagnosis, but worth discussing with the clinic. */
const SEMEN_FIELDS: { key: keyof SemenResult; label: string; unit: string; limit: number }[] = [
  { key: "volume", label: "Volume", unit: "ml", limit: 1.4 },
  { key: "concentration", label: "Concentration", unit: "million/ml", limit: 16 },
  { key: "total", label: "Total count", unit: "million", limit: 39 },
  { key: "motility", label: "Total motility", unit: "%", limit: 42 },
  { key: "progressive", label: "Progressive motility", unit: "%", limit: 30 },
  { key: "morphology", label: "Normal forms (morphology)", unit: "%", limit: 4 },
];

/** `self`: your own sperm tests only (weight and BMI are already on this tab). */
export function PartnerHealthCard({ partnerName, self = false }: { partnerName?: string; self?: boolean }) {
  const key = self ? OWN_SEMEN_KEY : PARTNER_HEALTH_KEY;
  const [ph, setPh] = useState<PartnerHealth>(() => ({ ...EMPTY_PARTNER, ...read<Partial<PartnerHealth>>(key, {}) }));
  const [editBody, setEditBody] = useState(false);
  const [addingSemen, setAddingSemen] = useState(false);
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [sDate, setSDate] = useState(todayKey());
  const [vals, setVals] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");

  const name = ph.name || partnerName || "Your partner";
  const save = (next: PartnerHealth) => {
    setPh(next);
    write(key, next);
  };
  const bmi = ph.heightCm && ph.weightKg ? ph.weightKg / (ph.heightCm / 100) ** 2 : null;
  const semen = [...(Array.isArray(ph.semen) ? ph.semen : [])].sort((a, b) => b.date.localeCompare(a.date));
  const latestSemen = semen[0];

  const saveBody = () => {
    const hN = toNum(height);
    const wN = toNum(weight);
    save({
      ...ph,
      heightCm: hN >= 120 && hN <= 230 ? hN : ph.heightCm,
      weightKg: wN >= 30 && wN <= 250 ? Math.round(wN * 10) / 10 : ph.weightKg,
      weighedOn: wN >= 30 && wN <= 250 ? todayKey() : ph.weighedOn,
    });
    setEditBody(false);
  };
  const saveSemen = () => {
    const entry: SemenResult = { id: newId(), date: sDate };
    SEMEN_FIELDS.forEach((f) => {
      const n = toNum(vals[f.key] ?? "");
      if ((vals[f.key] ?? "").trim() && Number.isFinite(n)) (entry as unknown as Record<string, number>)[f.key] = n;
    });
    if (notes.trim()) entry.notes = notes.trim();
    save({ ...ph, semen: [...semen, entry] });
    setVals({});
    setNotes("");
    setAddingSemen(false);
  };
  const removeSemen = async (r: SemenResult) => {
    const ok = await askConfirm({ title: "Remove this result?", body: `The semen analysis from ${niceDate(r.date)} will be removed.`, yes: "Remove", danger: true });
    if (ok) save({ ...ph, semen: semen.filter((x) => x.id !== r.id) });
  };

  const summaryBits = [bmi ? `BMI ${bmi.toFixed(1)}` : "", latestSemen ? `semen analysis ${niceDate(latestSemen.date, false)}` : ""].filter(Boolean);

  return (
    <CollapsibleCard
      id={self ? "own-semen-title" : "partner-health-title"}
      title={self ? "Your sperm tests" : `${name}'s health`}
      icon="🤝"
      storageKey={self ? "ui-health-own-semen-open" : "ui-health-partner-open"}
      summary={self ? (latestSemen ? `Latest ${niceDate(latestSemen.date, false)}` : "Semen analysis results") : summaryBits.length ? summaryBits.join(" · ") : "Weight, BMI and semen analysis"}
    >
      <p style={S.p}>
        {self
          ? "Your clinic will want your latest semen analysis. Keep your results here so they're to hand."
          : "If a partner's sperm is being used, some NHS areas look at both of your BMIs and the clinic will want the latest semen analysis. Keep them here so they're to hand."}
      </p>

      {/* body */}
      {!self && <div style={S.divider}>
        {!editBody ? (
          <div style={{ display: "flex", gap: 10 }}>
            <div style={S.stat}>
              <span style={S.statNum}>{ph.weightKg ? `${ph.weightKg} kg` : "–"}</span>
              <span style={S.statLabel}>Weight{ph.weighedOn ? `, ${niceDate(ph.weighedOn, false)}` : ""}</span>
            </div>
            <div style={S.stat}>
              <span style={S.statNum}>{bmi ? bmi.toFixed(1) : "–"}</span>
              <span style={S.statLabel}>BMI</span>
            </div>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            <label style={S.label}>
              Partner's name (optional)
              <input value={ph.name} onChange={(e) => setPh({ ...ph, name: e.target.value })} placeholder={partnerName || "e.g. Sam"} style={S.input} />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <label style={S.label}>
                Height (cm)
                <input inputMode="decimal" value={height} onChange={(e) => setHeight(e.target.value)} placeholder={ph.heightCm ? String(ph.heightCm) : "e.g. 180"} style={S.input} />
              </label>
              <label style={S.label}>
                Weight (kg)
                <input inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder={ph.weightKg ? String(ph.weightKg) : "e.g. 82"} style={S.input} />
              </label>
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <button type="button" style={S.save} onClick={saveBody}>Save</button>
              <button type="button" style={S.link} onClick={() => setEditBody(false)}>Cancel</button>
            </div>
          </div>
        )}
        {!editBody && (
          <button type="button" style={S.link} onClick={() => { setHeight(""); setWeight(""); setEditBody(true); }}>
            {ph.weightKg || ph.heightCm ? "Update weight and height" : "Add weight and height"}
          </button>
        )}
      </div>}

      {/* semen analysis */}
      <div style={S.divider}>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#33291f" }}>Semen analysis</p>
        {latestSemen && !addingSemen && (
          <div style={{ marginTop: 10, padding: "12px 14px", borderRadius: 18, background: "#f6f2ea" }}>
            <p style={{ margin: 0, fontSize: 13, fontWeight: 800, color: "#7d815d", letterSpacing: "0.08em", textTransform: "uppercase" }}>Latest · {niceDate(latestSemen.date)}</p>
            <ul style={{ listStyle: "none", margin: "6px 0 0", padding: 0 }}>
              {SEMEN_FIELDS.filter((f) => typeof latestSemen[f.key] === "number").map((f) => {
                const v = latestSemen[f.key] as number;
                const below = v < f.limit;
                return (
                  <li key={f.key} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "4px 0", fontSize: 14 }}>
                    <span style={{ color: "#4a3f33" }}>{f.label}</span>
                    <span style={{ fontWeight: 700, color: below ? "#9a5a2e" : "#33291f" }}>
                      {v} {f.unit}
                      {below ? " · below typical" : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
            {latestSemen.notes && <p style={S.p}>{latestSemen.notes}</p>}
            <button type="button" style={{ ...S.link, color: "#9a4a55" }} onClick={() => void removeSemen(latestSemen)}>
              Remove
            </button>
          </div>
        )}
        {semen.length > 1 && !addingSemen && (
          <details style={{ marginTop: 8 }}>
            <summary style={{ cursor: "pointer", padding: "6px 0", fontSize: 14, fontWeight: 700, color: "#6c7150" }}>Earlier results ({semen.length - 1})</summary>
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {semen.slice(1).map((r) => (
                <li key={r.id} style={S.row}>
                  <span style={{ flex: 1, fontSize: 14, color: "#4a3f33" }}>
                    <strong>{niceDate(r.date)}</strong>
                    <br />
                    {SEMEN_FIELDS.filter((f) => typeof r[f.key] === "number").map((f) => `${f.label}: ${r[f.key]} ${f.unit}`).join(" · ")}
                  </span>
                  <button type="button" style={{ ...S.link, color: "#776a5a" }} onClick={() => void removeSemen(r)} aria-label={`Remove result from ${niceDate(r.date)}`}>
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}
        {addingSemen ? (
          <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
            <DateField label="Date of test" value={sDate} onChange={setSDate} max={todayKey()} required quick={[]} />
            <p style={{ ...S.p, margin: 0 }}>Fill in whatever's on the report. You can leave any blank.</p>
            {SEMEN_FIELDS.map((f) => (
              <label key={f.key} style={S.label}>
                <span>
                  {f.label} <span style={{ fontWeight: 500, color: "#776a5a" }}>({f.unit})</span>
                </span>
                <input inputMode="decimal" value={vals[f.key] ?? ""} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} placeholder={`Typical: ${f.limit} or more`} style={S.input} />
              </label>
            ))}
            <label style={S.label}>
              Notes (optional)
              <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Clinic said results are fine for ICSI" style={S.input} />
            </label>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <button type="button" style={S.save} onClick={saveSemen}>Save result</button>
              <button type="button" style={S.link} onClick={() => setAddingSemen(false)}>Cancel</button>
            </div>
          </div>
        ) : (
          <button type="button" style={S.link} onClick={() => { setSDate(todayKey()); setAddingSemen(true); }}>
            + Add a semen analysis
          </button>
        )}
        <p style={S.p}>
          "Typical" uses the World Health Organization's reference values. A result below them doesn't mean you can't conceive, and many couples go on to have treatment that works. Your clinic will explain what your results mean for you.
        </p>
      </div>
      {!self && <p style={S.p}>Only you can see this card. If {name === "Your partner" ? "your partner" : name} uses the app, they can track their own health on their phone too.</p>}
    </CollapsibleCard>
  );
}

/* ---------------- daily log sections ---------------- */

const LOG_H: CSSProperties = { margin: "0 0 10px", fontSize: 15, fontWeight: 800, color: "#33291f" };
const LOG_SMALL: CSSProperties = { margin: "8px 0 0", fontSize: 13, lineHeight: 1.5, color: "#6f6457" };
const STEP: CSSProperties = { width: 40, height: 40, borderRadius: 999, border: "1px solid rgba(125,129,93,0.3)", background: "#fffdf9", font: "inherit", fontSize: 20, fontWeight: 700, color: "#5f6544", cursor: "pointer", flex: "none" };

function Stepper({ icon, label, value, onChange, step = 1, text }: { icon: string; label: string; value: number; onChange: (v: number) => void; step?: number; text: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0" }}>
      <span aria-hidden="true" style={{ color: "#7d815d", display: "inline-flex" }}><Icon name={icon} size={21} /></span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <strong style={{ display: "block", fontSize: 14.5, color: "#33291f" }}>{label}</strong>
        <span style={{ fontSize: 13, color: "#6f6457" }}>{text}</span>
      </span>
      <button type="button" style={{ ...STEP, opacity: value > 0 ? 1 : 0.4 }} disabled={value <= 0} onClick={() => onChange(Math.max(0, value - step))} aria-label={`Less ${label.toLowerCase()}`}>
        −
      </button>
      <button type="button" style={{ ...STEP, background: "#33291f", color: "#fbf8f2", border: "none" }} onClick={() => onChange(value + step)} aria-label={`More ${label.toLowerCase()}`}>
        +
      </button>
    </div>
  );
}

/**
 * Water, caffeine, sleep and blood pressure for one day, shown inside the daily log.
 * Each saves straight away, under the same keys the Health tab and summary use.
 */
export function DailyHealthLog({ dateKey, part }: { dateKey: string; /** Show just one section, so each can sit in its own place in the log. */ part?: "drinks" | "sleep" | "bp" }) {
  const show = (p: "drinks" | "sleep" | "bp") => !part || part === p;
  const [drinks, setDrinks] = useState<Drinks>(() => read<Drinks>(DRINKS_KEY, {}));
  const [sleep, setSleep] = useState<Sleep>(() => read<Sleep>(SLEEP_KEY, {}));
  const [bp, setBp] = useState<BpReading[]>(readBp);
  const [sys, setSys] = useState("");
  const [dia, setDia] = useState("");
  const [pulse, setPulse] = useState("");

  const day = drinks[dateKey] ?? {};
  const water = day.water ?? 0;
  const caffeine = day.caffeine ?? 0;
  const setDrink = (field: "water" | "caffeine", v: number) => {
    const next = { ...drinks, [dateKey]: { ...day, [field]: v } };
    const cutoff = addDays(todayKey(), -90);
    Object.keys(next).forEach((k) => k < cutoff && delete next[k]);
    setDrinks(next);
    write(DRINKS_KEY, next);
  };

  const night = sleep[dateKey];
  const setNight = (v: { hours: number; quality: 1 | 2 | 3 } | null) => {
    const next = { ...sleep };
    if (v) next[dateKey] = v;
    else delete next[dateKey];
    setSleep(next);
    write(SLEEP_KEY, next);
  };

  const todays = bp.filter((r) => r.date === dateKey);
  const sN = Number(sys);
  const dN = Number(dia);
  const pN = Number(pulse);
  const valid = sN >= 60 && sN <= 250 && dN >= 30 && dN <= 160 && sN > dN;
  const saveBp = () => {
    if (!valid) return;
    const r: BpReading = { id: `${Date.now()}`, date: dateKey, sys: sN, dia: dN, ...(pN >= 30 && pN <= 220 ? { pulse: pN } : {}) };
    const next = [...bp, r].sort((a, b) => a.date.localeCompare(b.date));
    setBp(next);
    write(BP_KEY, next);
    setSys("");
    setDia("");
    setPulse("");
  };
  const removeBp = (id: string) => {
    const next = bp.filter((r) => r.id !== id);
    setBp(next);
    write(BP_KEY, next);
  };
  const num: CSSProperties = { ...S.input, minHeight: 44, textAlign: "center", padding: "8px 6px" };

  return (
    <>
      {show("drinks") && <div>
        <p style={LOG_H}>Water and caffeine</p>
        <Stepper icon="💧" label="Water" value={water} onChange={(v) => setDrink("water", v)} text={`${water} glass${water === 1 ? "" : "es"} · aim for 6 to 8`} />
        <Stepper icon="☕" label="Tea, coffee or cola" value={caffeine} onChange={(v) => setDrink("caffeine", v)} text={`${caffeine} cup${caffeine === 1 ? "" : "s"}`} />
      </div>}

      {show("sleep") && <div>
        <p style={LOG_H}>Sleep the night before</p>
        <Stepper
          icon="🌙"
          label="Hours slept"
          step={0.5}
          value={night?.hours ?? 0}
          onChange={(v) => setNight(v > 0 ? { hours: night ? Math.min(16, v) : 7, quality: night?.quality ?? 2 } : null)}
          text={night ? `${night.hours} hours` : "Not logged"}
        />
        <div style={{ display: "flex", gap: 8, marginTop: 6 }} role="group" aria-label="How did you sleep">
          {QUALITY.map((q) => {
            const on = night?.quality === q.v;
            return (
              <button
                key={q.v}
                type="button"
                aria-pressed={on}
                onClick={() => setNight({ hours: night?.hours ?? 7, quality: q.v })}
                style={{ flex: 1, minHeight: 44, borderRadius: 14, border: "1px solid rgba(125,129,93,0.3)", background: on ? "#33291f" : "#fffdf9", color: on ? "#fbf8f2" : "#4a3f33", font: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer" }}
              >
                <Icon name={q.icon} size={17} style={{ marginRight: 5 }} color={on ? "inherit" : undefined} />
                {q.label}
              </button>
            );
          })}
        </div>
      </div>}

      {show("bp") && <div>
        <p style={LOG_H}>Blood pressure</p>
        {todays.map((r) => {
          const c = bpCategory(r.sys, r.dia);
          return (
            <div key={r.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0" }}>
              <strong style={{ fontSize: 16, color: "#33291f" }}>
                {r.sys}/{r.dia}
              </strong>
              {r.pulse && <span style={{ fontSize: 13, color: "#6f6457" }}>pulse {r.pulse}</span>}
              <span style={{ padding: "3px 9px", borderRadius: 999, background: TONE_BG[c.tone], fontSize: 12.5, fontWeight: 700, color: "#4a3f33" }}>{c.label}</span>
              <button type="button" style={{ ...S.link, marginLeft: "auto", color: "#9a4a55" }} onClick={() => removeBp(r.id)} aria-label={`Remove reading ${r.sys}/${r.dia}`}>
                Remove
              </button>
            </div>
          );
        })}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          <label style={{ ...S.label, fontSize: 12.5 }}>
            Top
            <input inputMode="numeric" value={sys} onChange={(e) => setSys(e.target.value)} placeholder="120" style={num} />
          </label>
          <label style={{ ...S.label, fontSize: 12.5 }}>
            Bottom
            <input inputMode="numeric" value={dia} onChange={(e) => setDia(e.target.value)} placeholder="80" style={num} />
          </label>
          <label style={{ ...S.label, fontSize: 12.5 }}>
            Pulse
            <input inputMode="numeric" value={pulse} onChange={(e) => setPulse(e.target.value)} placeholder="optional" style={num} />
          </label>
        </div>
        <button type="button" style={{ ...S.save, width: "100%", marginTop: 10, opacity: valid ? 1 : 0.5 }} disabled={!valid} onClick={saveBp}>
          Save reading
        </button>
        {todays.some((r) => bpCategory(r.sys, r.dia).tone === "high") && (
          <p style={{ ...LOG_SMALL, color: "#8a3a2c" }}>That reading is high. Sit quietly for 5 minutes and check again. If it stays high, contact your GP or clinic today, or call 111.</p>
        )}
      </div>}
    </>
  );
}

/** Water, caffeine, sleep and blood pressure saved for one day (for the calendar's "Your log"). */
export function readDayHealth(dateKey: string) {
  const d = read<Drinks>(DRINKS_KEY, {})[dateKey] ?? {};
  const s = read<Sleep>(SLEEP_KEY, {})[dateKey];
  return {
    water: d.water ?? 0,
    caffeine: d.caffeine ?? 0,
    sleep: s ? { hours: s.hours, quality: QUALITY[s.quality - 1]?.label ?? "" } : null,
    bp: readBp().filter((r) => r.date === dateKey),
  };
}
