import { Icon } from "./Icon";
import { DateField } from "./Pickers";
import { useEffect, useState, type CSSProperties } from "react";

const STORAGE_KEY = "ivf-key-date";
const DISPLAY = "'DM Serif Text', Georgia, serif";
const SANS = "'DM Sans', ui-sans-serif, system-ui, sans-serif";

const LABELS = ["Transfer day", "IUI day", "Egg collection", "Test day", "Baseline scan", "Start of treatment"];

interface KeyDate {
  label: string;
  date: string; // YYYY-MM-DD
}

function readKeyDate(): KeyDate | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.label === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)) return parsed;
    return null;
  } catch {
    return null;
  }
}

function writeKeyDate(value: KeyDate | null) {
  try {
    if (value) localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable: the date just won't be remembered */
  }
}

function daysUntil(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const target = new Date(y, m - 1, d);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}

const input: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "12px 14px",
  borderRadius: 14,
  border: "1px solid rgba(125,129,93,0.3)",
  background: "#fffdf9",
  fontFamily: SANS,
  fontSize: "1rem",
  color: "#33291f",
};

interface ShownDate extends KeyDate {
  fromAppointment?: { type: string; time: string };
}

/** Appointment types that are worth counting down to, and what to call them. */
const MILESTONES: { match: RegExp; label: string }[] = [
  { match: /^(?!.*\bmock\b).*(embryo transfer|\bfet\b)/i, label: "Transfer day" },
  { match: /egg collection|oocyte aspiration/i, label: "Egg collection" },
  { match: /\bhcg\b|pregnancy test|beta/i, label: "Test day" },
  { match: /baseline/i, label: "Baseline scan" },
];

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** The next upcoming milestone appointment, e.g. an embryo transfer. */
function readNextMilestone(): ShownDate | null {
  try {
    const raw = JSON.parse(localStorage.getItem("ivf-appointments") || "[]");
    const list: { type?: unknown; date?: unknown; time?: unknown }[] = Array.isArray(raw) ? raw : [];
    const today = todayKey();
    const found = list
      .map((a) => {
        const type = typeof a.type === "string" ? a.type : "";
        const date = typeof a.date === "string" ? a.date : "";
        const time = typeof a.time === "string" ? a.time : "";
        const m = MILESTONES.find((x) => x.match.test(type));
        return m && /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= today ? { label: m.label, date, fromAppointment: { type, time } } : null;
      })
      .filter((x): x is ShownDate & { fromAppointment: { type: string; time: string } } => Boolean(x))
      .sort((a, b) => (a.date + a.fromAppointment.time).localeCompare(b.date + b.fromAppointment.time));
    return found[0] ?? null;
  } catch {
    return null;
  }
}

/** Shows whichever comes first: the date you set, or your next milestone appointment. */
function pickShown(manual: KeyDate | null, milestone: ShownDate | null): ShownDate | null {
  const today = todayKey();
  const manualUpcoming = manual && manual.date >= today ? manual : null;
  if (manualUpcoming && milestone) return manualUpcoming.date <= milestone.date ? manualUpcoming : milestone;
  return manualUpcoming ?? milestone ?? manual;
}

function formatTime12(t: string): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(t);
  if (!m) return "";
  const h = Number(m[1]);
  return `${h % 12 === 0 ? 12 : h % 12}:${m[2]}${h >= 12 ? "pm" : "am"}`;
}

export default function HomeKeyDate({ banner = false }: { banner?: boolean }) {
  const [keyDate, setKeyDate] = useState<KeyDate | null>(readKeyDate);
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(
    keyDate ? (LABELS.includes(keyDate.label) ? keyDate.label : "Other") : LABELS[0],
  );
  const [customLabel, setCustomLabel] = useState(keyDate && !LABELS.includes(keyDate.label) ? keyDate.label : "");
  const [date, setDate] = useState(keyDate?.date ?? "");
  const [milestone, setMilestone] = useState<ShownDate | null>(readNextMilestone);

  useEffect(() => {
    const refresh = () => setMilestone(readNextMilestone());
    window.addEventListener("ivf-appointments-updated", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("ivf-appointments-updated", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  const isOther = label === "Other";

  const save = () => {
    const finalLabel = isOther ? customLabel.trim() : label;
    if (!date || !finalLabel) return;
    const next = { label: finalLabel, date };
    writeKeyDate(next);
    setKeyDate(next);
    setEditing(false);
  };

  const clear = () => {
    writeKeyDate(null);
    setKeyDate(null);
    setDate("");
    setEditing(false);
  };

  const card: CSSProperties = banner
    ? {
        position: "relative",
        padding: "12px 14px",
        borderRadius: 20,
        background: "rgba(255,253,249,0.85)",
        border: "1px solid rgba(154,85,96,0.16)",
        boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
        fontFamily: SANS,
      }
    : {
        position: "relative",
        overflow: "hidden",
        padding: "20px 20px 18px",
        borderRadius: 24,
        background: "rgba(255,253,249,0.85)",
        border: "1px solid rgba(125,129,93,0.16)",
        boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
        fontFamily: SANS,
      };
  const eyebrow: CSSProperties = {
    margin: "0 0 6px",
    fontSize: "0.72rem",
    fontWeight: 700,
    letterSpacing: "0.16em",
    textTransform: "uppercase",
    color: "#9a5560",
  };
  const linkButton: CSSProperties = {
    border: "none",
    background: "none",
    padding: 0,
    fontFamily: SANS,
    fontSize: "0.88rem",
    fontWeight: 700,
    color: "#9a5560",
    cursor: "pointer",
  };

  if (editing) {
    return (
      <section style={card} aria-label="Set a key date">
        <p style={eyebrow}>Count down to</p>
        <div style={{ display: "grid", gap: 12 }}>
          <label style={{ display: "grid", gap: 6, fontSize: "0.88rem", fontWeight: 600, color: "#4a3f33" }}>
            What's coming up?
            <select value={label} onChange={(e) => setLabel(e.target.value)} style={input}>
              {[...LABELS, "Other"].map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          {isOther && (
            <label style={{ display: "grid", gap: 6, fontSize: "0.88rem", fontWeight: 600, color: "#4a3f33" }}>
              Name it
              <input
                type="text"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder="For example, follow-up appointment"
                style={input}
              />
            </label>
          )}
          <label style={{ display: "grid", gap: 6, fontSize: "0.88rem", fontWeight: 600, color: "#4a3f33" }}>
            Date
            <DateField value={date} onChange={setDate} label="Date" quick={[]} />
          </label>
          <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 4 }}>
            <button
              type="button"
              onClick={save}
              disabled={!date || (isOther && !customLabel.trim())}
              style={{
                flex: 1,
                padding: "12px 16px",
                borderRadius: 999,
                border: "none",
                background: "#33291f",
                color: "#fbf8f2",
                fontFamily: SANS,
                fontSize: "0.95rem",
                fontWeight: 700,
                cursor: "pointer",
                opacity: !date || (isOther && !customLabel.trim()) ? 0.5 : 1,
              }}
            >
              Save date
            </button>
            <button type="button" onClick={() => setEditing(false)} style={{ ...linkButton, padding: "0 6px" }}>
              Cancel
            </button>
          </div>
          {keyDate && (
            <button type="button" onClick={clear} style={{ ...linkButton, justifySelf: "start", color: "#776a5a", fontWeight: 600 }}>
              Remove this date
            </button>
          )}
        </div>
      </section>
    );
  }

  const shown = pickShown(keyDate, milestone);

  if (!shown && banner) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        style={{
          ...card,
          display: "flex",
          width: "100%",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          textAlign: "left",
          cursor: "pointer",
        }}
      >
        <span style={{ fontSize: "0.9rem", color: "#766858" }}>Counting down to transfer or test day?</span>
        <span style={{ fontSize: "0.88rem", fontWeight: 700, color: "#9a5560", whiteSpace: "nowrap" }}>+ Add a date</span>
      </button>
    );
  }

  if (!shown) {
    return (
      <section style={card} aria-label="Key date">
        <p style={eyebrow}>Counting down</p>
        <h3 style={{ fontFamily: DISPLAY, fontSize: "1.15rem", fontWeight: 600, margin: "0 0 6px", color: "#33291f" }}>
          Got a big day coming up?
        </h3>
        <p style={{ margin: "0 0 14px", fontSize: "0.93rem", lineHeight: 1.55, color: "#766858" }}>
          Add a date like transfer day or test day, and we'll count down with you.
        </p>
        <button
          type="button"
          onClick={() => setEditing(true)}
          style={{
            padding: "10px 18px",
            borderRadius: 999,
            border: "1px solid rgba(154,85,96,0.3)",
            background: "#fffdf9",
            color: "#33291f",
            fontFamily: SANS,
            fontSize: "0.92rem",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Add a date
        </button>
      </section>
    );
  }

  const days = daysUntil(shown.date);
  const big = days > 1 ? String(days) : days === 1 ? "1" : days === 0 ? "Today" : "";
  const unit = days > 1 ? "days to go" : days === 1 ? "day to go" : "";

  if (banner) {
    return (
      <section style={{ ...card, display: "flex", alignItems: "center", gap: 14 }} aria-label={`Countdown to ${shown.label}`}>
        <div
          style={{
            flex: "0 0 auto",
            minWidth: 56,
            height: 56,
            padding: "0 8px",
            boxSizing: "border-box",
            borderRadius: 18,
            background: "#fbeff0",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {days >= 0 ? (
            <>
              <span style={{ fontFamily: DISPLAY, fontSize: days === 0 ? "1rem" : "1.5rem", fontWeight: 600, lineHeight: 1, color: "#9a5560" }}>
                {big}
              </span>
              {unit && <span style={{ fontSize: "0.62rem", fontWeight: 700, color: "#9a5560", marginTop: 3 }}>{days === 1 ? "day" : "days"}</span>}
            </>
          ) : (
            <span aria-hidden="true" style={{ color: "#c98fa0" }}><Icon name="heart" size={22} /></span>
          )}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: "0.98rem", fontWeight: 700, color: "#33291f" }}>
            {days > 0 ? `to ${shown.label.charAt(0).toLowerCase()}${shown.label.slice(1)}` : days === 0 ? `${shown.label} is today` : `${shown.label} has passed`}
          </p>
          <p style={{ margin: "2px 0 0", fontSize: "0.85rem", color: "#766858" }}>
            {formatDate(shown.date)}
            {shown.fromAppointment?.time ? ` · ${formatTime12(shown.fromAppointment.time)}` : ""}
          </p>
          {shown.fromAppointment && (
            <p style={{ margin: "2px 0 0", fontSize: "0.75rem", fontWeight: 700, color: "#7d815d" }}>From your appointments</p>
          )}
        </div>
        <button type="button" onClick={() => setEditing(true)} style={{ ...linkButton, fontSize: "0.85rem" }}>
          Change
        </button>
      </section>
    );
  }

  return (
    <section style={card} aria-label={`Countdown to ${shown.label}`}>
      <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={eyebrow}>Counting down to</p>
          <h3 style={{ fontFamily: DISPLAY, fontSize: "1.25rem", fontWeight: 600, margin: "0 0 2px", color: "#33291f" }}>
            {shown.label}
          </h3>
          <p style={{ margin: 0, fontSize: "0.9rem", color: "#766858" }}>{formatDate(shown.date)}</p>
        </div>
        {days >= 0 ? (
          <div
            style={{
              flex: "0 0 auto",
              minWidth: 84,
              padding: "10px 12px",
              borderRadius: 20,
              background: "#fffdf9",
              border: "1px solid rgba(154,85,96,0.18)",
              textAlign: "center",
            }}
          >
            <div style={{ fontFamily: DISPLAY, fontSize: days === 0 ? "1.4rem" : "2rem", fontWeight: 600, lineHeight: 1.1, color: "#9a5560" }}>
              {big}
            </div>
            {unit && <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#766858", marginTop: 2 }}>{unit}</div>}
          </div>
        ) : (
          <p style={{ margin: 0, maxWidth: 110, fontSize: "0.85rem", lineHeight: 1.4, color: "#766858", textAlign: "right" }}>
            This date has passed. Thinking of you.
          </p>
        )}
      </div>
      <div style={{ position: "relative", marginTop: 14 }}>
        <button type="button" onClick={() => setEditing(true)} style={linkButton}>
          Change date
        </button>
      </div>
    </section>
  );
}
