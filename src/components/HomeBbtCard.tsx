import type { BbtLog } from "./BbtChart";

/**
 * Basal body temperature on the home page, shown once at least one reading has been saved.
 * A small tappable card with a mini chart of the last 10 readings; the full chart is on the calendar.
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

type Reading = { date: string; value: number };

const shortDate = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** A small chart: thin line, a dot for every reading, the highest and lowest values and the date range. */
function MiniChart({ points, unit }: { points: Reading[]; unit: string }) {
  const W = 320;
  const H = 82;
  const pad = { l: 38, r: 8, t: 8, b: 18 };
  const values = points.map((p) => p.value);
  const max = Math.max(...values);
  const min = Math.min(...values);
  let lo = min;
  let hi = max;
  if (hi - lo < 0.3) {
    lo -= 0.15;
    hi += 0.15;
  }
  const x = (i: number) => (points.length === 1 ? (pad.l + W - pad.r) / 2 : pad.l + (i * (W - pad.l - pad.r)) / (points.length - 1));
  const y = (v: number) => pad.t + ((hi - v) * (H - pad.t - pad.b)) / (hi - lo);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(" ");
  const last = points.length - 1;
  const fmt = (v: number) => (unit === "F" ? v.toFixed(1) : v.toFixed(2).replace(/0$/, ""));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" aria-hidden="true" style={{ display: "block", marginTop: 8 }}>
      <line x1={pad.l} x2={W - pad.r} y1={y(max)} y2={y(max)} stroke="#eadfd2" strokeWidth="1" strokeDasharray="2 3" />
      <line x1={pad.l} x2={W - pad.r} y1={y(min)} y2={y(min)} stroke="#eadfd2" strokeWidth="1" strokeDasharray="2 3" />
      <text x={pad.l - 5} y={y(max) + 3.5} fontSize="11" fill="#8a7d6c" textAnchor="end">{fmt(max)}°</text>
      {max !== min && <text x={pad.l - 5} y={y(min) + 3.5} fontSize="11" fill="#8a7d6c" textAnchor="end">{fmt(min)}°</text>}
      {points.length > 1 && <path d={line} fill="none" stroke="#c97b5d" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />}
      {points.map((p, i) => (
        <circle key={p.date} cx={x(i)} cy={y(p.value)} r={i === last ? 3.5 : 2.5} fill={i === last ? "#c97b5d" : "#fffdf9"} stroke="#c97b5d" strokeWidth="1.3" />
      ))}
      <text x={pad.l} y={H - 3} fontSize="11" fill="#8a7d6c">{shortDate(points[0].date)}</text>
      {points.length > 1 && <text x={W - pad.r} y={H - 3} fontSize="11" fill="#8a7d6c" textAnchor="end">{shortDate(points[last].date)}</text>}
    </svg>
  );
}

export default function HomeBbtCard({ onOpenCalendar }: { onOpenCalendar: () => void }) {
  const list = readings(readLogs());
  if (!list.length) return null;
  const [lastDate, last] = list[list.length - 1];
  const unit = last.bbtUnit === "F" ? "F" : "C";
  const recent = list.slice(-10).map(([date, l]) => ({ date, value: toNum(l.bbt as string) }));
  const lastNice = new Date(`${lastDate}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

  return (
    <button
      type="button"
      onClick={onOpenCalendar}
      aria-label={`Temperature: last reading ${last.bbt} degrees ${unit === "C" ? "Celsius" : "Fahrenheit"} on ${lastNice}. Open the full chart and add today's reading.`}
      style={{
        display: "block",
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
      <span style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
        <span style={{ minWidth: 0 }}>
          <span style={{ fontFamily: '"DM Serif Text", Georgia, serif', fontSize: 22, lineHeight: 1.1 }}>
            {last.bbt}°{unit}
          </span>
          <span style={{ marginLeft: 8, fontSize: 12.5, color: "#6f6457" }}>{lastNice}</span>
        </span>
        <span style={{ flexShrink: 0, fontSize: 12.5, fontWeight: 700, color: "#6c7150" }}>Add today →</span>
      </span>
      <MiniChart points={recent} unit={unit} />
    </button>
  );
}
