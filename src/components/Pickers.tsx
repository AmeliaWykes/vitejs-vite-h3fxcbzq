import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

/*
 * Friendly date and time fields used across the app, drawn in the app's own
 * style. They keep the same saved formats as before (dates as YYYY-MM-DD,
 * times as HH:mm in 24-hour), so nothing already saved needs to change.
 */

const SANS = "'DM Sans', ui-sans-serif, system-ui, sans-serif";
const DISPLAY = "'DM Serif Text', Georgia, serif";
const SAGE = "#7d815d";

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
  const base = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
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
  display: "flex",
  alignItems: "center",
  gap: 10,
  width: "100%",
  boxSizing: "border-box",
  minHeight: 48,
  padding: "0 14px",
  borderRadius: 14,
  border: "1px solid rgba(125,129,93,0.3)",
  background: "#fffdf9",
  color: "#33291f",
  fontFamily: SANS,
  fontSize: 15.5,
  textAlign: "left",
  cursor: "pointer",
};

const chip: CSSProperties = {
  padding: "6px 13px",
  borderRadius: 999,
  border: "1px solid rgba(125,129,93,0.25)",
  background: "#fffdf9",
  color: "#4f5a2f",
  fontFamily: SANS,
  fontSize: 12.5,
  fontWeight: 700,
  cursor: "pointer",
};
const chipActive: CSSProperties = { ...chip, background: "#eef0e3", border: `1.5px solid ${SAGE}` };

function Glyph({ kind }: { kind: "date" | "time" }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={SAGE} strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
      {kind === "date" ? (
        <>
          <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
          <path d="M8 3v4M16 3v4M3.5 10h17" />
        </>
      ) : (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.5V12l3 2" />
        </>
      )}
    </svg>
  );
}

/** A soft bottom sheet used by both pickers. */
function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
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

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 12000, background: "rgba(51,41,31,0.38)", display: "flex", alignItems: "flex-end", justifyContent: "center", fontFamily: SANS }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 460,
          maxHeight: "92vh",
          overflowY: "auto",
          background: "#fbf8f2",
          borderRadius: "28px 28px 0 0",
          padding: "12px 20px calc(18px + env(safe-area-inset-bottom))",
          boxSizing: "border-box",
          boxShadow: "0 -16px 50px rgba(51,41,31,0.18)",
        }}
      >
        <div style={{ width: 42, height: 5, margin: "0 auto 12px", borderRadius: 999, background: "#d8cfbf" }} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#9f6d47" }}>{title}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{ width: 34, height: 34, borderRadius: "50%", border: "1px solid rgba(125,129,93,0.25)", background: "#fffdf9", color: "#33291f", cursor: "pointer" }}
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/* ------------------------------------------------------------------ */
/* Date                                                                */
/* ------------------------------------------------------------------ */

type QuickDate = "today" | "tomorrow" | "yesterday" | "nextWeek";
const SHORTCUTS: Record<QuickDate, { label: string; offset: number }> = {
  today: { label: "Today", offset: 0 },
  tomorrow: { label: "Tomorrow", offset: 1 },
  yesterday: { label: "Yesterday", offset: -1 },
  nextWeek: { label: "In a week", offset: 7 },
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

interface DateFieldProps {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  label?: string;
  placeholder?: string;
  min?: string;
  max?: string;
  required?: boolean;
  /** Shortcut chips shown under the field and in the calendar. */
  quick?: QuickDate[];
  allowClear?: boolean;
}

export function DateField({
  value,
  onChange,
  id,
  label = "Date",
  placeholder = "Choose a date",
  min,
  max,
  required,
  quick = ["today", "tomorrow"],
  allowClear = !required,
}: DateFieldProps) {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ width: "100%" }}>
      <div style={{ position: "relative" }}>
        <button id={id} type="button" onClick={() => setOpen(true)} style={fieldBox} aria-label={`${label}: ${value ? formatDateFriendly(value) : "not set"}`}>
          <Glyph kind="date" />
          <span style={{ flex: 1, color: value ? "#33291f" : "#776a5a", fontWeight: value ? 700 : 600 }}>
            {value ? formatDateFriendly(value) : placeholder}
          </span>
        </button>
        {value && allowClear && (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear date"
            style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", border: "none", background: "none", color: "#776a5a", fontSize: 14, cursor: "pointer", padding: 6 }}
          >
            ✕
          </button>
        )}
      </div>
      {quick.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
          {quick.map((q) => {
            const d = new Date();
            d.setDate(d.getDate() + SHORTCUTS[q].offset);
            const key = toDateKey(d);
            return (
              <button key={q} type="button" onClick={() => onChange(key)} aria-pressed={value === key} style={value === key ? chipActive : chip}>
                {SHORTCUTS[q].label}
              </button>
            );
          })}
        </div>
      )}
      {open && (
        <DateSheet
          title={label}
          value={value}
          min={min}
          max={max}
          quick={quick}
          onPick={(v) => {
            onChange(v);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

function DateSheet({
  title,
  value,
  min,
  max,
  quick,
  onPick,
  onClose,
}: {
  title: string;
  value: string;
  min?: string;
  max?: string;
  quick: QuickDate[];
  onPick: (v: string) => void;
  onClose: () => void;
}) {
  const initial = parseKey(value) ?? new Date();
  const [cursor, setCursor] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));
  const [choosingMonth, setChoosingMonth] = useState(false);
  const todayKey = toDateKey(new Date());

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const startOffset = (new Date(year, month, 1).getDay() + 6) % 7; // Monday first
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(startOffset).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  // Always six rows, so the calendar stays the same height from month to month.
  while (cells.length < 42) cells.push(null);

  const allowed = (key: string) => (!min || key >= min) && (!max || key <= max);
  const arrow: CSSProperties = {
    width: 38,
    height: 38,
    borderRadius: "50%",
    border: "1px solid rgba(125,129,93,0.25)",
    background: "#fffdf9",
    color: "#33291f",
    fontSize: 18,
    cursor: "pointer",
  };

  return (
    <Sheet title={title} onClose={onClose}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <button
          type="button"
          aria-label={choosingMonth ? "Previous year" : "Previous month"}
          onClick={() => setCursor(new Date(year - (choosingMonth ? 1 : 0), month - (choosingMonth ? 0 : 1), 1))}
          style={arrow}
        >
          ‹
        </button>
        <button
          type="button"
          onClick={() => setChoosingMonth((v) => !v)}
          aria-label={choosingMonth ? "Back to days" : "Choose month and year"}
          style={{ border: "none", background: "none", fontFamily: DISPLAY, fontSize: 21, fontWeight: 600, color: "#33291f", cursor: "pointer", padding: "4px 10px", borderRadius: 12 }}
        >
          {choosingMonth ? year : cursor.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
          <span style={{ marginLeft: 6, fontSize: 13, color: SAGE }}>{choosingMonth ? "▴" : "▾"}</span>
        </button>
        <button
          type="button"
          aria-label={choosingMonth ? "Next year" : "Next month"}
          onClick={() => setCursor(new Date(year + (choosingMonth ? 1 : 0), month + (choosingMonth ? 0 : 1), 1))}
          style={arrow}
        >
          ›
        </button>
      </div>

      {choosingMonth ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 14 }}>
          {MONTHS.map((m, i) => {
            const active = i === month;
            return (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setCursor(new Date(year, i, 1));
                  setChoosingMonth(false);
                }}
                style={{
                  padding: "14px 0",
                  borderRadius: 16,
                  border: active ? `1.5px solid ${SAGE}` : "1px solid rgba(125,129,93,0.18)",
                  background: active ? "#eef0e3" : "#fffdf9",
                  color: "#33291f",
                  fontFamily: SANS,
                  fontSize: 15,
                  fontWeight: active ? 800 : 600,
                  cursor: "pointer",
                }}
              >
                {m}
              </button>
            );
          })}
        </div>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginBottom: 4 }}>
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <span key={i} style={{ textAlign: "center", fontSize: 11.5, fontWeight: 800, color: "#776a5a", padding: "4px 0" }}>
                {d}
              </span>
            ))}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gridAutoRows: 42, rowGap: 4, marginBottom: 14 }}>
            {cells.map((day, i) => {
              if (!day) return <span key={i} />;
              const key = `${year}-${pad(month + 1)}-${pad(day)}`;
              const selected = key === value;
              const isToday = key === todayKey;
              const ok = allowed(key);
              return (
                <button
                  key={i}
                  type="button"
                  disabled={!ok}
                  onClick={() => onPick(key)}
                  aria-pressed={selected}
                  aria-label={new Date(year, month, day).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                  style={{
                    justifySelf: "center",
                    width: 42,
                    height: 42,
                    borderRadius: "50%",
                    border: isToday && !selected ? `1.5px solid ${SAGE}` : "1.5px solid transparent",
                    background: selected ? SAGE : "transparent",
                    color: selected ? "#fffdf9" : ok ? "#33291f" : "#cfc6b8",
                    fontFamily: SANS,
                    fontSize: 15,
                    fontWeight: selected || isToday ? 800 : 600,
                    cursor: ok ? "pointer" : "default",
                  }}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </>
      )}

      {quick.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, paddingTop: 12, borderTop: "1px solid rgba(125,129,93,0.14)" }}>
          {quick.map((q) => {
            const d = new Date();
            d.setDate(d.getDate() + SHORTCUTS[q].offset);
            const key = toDateKey(d);
            return (
              <button key={q} type="button" onClick={() => onPick(key)} style={value === key ? chipActive : chip}>
                {SHORTCUTS[q].label}
              </button>
            );
          })}
        </div>
      )}
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Time                                                                */
/* ------------------------------------------------------------------ */

interface TimeFieldProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  quick?: string[];
  allowClear?: boolean;
}

const ROW = 44;

/** One scrolling column of a wheel picker. */
function Wheel({ items, index, onIndex, label }: { items: string[]; index: number; onIndex: (i: number) => void; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = index * ROW;
    // only when first shown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={ref}
      role="listbox"
      aria-label={label}
      onScroll={() => {
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => {
          const el = ref.current;
          if (!el) return;
          const i = Math.max(0, Math.min(items.length - 1, Math.round(el.scrollTop / ROW)));
          if (i !== index) onIndex(i);
        }, 80);
      }}
      style={{
        flex: 1,
        height: ROW * 5,
        overflowY: "scroll",
        scrollSnapType: "y mandatory",
        scrollbarWidth: "none",
        position: "relative",
        zIndex: 1,
        maskImage: "linear-gradient(to bottom, transparent, #000 30%, #000 70%, transparent)",
        WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 30%, #000 70%, transparent)",
      }}
    >
      <div style={{ height: ROW * 2 }} />
      {items.map((it, i) => (
        <div
          key={it}
          role="option"
          aria-selected={i === index}
          onClick={() => {
            ref.current?.scrollTo({ top: i * ROW, behavior: "smooth" });
            onIndex(i);
          }}
          style={{
            height: ROW,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            scrollSnapAlign: "center",
            fontFamily: SANS,
            fontSize: i === index ? 22 : 18,
            fontWeight: i === index ? 800 : 600,
            color: i === index ? "#33291f" : "#a09382",
            cursor: "pointer",
            transition: "font-size 0.15s ease, color 0.15s ease",
          }}
        >
          {it}
        </div>
      ))}
      <div style={{ height: ROW * 2 }} />
    </div>
  );
}

const HOURS = ["12", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"];
const MINUTES = Array.from({ length: 12 }, (_, i) => pad(i * 5));
const PERIODS = ["am", "pm"];

/** A time field with scroll wheels: hour, minutes in 5-minute steps, am/pm. */
export function TimeField({ value, onChange, label = "Time", placeholder = "Choose a time", compact = false }: TimeFieldProps & { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const style: CSSProperties = compact
    ? { ...fieldBox, width: "auto", minHeight: 42, gap: 6, padding: "0 12px", borderRadius: 12, fontSize: 15 }
    : fieldBox;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} style={style} aria-label={`${label}: ${value ? formatTimeFriendly(value) : "not set"}`}>
        <Glyph kind="time" />
        <span style={{ flex: 1, color: value ? "#33291f" : "#776a5a", fontWeight: value ? 700 : 600 }}>
          {value ? formatTimeFriendly(value) : placeholder}
        </span>
      </button>
      {open && <TimeSheet title={label} value={value} onChange={onChange} onClose={() => setOpen(false)} />}
    </>
  );
}

function TimeSheet({ title, value, onChange, onClose }: { title: string; value: string; onChange: (v: string) => void; onClose: () => void }) {
  const m = /^(\d{1,2}):(\d{2})/.exec(value || "");
  // With no time set yet, start the wheels on the time it is now.
  const now = new Date();
  const h24 = m ? Number(m[1]) : now.getHours();
  const mins = m ? Math.min(55, Math.round(Number(m[2]) / 5) * 5) : Math.floor(now.getMinutes() / 5) * 5;
  const [hourIdx, setHourIdx] = useState(h24 % 12);
  const [minIdx, setMinIdx] = useState(mins / 5);
  const [periodIdx, setPeriodIdx] = useState(h24 >= 12 ? 1 : 0);

  const result = `${pad((hourIdx % 12) + (periodIdx ? 12 : 0))}:${MINUTES[minIdx]}`;

  return (
    <Sheet title={title} onClose={onClose}>
      <p style={{ margin: "0 0 10px", textAlign: "center", fontFamily: DISPLAY, fontSize: 30, fontWeight: 600, color: "#33291f" }}>
        {formatTimeFriendly(result)}
      </p>
      <div style={{ position: "relative", display: "flex", gap: 6, padding: "0 6px", marginBottom: 16 }}>
        <div
          aria-hidden="true"
          style={{ position: "absolute", left: 0, right: 0, top: ROW * 2, height: ROW, borderRadius: 14, background: "#eef0e3", border: "1px solid rgba(125,129,93,0.25)" }}
        />
        <Wheel items={HOURS} index={hourIdx} onIndex={setHourIdx} label="Hour" />
        <div style={{ position: "relative", zIndex: 1, alignSelf: "center", fontSize: 22, fontWeight: 800, color: "#33291f" }}>:</div>
        <Wheel items={MINUTES} index={minIdx} onIndex={setMinIdx} label="Minutes" />
        <Wheel items={PERIODS} index={periodIdx} onIndex={setPeriodIdx} label="AM or PM" />
      </div>
      <button
        type="button"
        onClick={() => {
          onChange(result);
          onClose();
        }}
        style={{ width: "100%", padding: 14, borderRadius: 999, border: "none", background: "#33291f", color: "#fbf8f2", fontFamily: SANS, fontSize: 15, fontWeight: 700, cursor: "pointer" }}
      >
        Set time
      </button>
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Date of birth                                                       */
/* ------------------------------------------------------------------ */

const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function ageOn(key: string, today = new Date()): number | null {
  const d = parseKey(key);
  if (!d) return null;
  let age = today.getFullYear() - d.getFullYear();
  if (today.getMonth() < d.getMonth() || (today.getMonth() === d.getMonth() && today.getDate() < d.getDate())) age -= 1;
  return age >= 0 && age < 120 ? age : null;
}

/** Date of birth: one tidy field that opens day / month / year wheels, and shows your age. */
export function BirthDateField({ value, onChange, label = "Date of birth" }: { value: string; onChange: (v: string) => void; label?: string }) {
  const [open, setOpen] = useState(false);
  const d = parseKey(value);
  const age = ageOn(value);
  return (
    <>
      <div style={{ position: "relative" }}>
        <button type="button" onClick={() => setOpen(true)} style={fieldBox} aria-label={`${label}: ${d ? `${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}` : "not set"}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={SAGE} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 20.5h16M5 20.5v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7M5 15.5c1.4 1 2.8 1 4 0s2.6-1 4 0 2.6 1 4 0 1.6-.6 2-.8M12 11.5V8M12 5.5c.9-.9.9-1.8 0-2.5-.9.7-.9 1.6 0 2.5Z" />
          </svg>
          <span style={{ flex: 1, color: d ? "#33291f" : "#776a5a", fontWeight: d ? 700 : 600 }}>
            {d ? `${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}` : "Choose your date of birth"}
          </span>
          {age !== null && (
            <span style={{ padding: "4px 10px", borderRadius: 999, background: "#fbeff0", color: "#a65d68", fontSize: 13, fontWeight: 800, whiteSpace: "nowrap" }}>
              Age {age}
            </span>
          )}
        </button>
      </div>
      {open && <BirthDateSheet title={label} value={value} onChange={onChange} onClose={() => setOpen(false)} />}
    </>
  );
}

function BirthDateSheet({ title, value, onChange, onClose }: { title: string; value: string; onChange: (v: string) => void; onClose: () => void }) {
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 63 }, (_, i) => String(thisYear - 78 + i)); // oldest first, ends 16 years ago
  const start = parseKey(value) ?? new Date(thisYear - 30, 0, 1);
  const [dayIdx, setDayIdx] = useState(start.getDate() - 1);
  const [monthIdx, setMonthIdx] = useState(start.getMonth());
  const [yearIdx, setYearIdx] = useState(Math.max(0, Math.min(years.length - 1, years.indexOf(String(start.getFullYear())))));
  const year = Number(years[yearIdx]);
  const daysIn = new Date(year, monthIdx + 1, 0).getDate();
  const day = Math.min(dayIdx + 1, daysIn);
  const days = Array.from({ length: daysIn }, (_, i) => String(i + 1));
  const result = `${year}-${pad(monthIdx + 1)}-${pad(day)}`;
  const age = ageOn(result);

  return (
    <Sheet title={title} onClose={onClose}>
      <p style={{ margin: "0 0 2px", textAlign: "center", fontFamily: DISPLAY, fontSize: 26, fontWeight: 600, color: "#33291f" }}>
        {day} {MONTHS_LONG[monthIdx]} {year}
      </p>
      <p style={{ margin: "0 0 12px", textAlign: "center", fontSize: 14, fontWeight: 700, color: "#a65d68" }}>{age !== null ? `Age ${age}` : " "}</p>
      <div style={{ position: "relative", display: "flex", gap: 4, padding: "0 4px", marginBottom: 16 }}>
        <div
          aria-hidden="true"
          style={{ position: "absolute", left: 0, right: 0, top: ROW * 2, height: ROW, borderRadius: 14, background: "#eef0e3", border: "1px solid rgba(125,129,93,0.25)" }}
        />
        <div style={{ flex: "0 0 22%", display: "flex" }}>
          <Wheel key={daysIn} items={days} index={day - 1} onIndex={setDayIdx} label="Day" />
        </div>
        <div style={{ flex: 1, display: "flex" }}>
          <Wheel items={MONTHS_LONG} index={monthIdx} onIndex={setMonthIdx} label="Month" />
        </div>
        <div style={{ flex: "0 0 28%", display: "flex" }}>
          <Wheel items={years} index={yearIdx} onIndex={setYearIdx} label="Year" />
        </div>
      </div>
      <button
        type="button"
        onClick={() => {
          onChange(result);
          onClose();
        }}
        style={{ width: "100%", padding: 14, borderRadius: 999, border: "none", background: "#33291f", color: "#fbf8f2", fontFamily: SANS, fontSize: 15, fontWeight: 700, cursor: "pointer" }}
      >
        Save date of birth
      </button>
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange("");
            onClose();
          }}
          style={{ display: "block", margin: "10px auto 0", padding: 6, border: "none", background: "none", color: "#9a4a55", fontFamily: SANS, fontSize: 14, fontWeight: 700, cursor: "pointer" }}
        >
          Clear
        </button>
      )}
    </Sheet>
  );
}

/* ------------------------------------------------------------------ */
/* Choose from a list                                                  */
/* ------------------------------------------------------------------ */

export type SelectOption = string | { value: string; label: string };

/** A field that opens a slide-up list, matching the app's date and time pickers. */
export function SelectField({
  id,
  value,
  onChange,
  options,
  label,
  placeholder = "Choose",
  allowClear = false,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  label: string;
  placeholder?: string;
  /** Offer a "None" row to empty the choice. */
  allowClear?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const items = options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  const current = items.find((o) => o.value === value);
  return (
    <>
      <button id={id} type="button" onClick={() => setOpen(true)} style={fieldBox} aria-haspopup="dialog" aria-label={`${label}: ${current ? current.label : "not chosen"}`}>
        <span style={{ flex: 1, minWidth: 0, color: current ? "#33291f" : "#776a5a", fontWeight: current ? 700 : 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {current ? current.label : placeholder}
        </span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={SAGE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && (
        <SelectSheet
          title={label}
          items={items}
          value={value}
          allowClear={allowClear}
          onPick={(v) => {
            onChange(v);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function SelectSheet({
  title,
  items,
  value,
  allowClear,
  onPick,
  onClose,
}: {
  title: string;
  items: { value: string; label: string }[];
  value: string;
  allowClear: boolean;
  onPick: (v: string) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const showSearch = items.length > 12;
  const list = q.trim() ? items.filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase())) : items;
  const selectedRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "center" });
  }, []);
  const row = (v: string, text: string, muted = false) => {
    const on = v === value;
    return (
      <button
        key={v || "__none"}
        ref={on ? selectedRef : undefined}
        type="button"
        role="option"
        aria-selected={on}
        onClick={() => onPick(v)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          width: "100%",
          minHeight: 48,
          padding: "10px 14px",
          border: "none",
          borderRadius: 14,
          background: on ? "#eef0e3" : "transparent",
          color: muted ? "#776a5a" : "#33291f",
          fontFamily: SANS,
          fontSize: 15.5,
          fontWeight: on ? 800 : 600,
          textAlign: "left",
          cursor: "pointer",
        }}
      >
        <span style={{ flex: 1 }}>{text}</span>
        {on && (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={SAGE} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        )}
      </button>
    );
  };
  return (
    <Sheet title={title} onClose={onClose}>
      {showSearch && (
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search"
          aria-label={`Search ${title.toLowerCase()}`}
          style={{ ...fieldBox, cursor: "text", marginBottom: 10, fontSize: 16 }}
        />
      )}
      <div role="listbox" aria-label={title} style={{ display: "grid", gap: 2, paddingBottom: 4 }}>
        {allowClear && !q && row("", "None", true)}
        {list.map((o) => row(o.value, o.label))}
        {list.length === 0 && <p style={{ margin: "12px 4px", fontFamily: SANS, fontSize: 14, color: "#776a5a" }}>Nothing matches “{q}”.</p>}
      </div>
    </Sheet>
  );
}
