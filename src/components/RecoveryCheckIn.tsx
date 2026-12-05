import { Icon } from "./Icon";
import { useEffect, useState, type CSSProperties } from "react";
import ClinicContacts, { readContacts } from "./ClinicContacts";
import { addDays, todayKey } from "../lib/treatmentDates";

/**
 * After egg collection: a water counter and a quick daily check for the warning signs.
 * If anything worrying is ticked, it says clearly to call the clinic. Information only, not a diagnosis.
 */

export const RECOVERY_KEY = "ivf-recovery";
const GLASS_ML = 250;
const TARGET = 10; // about 2.5 litres, a common clinic suggestion

interface Day {
  water?: number;
  flags?: string[];
  checked?: boolean;
  weight?: string;
}
type Log = Record<string, Day>;

const SIGNS: { id: string; you: string; them: string }[] = [
  { id: "pain", you: "My tummy pain is bad, or getting worse", them: "Their tummy pain is bad, or getting worse" },
  { id: "swelling", you: "My tummy is getting more swollen or tight", them: "Their tummy is getting more swollen or tight" },
  { id: "sick", you: "I'm being sick, or can't keep fluids down", them: "They're being sick, or can't keep fluids down" },
  { id: "pee", you: "I'm peeing much less than usual, or it's very dark", them: "They're peeing much less than usual, or it's very dark" },
  { id: "breath", you: "I feel short of breath", them: "They feel short of breath" },
  { id: "temp", you: "I have a temperature of 38°C or more, or feel shivery", them: "They have a temperature of 38°C or more, or feel shivery" },
  { id: "bleeding", you: "I'm bleeding heavily (soaking a pad an hour)", them: "They're bleeding heavily (soaking a pad an hour)" },
];

function readLog(): Log {
  try {
    const v = JSON.parse(localStorage.getItem(RECOVERY_KEY) || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

function useLog(): [Log, (day: string, patch: Partial<Day>) => void] {
  const [log, setLog] = useState<Log>(readLog);
  useEffect(() => {
    const refresh = () => setLog(readLog());
    window.addEventListener("ivf-sync-changed", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ivf-sync-changed", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  const update = (day: string, patch: Partial<Day>) => {
    const next = { ...readLog() };
    next[day] = { ...next[day], ...patch };
    // Keep the last month only.
    const cutoff = addDays(todayKey(), -30);
    for (const k of Object.keys(next)) if (k < cutoff) delete next[k];
    try {
      localStorage.setItem(RECOVERY_KEY, JSON.stringify(next));
    } catch {
      /* storage full: the counter just won't persist */
    }
    setLog(next);
  };
  return [log, update];
}

const kg = (v?: string) => {
  const n = Number(String(v ?? "").replace(",", "."));
  return v && Number.isFinite(n) && n > 20 && n < 300 ? n : null;
};

const S = {
  box: { marginTop: 14, padding: 14, borderRadius: 18, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.18)" } as CSSProperties,
  h3: { margin: 0, fontSize: 13, fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "#7d815d" } as CSSProperties,
  round: { width: 44, height: 44, borderRadius: "50%", border: "1px solid rgba(125,129,93,0.3)", background: "#fff", fontSize: 22, fontWeight: 700, color: "#4f5a35", cursor: "pointer" } as CSSProperties,
  small: { margin: "8px 0 0", fontSize: 13, lineHeight: 1.5, color: "#6f6457" } as CSSProperties,
};

function Glasses({ n }: { n: number }) {
  return (
    <div aria-hidden="true" style={{ display: "flex", flexWrap: "wrap", gap: 4, justifyContent: "center", marginTop: 10 }}>
      {Array.from({ length: Math.max(TARGET, n) }, (_, i) => (
        <svg key={i} width="22" height="28" viewBox="0 0 22 28">
          <path d="M3 3 L19 3 L17 25 L5 25 Z" fill={i < n ? "#9cc4d6" : "none"} stroke={i < n ? "#5f97ad" : "#cdd5c0"} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      ))}
    </div>
  );
}

export default function RecoveryCheckIn({ partnerView = false }: { partnerView?: boolean }) {
  const today = todayKey();
  const [log, update] = useLog();
  const day = log[today] ?? {};
  const water = day.water ?? 0;
  const flags = day.flags ?? [];
  const yesterdayKg = kg(log[addDays(today, -1)]?.weight);
  const todayKg = kg(day.weight);
  const weightJump = todayKg !== null && yesterdayKg !== null && todayKg - yesterdayKg > 1;
  const worried = flags.length > 0 || weightJump;
  const [weightDraft, setWeightDraft] = useState(day.weight ?? "");

  const toggle = (id: string) => {
    const next = flags.includes(id) ? flags.filter((f) => f !== id) : [...flags, id];
    update(today, { flags: next, checked: true });
  };

  return (
    <>
      <div style={S.box}>
        <h3 style={S.h3}><Icon name="drop" size={18} /> Water today</h3>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 18, marginTop: 10 }}>
          <button type="button" style={S.round} aria-label="One glass less" onClick={() => update(today, { water: Math.max(0, water - 1) })} disabled={water === 0}>
            −
          </button>
          <div style={{ textAlign: "center", minWidth: 96 }} aria-live="polite">
            <div style={{ fontFamily: '"DM Serif Text", Georgia, serif', fontSize: "2rem", lineHeight: 1, color: "#33291f" }}>{water}</div>
            <div style={{ fontSize: 13, color: "#6f6457" }}>
              glass{water === 1 ? "" : "es"} · {((water * GLASS_ML) / 1000).toLocaleString("en-GB", { maximumFractionDigits: 2 })}L
            </div>
          </div>
          <button type="button" style={{ ...S.round, background: "#eef0e3" }} aria-label="One more glass" onClick={() => update(today, { water: water + 1 })}>
            +
          </button>
        </div>
        <Glasses n={water} />
        <p style={{ ...S.small, textAlign: "center" }}>
          {water >= TARGET
            ? "Brilliant, that's your water for today."
            : `Aim for about ${TARGET} glasses (2 to 3 litres), little and often, unless your clinic says otherwise.`}
        </p>
      </div>

      <div style={S.box}>
        <h3 style={S.h3}><Icon name="stethoscope" size={18} /> Today's check</h3>
        <p style={{ margin: "6px 0 8px", fontSize: 14.5, lineHeight: 1.5, color: "#4a3f33" }}>
          {partnerView ? "Check in with them. Tick anything that's true today:" : "Tick anything that's true for you today:"}
        </p>
        <div style={{ display: "grid", gap: 6 }}>
          {SIGNS.map((s) => {
            const on = flags.includes(s.id);
            return (
              <label
                key={s.id}
                style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: "9px 10px", borderRadius: 12, cursor: "pointer", background: on ? "#fbe4e6" : "rgba(243,239,229,0.5)", border: `1px solid ${on ? "rgba(166,93,104,0.4)" : "transparent"}`, fontSize: 14.5, lineHeight: 1.45, color: "#33291f" }}
              >
                <input type="checkbox" checked={on} onChange={() => toggle(s.id)} style={{ width: 20, height: 20, marginTop: 1, accentColor: "#a65d68", flex: "0 0 auto" }} />
                <span>{partnerView ? s.them : s.you}</span>
              </label>
            );
          })}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
          <label htmlFor="recovery-weight" style={{ fontSize: 14, color: "#4a3f33" }}>
            Weight today (optional)
          </label>
          <input
            id="recovery-weight"
            inputMode="decimal"
            placeholder="kg"
            value={weightDraft}
            onChange={(e) => setWeightDraft(e.target.value)}
            onBlur={() => update(today, { weight: weightDraft.trim() })}
            style={{ width: 84, padding: "8px 10px", borderRadius: 10, border: "1px solid rgba(125,129,93,0.3)", fontSize: 15, fontFamily: "inherit" }}
          />
          <button
            type="button"
            onClick={() => update(today, { weight: weightDraft.trim() })}
            style={{ padding: "8px 14px", borderRadius: 999, border: "none", background: "#7d815d", color: "#fff", fontWeight: 700, fontFamily: "inherit", cursor: "pointer" }}
          >
            Save
          </button>
        </div>
        <p style={S.small}>Some clinics ask you to weigh yourself each morning, as putting on more than 1kg a day can be a sign of fluid build-up.</p>

        {!worried && !day.checked && (
          <button
            type="button"
            onClick={() => update(today, { checked: true })}
            style={{ marginTop: 10, width: "100%", padding: "12px 14px", borderRadius: 14, border: "1px solid rgba(125,129,93,0.3)", background: "#eef0e3", color: "#4f5a35", fontWeight: 700, fontSize: 15, fontFamily: "inherit", cursor: "pointer" }}
          >
            None of these today
          </button>
        )}
        {!worried && day.checked && (
          <p role="status" style={{ margin: "12px 0 0", padding: "10px 12px", borderRadius: 12, background: "#eef0e3", fontSize: 14.5, lineHeight: 1.5, color: "#4f5a35" }}>
            ✓ That all sounds as expected. Keep resting, drinking and eating little and often. If anything changes, check again.
          </p>
        )}
      </div>

      {worried && (
        <div role="alert" style={{ marginTop: 14, padding: 16, borderRadius: 18, background: "#f8dfe2", border: "2px solid #b6505e" }}>
          <p style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#7a2633" }}><Icon name="phone" size={17} color="inherit" /> Please call your clinic now</p>
          <p style={{ margin: "6px 0 0", fontSize: 14.5, lineHeight: 1.5, color: "#4a2a30" }}>
            {weightJump && !flags.length
              ? "Putting on more than 1kg since yesterday can be a sign of OHSS. It's worth a call to check."
              : "What you've ticked can be a sign of OHSS or another problem that needs checking. It's treatable, and getting help early matters. Don't wait to see if it passes."}
          </p>
          {readContacts().length > 0 && (
            <div style={{ marginTop: 10 }}>
              <ClinicContacts compact />
            </div>
          )}
          <p style={{ margin: "10px 0 0", fontSize: 14, lineHeight: 1.5, fontWeight: 700, color: "#4a2a30" }}>
            If you can't reach your clinic, call NHS 111. If {partnerView ? "they're" : "you're"} struggling to breathe, have chest pain or feel very unwell, call 999.
          </p>
        </div>
      )}
    </>
  );
}
