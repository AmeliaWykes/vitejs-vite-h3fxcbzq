import BbtTrendChart, { type BbtLog } from "./BbtChart";

/** Basal body temperature on the home page, shown once at least one reading has been saved. */

function readLogs(): Record<string, BbtLog> {
  try {
    const v = JSON.parse(localStorage.getItem("ivf-cycle-logs") || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

function readings(logs: Record<string, BbtLog>) {
  return Object.entries(logs)
    .filter(([, l]) => l && typeof l.bbt === "string" && Number.isFinite(Number(l.bbt.trim().replace(",", "."))))
    .sort(([a], [b]) => a.localeCompare(b));
}

export function hasBbtReadings(): boolean {
  return readings(readLogs()).length > 0;
}

export default function HomeBbtCard({ onOpenCalendar }: { onOpenCalendar: () => void }) {
  const logs = readLogs();
  const list = readings(logs);
  if (!list.length) return null;
  const [lastDate, last] = list[list.length - 1];
  const unit = last.bbtUnit === "F" ? "F" : "C";
  const lastNice = new Date(`${lastDate}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

  return (
    <div
      style={{
        padding: "16px 14px 14px",
        border: "1px solid rgba(125,129,93,0.16)",
        borderRadius: 24,
        background: "rgba(255,253,249,0.85)",
        boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
      }}
    >
      <p style={{ margin: "0 4px", fontSize: 14, color: "#6f6457" }}>
        Last reading: <strong style={{ color: "#33291f" }}>{last.bbt}°{unit}</strong> on {lastNice}
      </p>
      <div style={{ marginTop: -6 }}>
        <BbtTrendChart dailyLogs={logs} unit={unit} />
      </div>
      <button
        type="button"
        onClick={onOpenCalendar}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          minHeight: 44,
          marginTop: 12,
          border: "1px solid rgba(125,129,93,0.3)",
          borderRadius: 999,
          background: "#fffdf9",
          font: "inherit",
          fontSize: 15,
          fontWeight: 700,
          color: "#5f6544",
          cursor: "pointer",
        }}
      >
        Add today's temperature
      </button>
    </div>
  );
}
