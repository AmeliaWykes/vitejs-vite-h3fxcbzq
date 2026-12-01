import type { CSSProperties } from "react";

/*
 * Friendly date and time fields used across the app.
 * They keep the same saved formats as before (dates as YYYY-MM-DD, times as
 * HH:mm in 24-hour), so nothing already saved needs to change.
 */

const SANS = "'Nunito Sans', ui-sans-serif, system-ui, sans-serif";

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

const nativeInput: CSSProperties = {
  flex: 1,
  minWidth: 0,
  height: 44,
  border: "none",
  outline: "none",
  background: "transparent",
  color: "#33291f",
  fontFamily: SANS,
  fontSize: 16,
  fontWeight: 700,
  padding: 0,
  boxShadow: "none",
  colorScheme: "light",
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
  const shortcuts: Record<QuickDate, { label: string; offset: number }> = {
    today: { label: "Today", offset: 0 },
    tomorrow: { label: "Tomorrow", offset: 1 },
    yesterday: { label: "Yesterday", offset: -1 },
    nextWeek: { label: "In a week", offset: 7 },
  };

  return (
    <div style={{ width: "100%" }}>
      <div style={{ ...fieldBox, cursor: "auto", paddingRight: allowClear && value ? 8 : 14 }}>
        <input
          id={id}
          type="date"
          value={value}
          min={min}
          max={max}
          required={required}
          aria-label={label ?? placeholder}
          onChange={(e) => onChange(e.target.value)}
          style={nativeInput}
        />
        {value && allowClear && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear date"
            style={{ border: "none", background: "none", color: "#a09382", fontSize: 14, cursor: "pointer", padding: 6 }}
          >
            ✕
          </button>
        )}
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

/** Uses the phone's own time picker (scroll wheels on iPhone, clock on Android). */
export function TimeField({ value, onChange, label = "Time" }: TimeFieldProps) {
  return (
    <div style={{ ...fieldBox, cursor: "auto" }}>
      <input type="time" value={value} aria-label={label} onChange={(e) => onChange(e.target.value)} style={nativeInput} />
    </div>
  );
}
