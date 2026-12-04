import { useEffect, useState, type CSSProperties } from "react";

/**
 * A calm plan for test day, made together during the wait. Shared on both phones
 * (like the jobs list), so either of you can add to it.
 */

export const TEST_PLAN_KEY = "ivf-test-day-plan";
const CHANGED = "ivf-test-day-plan-updated";

interface Plan {
  how?: string;
  when?: string;
  with?: string;
  goodNews?: string;
  hardNews?: string;
  helpers?: string[];
  note?: string;
}

const HOW = ["Blood test at the clinic", "Home test", "Both"];
const HELPERS = [
  "Take the day off",
  "Phone on Do Not Disturb",
  "Find out together",
  "Go for a walk",
  "Favourite food ready",
  "Something comforting to watch",
  "Keep it to ourselves for now",
  "Plan something for the weekend",
];

function readPlan(): Plan {
  try {
    const v = JSON.parse(localStorage.getItem(TEST_PLAN_KEY) || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

function writePlan(p: Plan) {
  try {
    localStorage.setItem(TEST_PLAN_KEY, JSON.stringify(p));
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(CHANGED));
}

function usePlan(): [Plan, (p: Plan) => void] {
  const [plan, setPlan] = useState<Plan>(readPlan);
  useEffect(() => {
    const refresh = () => setPlan(readPlan());
    window.addEventListener(CHANGED, refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("ivf-sync-changed", refresh);
    return () => {
      window.removeEventListener(CHANGED, refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("ivf-sync-changed", refresh);
    };
  }, []);
  return [plan, (p) => { setPlan(p); writePlan(p); }];
}

const filledCount = (p: Plan) =>
  [p.how, p.when, p.with, p.goodNews, p.hardNews, p.note].filter((v) => typeof v === "string" && v.trim()).length + (p.helpers?.length ? 1 : 0);

const S = {
  label: { display: "block", margin: "14px 0 6px", fontSize: 14, fontWeight: 700, color: "#33291f" } as CSSProperties,
  hint: { margin: "-2px 0 6px", fontSize: 12.5, color: "#6f6457" } as CSSProperties,
  input: { width: "100%", boxSizing: "border-box", minHeight: 44, padding: "10px 13px", borderRadius: 14, border: "1px solid rgba(125,129,93,0.3)", background: "#fffdf9", font: "inherit", fontSize: 16, color: "#33291f" } as CSSProperties,
  chip: (on: boolean): CSSProperties => ({
    border: `1px solid ${on ? "#6c7150" : "rgba(125,129,93,0.25)"}`,
    borderRadius: 999,
    padding: "8px 12px",
    minHeight: 38,
    background: on ? "#6c7150" : "#fffdf9",
    color: on ? "#fbf8f2" : "#4a3f33",
    font: "inherit",
    fontSize: 13.5,
    fontWeight: 600,
    cursor: "pointer",
  }),
  p: { margin: 0, fontSize: 15, lineHeight: 1.55, color: "#4a3f33" } as CSSProperties,
};

/** A text field that saves when you leave it, so typing isn't interrupted by syncing. */
function Field({ id, label, hint, value, placeholder, multiline, onSave }: { id: string; label: string; hint?: string; value?: string; placeholder: string; multiline?: boolean; onSave: (v: string) => void }) {
  const [draft, setDraft] = useState(value ?? "");
  useEffect(() => setDraft(value ?? ""), [value]);
  const commit = () => {
    if (draft !== (value ?? "")) onSave(draft);
  };
  return (
    <>
      <label htmlFor={id} style={S.label}>{label}</label>
      {hint && <p style={S.hint}>{hint}</p>}
      {multiline ? (
        <textarea id={id} value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit} placeholder={placeholder} rows={3} style={{ ...S.input, resize: "vertical", lineHeight: 1.5 }} />
      ) : (
        <input id={id} value={draft} onChange={(e) => setDraft(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} placeholder={placeholder} style={S.input} />
      )}
    </>
  );
}

/** The plan to fill in during the wait. */
export default function TestDayPlan({ partnerView = false }: { partnerView?: boolean }) {
  const [plan, save] = usePlan();
  const [open, setOpen] = useState(false);
  const n = filledCount(plan);
  const set = (patch: Partial<Plan>) => save({ ...readPlan(), ...patch });
  const toggleHelper = (h: string) => {
    const cur = readPlan().helpers ?? [];
    set({ helpers: cur.includes(h) ? cur.filter((x) => x !== h) : [...cur, h] });
  };

  return (
    <div style={{ marginTop: 14, borderRadius: 18, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.18)" }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "14px 16px", border: "none", background: "none", font: "inherit", textAlign: "left", cursor: "pointer" }}
      >
        <span aria-hidden="true" style={{ flex: "0 0 auto", width: 36, height: 36, borderRadius: 12, background: "#eef0e3", display: "grid", placeItems: "center" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6c7150" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
            <path d="M3.5 10h17M8 3v4M16 3v4" />
            <path d="M12 17.2s-2.6-1.5-2.6-3.2a1.4 1.4 0 0 1 2.6-.8 1.4 1.4 0 0 1 2.6.8c0 1.7-2.6 3.2-2.6 3.2z" fill="#c98fa0" stroke="none" />
          </svg>
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 15.5, fontWeight: 800, color: "#33291f" }}>Plan for test day</span>
          <span style={{ display: "block", fontSize: 13, color: "#6f6457" }}>
            {n === 0 ? "Decide a few things now, so the day itself feels calmer" : `${n} of 7 planned. Tap to add more or make changes`}
          </span>
        </span>
        <span aria-hidden="true" style={{ color: "#6c7150", fontWeight: 800 }}>{open ? "–" : "+"}</span>
      </button>

      {open && (
        <div style={{ padding: "0 16px 16px" }}>
          <p style={{ ...S.p, fontSize: 14, color: "#6f6457" }}>There are no right answers. Fill in as much or as little as you like. You'll both see it.</p>

          <p style={S.label}>How will you find out?</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {HOW.map((h) => (
              <button key={h} type="button" aria-pressed={plan.how === h} onClick={() => set({ how: plan.how === h ? "" : h })} style={S.chip(plan.how === h)}>{h}</button>
            ))}
          </div>

          <Field id="tdp-when" label="When?" value={plan.when} placeholder="e.g. Blood test at 8am, clinic calls after 2pm" onSave={(v) => set({ when: v })} />
          <Field id="tdp-with" label="Who will be with you?" value={plan.with} placeholder="e.g. Both of us, at home" onSave={(v) => set({ with: v })} />
          <Field id="tdp-good" label="If it's good news, who will you tell, and when?" value={plan.goodNews} placeholder="e.g. Just us for now, then our mums at 12 weeks" onSave={(v) => set({ goodNews: v })} />
          <Field
            id="tdp-hard"
            label="If it's not the news you hoped for, what would help?"
            hint="It's okay to plan for this. It doesn't make it more likely."
            value={plan.hardNews}
            placeholder="e.g. A quiet day, ask my sister to tell the family"
            onSave={(v) => set({ hardNews: v })}
          />

          <p style={S.label}>Things that will help on the day</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {HELPERS.map((h) => {
              const on = plan.helpers?.includes(h) ?? false;
              return (
                <button key={h} type="button" aria-pressed={on} onClick={() => toggleHelper(h)} style={S.chip(on)}>{on ? "✓ " : ""}{h}</button>
              );
            })}
          </div>

          <Field
            id="tdp-note"
            label={partnerView ? "A note for the morning" : "A note to read on the morning"}
            hint="It'll be waiting for you on test day."
            value={plan.note}
            placeholder={partnerView ? "e.g. Whatever happens, we're in this together" : "e.g. Whatever happens, I've been so brave"}
            multiline
            onSave={(v) => set({ note: v })}
          />
        </div>
      )}
    </div>
  );
}

/** On test day: the plan you made, shown gently at the top. */
export function TestDayPlanToday() {
  const [plan] = usePlan();
  if (filledCount(plan) === 0) return null;
  const rows: [string, string | undefined][] = [
    ["Finding out", [plan.how, plan.when].filter(Boolean).join(", ")],
    ["Together with", plan.with],
    ["If it's good news", plan.goodNews],
    ["If it's not", plan.hardNews],
  ];
  return (
    <div style={{ marginTop: 14, padding: "14px 16px", borderRadius: 18, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.18)" }}>
      <p style={{ margin: 0, fontSize: 11.5, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: "#5f6447" }}>Your plan for today</p>
      {plan.note?.trim() && (
        <blockquote style={{ margin: "8px 0 4px", fontFamily: '"DM Serif Text", Georgia, serif', fontStyle: "italic", fontSize: "1.15rem", lineHeight: 1.45, color: "#4a3f33" }}>
          {plan.note}
        </blockquote>
      )}
      <dl style={{ margin: "8px 0 0" }}>
        {rows.filter(([, v]) => v && v.trim()).map(([k, v]) => (
          <div key={k} style={{ padding: "6px 0", borderTop: "1px solid rgba(125,129,93,0.14)" }}>
            <dt style={{ fontSize: 12.5, fontWeight: 700, color: "#6f6457" }}>{k}</dt>
            <dd style={{ margin: "1px 0 0", fontSize: 15, color: "#33291f" }}>{v}</dd>
          </div>
        ))}
      </dl>
      {plan.helpers && plan.helpers.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
          {plan.helpers.map((h) => (
            <span key={h} style={{ padding: "6px 10px", borderRadius: 999, background: "#eef0e3", color: "#4f5a35", fontSize: 13, fontWeight: 600 }}>{h}</span>
          ))}
        </div>
      )}
    </div>
  );
}
