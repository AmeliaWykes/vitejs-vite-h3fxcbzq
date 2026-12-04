import { bbtShifts, ovulationEstimates, readCycleLogs } from "../lib/ovulation";
/** Small drawn icons for daily log entries, shared by the calendar and the home page. */

export function MiniHeart({ size = 9 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21s-8-5-8-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8C20 16 12 21 12 21z" fill="#e58aa3" />
    </svg>
  );
}

export function MiniDrop({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5c3.6 4.6 6.5 8.4 6.5 12A6.5 6.5 0 0 1 5.5 14.5C5.5 10.9 8.4 7.1 12 2.5z" fill="#d77b8f" />
      <ellipse cx="9.6" cy="14" rx="1.6" ry="2.4" fill="#f6d3dc" />
    </svg>
  );
}

export function MiniShield({ size = 9 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5 4 5.5v6c0 5 3.4 8.7 8 10 4.6-1.3 8-5 8-10v-6z" fill="#8fa9c4" />
      <path d="M8.5 12l2.4 2.4 4.6-4.6" fill="none" stroke="#fffdf9" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MiniTest({ result, color, size = 9 }: { result: 'Positive' | 'Negative'; color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill={color} />
      <path d={result === 'Positive' ? 'M12 7v10M7 12h10' : 'M7 12h10'} stroke="#fffdf9" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** A small green dot: symptoms were logged. */
export function MiniSymptom({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="6" fill="#7d815d" />
    </svg>
  );
}

/** A small injection: medication on this day. */
export function MiniSyringe({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <g transform="rotate(45 12 12)">
        <rect x="8.5" y="5" width="7" height="11" rx="1.4" fill="#e3e8d3" stroke="#6c7150" strokeWidth="1.8" />
        <path d="M8.5 11h7" stroke="#6c7150" strokeWidth="1.4" />
        <rect x="8.5" y="11" width="7" height="5" fill="#a9b47a" />
        <path d="M12 5V2M9 2h6" stroke="#6c7150" strokeWidth="2" strokeLinecap="round" />
        <path d="M12 16v6" stroke="#6c7150" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** A small calendar: an appointment on this day. */
export function MiniCalendar({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="16.5" rx="3" fill="#fffdf9" stroke="#c98fa0" strokeWidth="2" />
      <path d="M3 7.5a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3V10H3z" fill="#c98fa0" />
      <path d="M8 2.5v4M16 2.5v4" stroke="#a65d68" strokeWidth="2" strokeLinecap="round" />
      <rect x="7" y="13" width="4" height="4" rx="1" fill="#c98fa0" />
    </svg>
  );
}

/** A small capsule: supplements were logged. */
export function MiniSupplement({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <g transform="rotate(-40 12 12)">
        <rect x="3" y="8" width="18" height="8" rx="4" fill="#cfe0d8" stroke="#6f9a88" strokeWidth="1.6" />
        <path d="M12 8h5a4 4 0 0 1 0 8h-5z" fill="#6f9a88" />
      </g>
    </svg>
  );
}

/** Two small blue drops: cervical mucus was logged. */
export function MiniMucus({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 3.5c2.2 2.8 4 5.2 4 7.4a4 4 0 0 1-8 0c0-2.2 1.8-4.6 4-7.4z" fill="#7fb3c9" />
      <path d="M16.5 9c2 2.5 3.5 4.6 3.5 6.5a3.5 3.5 0 0 1-7 0c0-1.9 1.5-4 3.5-6.5z" fill="#a9cfdd" />
    </svg>
  );
}

/** A small upward arrow: a sustained temperature rise was confirmed on this day. */
export function MiniRise({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#e7a98f" />
      <path d="M12 18V7M7.5 11.5 12 7l4.5 4.5" fill="none" stroke="#fffdf9" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Days where a temperature rise is confirmed (three readings in a row above the six before). */
export function bbtRiseDates(logs: Record<string, { bbt?: string; bbtUnit?: string } | undefined>): Set<string> {
  return new Set(bbtShifts(logs).map((s) => s.confirmed));
}

const DROP_PATH = "M12 1.2C12 1.2 22 12.6 22 19a10 10 0 0 1-20 0C2 12.6 12 1.2 12 1.2z";

/** A small pink teardrop, matching the shape behind period dates. */
export function MiniPeriodDay({ size = 12 }: { size?: number }) {
  return (
    <svg width={size * 0.8} height={size} viewBox="0 0 24 30" aria-hidden="true">
      <path d={DROP_PATH} fill="#f7d9e1" stroke="#d77b8f" strokeWidth="1.8" />
    </svg>
  );
}

/** The teardrop drawn behind a period date's number. Place inside a position: relative box. */
export function PeriodDropBehind({ today = false, width = 30 }: { today?: boolean; width?: number }) {
  const height = width * 1.25;
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 24 30"
      aria-hidden="true"
      style={{ position: "absolute", left: "50%", bottom: 0, transform: "translateX(-50%)", zIndex: 0, pointerEvents: "none" }}
    >
      <path d={DROP_PATH} fill={today ? "#7d815d" : "#f7d9e1"} stroke="#d77b8f" strokeWidth={today ? 2.6 : 1.6} />
    </svg>
  );
}

/** The soft blue circle drawn behind the likely ovulation date. Place inside a position: relative box. */
export function OvulationCircleBehind({ size = 24 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        width: size,
        height: size,
        transform: "translate(-50%, -50%)",
        borderRadius: "50%",
        background: "#d6e3f0",
        boxShadow: "inset 0 0 0 1.5px #8fa9c4",
        zIndex: 0,
        pointerEvents: "none",
      }}
    />
  );
}

/** A soft blue circle, matching the highlight behind the likely ovulation date. */
export function MiniOvulation({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#d6e3f0" stroke="#8fa9c4" strokeWidth="1.5" />
    </svg>
  );
}

/** Days ovulation most likely happened, from LH tests and temperature. */
export function readOvulationDates(): Set<string> {
  const today = new Date();
  const key = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  return new Set(ovulationEstimates(readCycleLogs(), key).map((e) => e.date));
}

export function readBbtRiseDates(): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem("ivf-cycle-logs") || "{}");
    return raw && typeof raw === "object" ? bbtRiseDates(raw) : new Set();
  } catch {
    return new Set();
  }
}

/** Which of the newer log types have something on this day. */
export function readSymptomDates(): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem("ivf-symptom-logs") || "[]");
    return new Set(Array.isArray(raw) ? raw.map((l: { date?: unknown }) => (typeof l?.date === "string" ? l.date : "")).filter(Boolean) : []);
  } catch {
    return new Set();
  }
}

/** A soft two-tone capsule, for medication. */
export function CapsuleArt({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <g transform="rotate(-40 16 16)">
        <rect x="5" y="11" width="22" height="10" rx="5" fill="#fffdf9" stroke="#8f9b5d" strokeWidth="1.4" />
        <path d="M16 11h6a5 5 0 0 1 0 10h-6z" fill="#a4a883" />
        <rect x="8" y="13.2" width="5" height="1.6" rx="0.8" fill="#e7ead9" />
      </g>
      <path d="M26.5 4.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" fill="#c99a74" />
    </svg>
  );
}

/** A little calendar page with a heart, for appointments. */
export function CalendarHeartArt({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="5" y="7" width="22" height="20" rx="4.5" fill="#fffdf9" stroke="#c98fa0" strokeWidth="1.4" />
      <path d="M5 11.5a4.5 4.5 0 0 1 4.5-4.5h13a4.5 4.5 0 0 1 4.5 4.5V13H5z" fill="#e3b9c3" />
      <rect x="10" y="4.5" width="2.4" height="5" rx="1.2" fill="#b9788a" />
      <rect x="19.6" y="4.5" width="2.4" height="5" rx="1.2" fill="#b9788a" />
      <path d="M16 23.5s-4-2.5-4-5.4a2.2 2.2 0 0 1 4-1.3 2.2 2.2 0 0 1 4 1.3c0 2.9-4 5.4-4 5.4z" fill="#d77b8f" />
    </svg>
  );
}
