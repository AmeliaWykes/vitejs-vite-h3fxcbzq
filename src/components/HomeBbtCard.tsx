import type { BbtLog } from "./BbtChart";
import { MiniOvulation } from "./LogIcons";
import { niceDay, ovulationEstimates, shiftDay } from "../lib/ovulation";

/**
 * Basal body temperature on the home page, shown once at least one reading has been saved.
 * A small tappable card with a mini line of the last 10 readings, a dot for each; the full chart is on the calendar.
 */

function readLogs(): Record<string, BbtLog> {
  try {
    const v = JSON.parse(localStorage.getItem("ivf-cycle-logs") || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

const toNum = (s: string) => Number(s.trim().replace(",", "."));

function readings(logs: Record<string, BbtLog>) {
  return Object.entries(logs)
    .filter(([, l]) => l && typeof l.bbt === "string" && l.bbt.trim() !== "" && Number.isFinite(toNum(l.bbt)))
    .sort(([a], [b]) => a.localeCompare(b));
}

export function hasBbtReadings(): boolean {
  return readings(readLogs()).length > 0;
}

function Sparkline({ values }: { values: number[] }) {
  const W = 120;
  const H = 44;
  const pad = 5;
  let lo = Math.min(...values);
  let hi = Math.max(...values);
  if (hi - lo < 0.3) {
    lo -= 0.15;
    hi += 0.15;
  }
  const x = (i: number) => (values.length === 1 ? W / 2 : pad + (i * (W - pad * 2)) / (values.length - 1));
  const y = (v: number) => pad + ((hi - v) * (H - pad * 2)) / (hi - lo);
  const line = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const area = values.length > 1 ? `${line} L${x(values.length - 1).toFixed(1)} ${H} L${x(0).toFixed(1)} ${H} Z` : "";
  const last = values.length - 1;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true" style={{ display: "block", flexShrink: 0 }}>
      <defs>
        <linearGradient id="bbt-spark-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e7a98f" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#e7a98f" stopOpacity="0" />
        </linearGradient>
      </defs>
      {area && <path d={area} fill="url(#bbt-spark-fill)" />}
      {values.length > 1 && <path d={line} fill="none" stroke="#c97b5d" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />}
      {values.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r={i === last ? 3.5 : 2.2} fill={i === last ? "#c97b5d" : "#fffdf9"} stroke="#c97b5d" strokeWidth={i === last ? 1.5 : 1.2} />
      ))}
    </svg>
  );
}

export default function HomeBbtCard({ onOpenCalendar }: { onOpenCalendar: () => void }) {
  const list = readings(readLogs());
  if (!list.length) return null;
  const [lastDate, last] = list[list.length - 1];
  const unit = last.bbtUnit === "F" ? "F" : "C";
  const recent = list.slice(-10).map(([, l]) => toNum(l.bbt as string));
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const ovulation = ovulationEstimates(readLogs(), today)
    .filter((o) => o.date >= shiftDay(today, -40))
    .pop();
  const lastNice = new Date(`${lastDate}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

  return (
    <button
      type="button"
      onClick={onOpenCalendar}
      aria-label={`Temperature: last reading ${last.bbt} degrees ${unit === "C" ? "Celsius" : "Fahrenheit"} on ${lastNice}. Open the full chart and add today's reading.`}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        width: "100%",
        padding: "12px 14px",
        border: "1px solid rgba(125,129,93,0.16)",
        borderRadius: 20,
        background: "rgba(255,253,249,0.85)",
        boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
        font: "inherit",
        textAlign: "left",
        color: "#33291f",
        cursor: "pointer",
      }}
    >
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontFamily: '"DM Serif Text", Georgia, serif', fontSize: 22, lineHeight: 1.1 }}>
          {last.bbt}°{unit}
        </span>
        <span style={{ display: "block", marginTop: 3, fontSize: 12.5, color: "#6f6457" }}>Last reading, {lastNice}</span>
        {ovulation && (
          <span style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 4, fontSize: 12.5, fontWeight: 700, color: "#4f6f8f" }}>
            <MiniOvulation size={12} /> Likely ovulation {niceDay(ovulation.date)}
          </span>
        )}
        <span style={{ display: "block", marginTop: 4, fontSize: 12.5, fontWeight: 700, color: "#6c7150" }}>See chart or add today →</span>
      </span>
      <Sparkline values={recent} />
    </button>
  );
}
