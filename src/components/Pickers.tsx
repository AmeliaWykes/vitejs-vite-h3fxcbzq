import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

/*
 * Friendly date and time fields used across the app.
 * They keep the same saved formats as before (dates as YYYY-MM-DD, times as
 * HH:mm in 24-hour), so nothing already saved needs to change.
 */

const SANS = "'Nunito Sans', ui-sans-serif, system-ui, sans-serif";
const DISPLAY = "'Lora', Georgia, serif";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseKey(key: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function formatDateFriendly(key: string): string {
  const d = parseKey(key);
  if (!d) return "";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((d.getTime() - today.getTime()) / 86400000);
  const base = d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(d.getFullYear() !== today.getFullYear() ? { year: "numeric" } : {}),
  });
  if (diff === 0) return `Today · ${base}`;
  if (diff === 1) return `Tomorrow · ${base}`;
  if (diff === -1) return `Yesterday · ${base}`;
  return base;
}

/** "20:00" -> "8:00pm" */
export function formatTimeFriendly(value: string): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!m) return "";
  const h = Number(m[1]);
  return `${h % 12 === 0 ? 12 : h % 12}:${m[2]}${h >= 12 ? "pm" : "am"}`;
}

const fieldBox: CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "center",
  gap: 10,
  width: "100%",
  boxSizing: "border-box",
  minHeight: 46,
  padding: "0 14px",
  borderRadius: 14,
  border: "1px solid rgba(125,129,93,0.3)",
  background: "#fffdf9",
  color: "#33291f",
  fontFamily: SANS,
  fontSize: 15,
  fontWeight: 600,
  textAlign: "left",
  cursor: "pointer",
};

const chip: CSSProperties = {
  padding: "5px 12px",
  borderRadius: 999,
  border: "1px solid rgba(125,129,93,0.25)",
  background: "#fffdf9",
  color: "#4f5a2f",
  fontFamily: SANS,
  fontSize: 12.5,
  fontWeight: 700,
  cursor: "pointer",
};

function CalendarGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7d815d" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
    </svg>
  );
}

function ClockGlyph() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7d815d" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

type QuickDate = "today" | "tomorrow" | "yesterday" | "nextWeek";

interface DateFieldProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  label?: string;
  placeholder?: string;
  min?: string;
  max?: string;
  required?: boolean;
  /** Shortcut chips shown under the field. */
  quick?: QuickDate[];
  allowClear?: boolean;
}

/**
 * Shows the date in plain UK English ("Tue 1 Dec"). Tapping it opens the
 * phone's own date picker, and shortcut chips cover the common choices.
 */
export function DateField({
  value,
  onChange,
  id,
  label,
  placeholder = "Choose a date",
  min,
  max,
  required,
  quick = ["today", "tomorrow"],
  allowClear = !required,
}: DateFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const shortcuts: Record<QuickDate, { label: string; offset: number }> = {
    today: { label: "Today", offset: 0 },
    tomorrow: { label: "Tomorrow", offset: 1 },
    yesterday: { label: "Yesterday", offset: -1 },
    nextWeek: { label: "In a week", offset: 7 },
  };

  const openPicker = () => {
    const el = inputRef.current as (HTMLInputElement & { showPicker?: () => void }) | null;
    if (!el) return;
    try {
      el.showPicker?.();
    } catch {
      el.focus();
    }
  };

  return (
    <div style={{ width: "100%" }}>
      <div style={fieldBox} onClick={openPicker}>
        <CalendarGlyph />
        <span style={{ flex: 1, color: value ? "#33291f" : "#a09382", fontWeight: value ? 700 : 600 }}>
          {value ? formatDateFriendly(value) : placeholder}
        </span>
        {value && allowClear && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            aria-label="Clear date"
            style={{ position: "relative", zIndex: 2, border: "none", background: "none", color: "#a09382", fontSize: 14, cursor: "pointer", padding: 4 }}
          >
            ✕
          </button>
        )}
        <input
          ref={inputRef}
          id={id}
          type="date"
          value={value}
          min={min}
          max={max}
          required={required}
          aria-label={label ?? placeholder}
          onChange={(e) => onChange(e.target.value)}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            opacity: 0,
            cursor: "pointer",
            border: "none",
            zIndex: 1,
          }}
        />
      </div>
      {quick.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
          {quick.map((q) => {
            const d = new Date();
            d.setDate(d.getDate() + shortcuts[q].offset);
            const key = toDateKey(d);
            const active = value === key;
            return (
              <button
                key={q}
                type="button"
                onClick={() => onChange(key)}
                aria-pressed={active}
                style={active ? { ...chip, background: "#eef0e3", border: "1.5px solid #7d815d" } : chip}
              >
                {shortcuts[q].label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface TimeFieldProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  /** Common times to offer as one-tap choices (24-hour "HH:mm"). */
  quick?: string[];
  allowClear?: boolean;
}

/** A time field that opens a thumb-friendly picker: hour, minute and am/pm. */
export function TimeField({
  value,
  onChange,
  label = "Time",
  placeholder = "Choose a time",
  quick = ["08:00", "12:00", "18:00", "20:00", "22:00"],
  allowClear = false,
}: TimeFieldProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} style={fieldBox} aria-label={`${label}: ${value ? formatTimeFriendly(value) : "not set"}`}>
        <ClockGlyph />
        <span style={{ flex: 1, color: value ? "#33291f" : "#a09382", fontWeight: value ? 700 : 600 }}>
          {value ? formatTimeFriendly(value) : placeholder}
        </span>
        {value && allowClear && (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            aria-label="Clear time"
            style={{ color: "#a09382", fontSize: 14, padding: 4 }}
          >
            ✕
          </span>
        )}
      </button>
      {open && <TimeSheet value={value} label={label} quick={quick} onChange={onChange} onClose={() => setOpen(false)} />}
    </>
  );
}

function TimeSheet({
  value,
  label,
  quick,
  onChange,
  onClose,
}: {
  value: string;
  label: string;
  quick: string[];
  onChange: (v: string) => void;
  onClose: () => void;
}) {
  const m = /^(\d{1,2}):(\d{2})/.exec(value || "");
  const [hour24, setHour24] = useState(m ? Number(m[1]) : 9);
  const [minute, setMinute] = useState(m ? Number(m[2]) : 0);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const pm = hour24 >= 12;
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const commit = (h: number, mi: number) => {
    setHour24(h);
    setMinute(mi);
    onChange(`${pad(h)}:${pad(mi)}`);
  };
  const setHour12 = (h12: number) => commit((h12 % 12) + (pm ? 12 : 0), minute);
  const setPm = (isPm: boolean) => commit((hour24 % 12) + (isPm ? 12 : 0), minute);

  const cell = (active: boolean): CSSProperties => ({
    padding: "11px 0",
    borderRadius: 14,
    border: active ? "1.5px solid #7d815d" : "1px solid rgba(125,129,93,0.2)",
    background: active ? "#eef0e3" : "#fffdf9",
    color: "#33291f",
    fontFamily: SANS,
    fontSize: 15,
    fontWeight: active ? 800 : 600,
    cursor: "pointer",
  });

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Choose ${label.toLowerCase()}`}
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 12000, background: "rgba(51,41,31,0.4)", display: "flex", alignItems: "flex-end", justifyContent: "center", fontFamily: SANS }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 480,
          maxHeight: "92vh",
          overflowY: "auto",
          background: "#fbf8f2",
          borderRadius: "28px 28px 0 0",
          padding: "12px 20px calc(18px + env(safe-area-inset-bottom))",
          boxSizing: "border-box",
        }}
      >
        <div style={{ width: 42, height: 5, margin: "0 auto 12px", borderRadius: 999, background: "#d8cfbf" }} />
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 12 }}>
          <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#9f6d47" }}>{label}</span>
          <span style={{ fontFamily: DISPLAY, fontSize: 28, fontWeight: 600, color: "#33291f" }}>
            {formatTimeFriendly(`${pad(hour24)}:${pad(minute)}`)}
          </span>
        </div>

        {quick.length > 0 && (
          <>
            <p style={{ margin: "0 0 6px", fontSize: 12.5, fontWeight: 700, color: "#766858" }}>Quick pick</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
              {quick.map((q) => {
                const [qh, qm] = q.split(":").map(Number);
                const active = qh === hour24 && qm === minute;
                return (
                  <button key={q} type="button" onClick={() => commit(qh, qm)} style={active ? { ...chip, background: "#eef0e3", border: "1.5px solid #7d815d" } : chip}>
                    {formatTimeFriendly(q)}
                  </button>
                );
              })}
            </div>
          </>
        )}

        <p style={{ margin: "0 0 6px", fontSize: 12.5, fontWeight: 700, color: "#766858" }}>Hour</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6, marginBottom: 12 }}>
          {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((h) => (
            <button key={h} type="button" onClick={() => setHour12(h)} style={cell(h === hour12)}>
              {h}
            </button>
          ))}
        </div>

        <p style={{ margin: "0 0 6px", fontSize: 12.5, fontWeight: 700, color: "#766858" }}>Minutes</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6, marginBottom: 12 }}>
          {[0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((mi) => (
            <button key={mi} type="button" onClick={() => commit(hour24, mi)} style={cell(mi === minute)}>
              :{pad(mi)}
            </button>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, padding: 4, borderRadius: 999, background: "rgba(125,129,93,0.1)", marginBottom: 16 }}>
          {[false, true].map((isPm) => (
            <button
              key={String(isPm)}
              type="button"
              onClick={() => setPm(isPm)}
              aria-pressed={pm === isPm}
              style={{
                padding: "9px 0",
                borderRadius: 999,
                border: "none",
                background: pm === isPm ? "#fffdf9" : "transparent",
                color: "#33291f",
                fontFamily: SANS,
                fontSize: 14,
                fontWeight: 800,
                cursor: "pointer",
                boxShadow: pm === isPm ? "0 2px 8px rgba(68,55,37,0.1)" : "none",
              }}
            >
              {isPm ? "PM" : "AM"}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => {
            onChange(`${pad(hour24)}:${pad(minute)}`);
            onClose();
          }}
          style={{ width: "100%", padding: "14px", borderRadius: 999, border: "none", background: "#33291f", color: "#fbf8f2", fontFamily: SANS, fontSize: 15, fontWeight: 700, cursor: "pointer" }}
        >
          Done
        </button>
      </div>
    </div>,
    document.body,
  );
}
