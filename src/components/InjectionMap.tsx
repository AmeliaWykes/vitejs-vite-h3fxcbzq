import { useEffect, useState, type CSSProperties } from "react";
import {
  INJECTION_SITES,
  SITES_EVENT,
  daysSinceUsed,
  describeDay,
  loadSiteLog,
  logInjectionSite,
  removeLastSite,
  siteLabel,
  suggestedSite,
  type SiteLogEntry,
} from "../lib/injectionSites";

/**
 * A simple body map for rotating injection sites. Drawn as if you're looking down at
 * yourself, so your left is on the left of the screen. Spots are coloured by how
 * recently they were used, and the best next spot is ringed.
 */

const ZONES: Record<string, { cx: number; cy: number; rx: number; ry: number }> = {
  "stomach-upper-left": { cx: 82, cy: 62, rx: 22, ry: 15 },
  "stomach-upper-right": { cx: 148, cy: 62, rx: 22, ry: 15 },
  "stomach-lower-left": { cx: 82, cy: 104, rx: 22, ry: 15 },
  "stomach-lower-right": { cx: 148, cy: 104, rx: 22, ry: 15 },
  "thigh-left": { cx: 76, cy: 206, rx: 20, ry: 34 },
  "thigh-right": { cx: 154, cy: 206, rx: 20, ry: 34 },
  "bottom-left": { cx: 280, cy: 96, rx: 20, ry: 17 },
  "bottom-right": { cx: 332, cy: 96, rx: 20, ry: 17 },
};

function tone(days: number | undefined): { fill: string; ink: string } {
  if (days === undefined || days >= 4) return { fill: "#dfe6cf", ink: "#4f5a35" };
  if (days === 0) return { fill: "#c96f86", ink: "#fff" };
  if (days === 1) return { fill: "#e3a3b2", ink: "#5a2f3a" };
  return { fill: "#f1cdd5", ink: "#6b3c48" };
}

function useSiteLog(): SiteLogEntry[] {
  const [log, setLog] = useState<SiteLogEntry[]>(loadSiteLog);
  useEffect(() => {
    const refresh = () => setLog(loadSiteLog());
    window.addEventListener(SITES_EVENT, refresh);
    window.addEventListener("ivf-sync-changed", refresh);
    return () => {
      window.removeEventListener(SITES_EVENT, refresh);
      window.removeEventListener("ivf-sync-changed", refresh);
    };
  }, []);
  return log;
}

function BodyMap({ log, onPick, showBack }: { log: SiteLogEntry[]; onPick: (id: string) => void; showBack: boolean }) {
  const days = daysSinceUsed(log);
  const next = suggestedSite(log);
  const sites = INJECTION_SITES.filter((s) => showBack || s.area !== "bottom");
  return (
    <svg viewBox={showBack ? "0 0 372 290" : "0 0 230 290"} style={{ width: "100%", maxWidth: showBack ? 420 : 260, display: "block", margin: "0 auto" }} role="group" aria-label="Body map of injection sites">
      {/* Front: tummy and legs, as you look down at yourself */}
      <g fill="#fbf6ee" stroke="#d8c9b2" strokeWidth="2.5" strokeLinejoin="round">
        <path d="M44 18 C 40 60, 40 110, 46 150 L 58 280 L 104 280 L 113 170 L 117 170 L 126 280 L 172 280 L 184 150 C 190 110, 190 60, 186 18 Z" />
      </g>
      <path d="M44 18 L 186 18" stroke="#e6dccb" strokeWidth="2" strokeDasharray="4 5" />
      <circle cx="115" cy="83" r="17" fill="none" stroke="#c9b9a2" strokeWidth="1.5" strokeDasharray="3 4" />
      <circle cx="115" cy="83" r="3" fill="#c9b9a2" />
      <text x="115" y="12" textAnchor="middle" fontSize="11" fontWeight="700" fill="#8a7a68">FRONT</text>
      <text x="30" y="90" textAnchor="middle" fontSize="11" fontWeight="800" fill="#8a7a68">L</text>
      <text x="200" y="90" textAnchor="middle" fontSize="11" fontWeight="800" fill="#8a7a68">R</text>

      {showBack && (
        <>
          <text x="306" y="12" textAnchor="middle" fontSize="11" fontWeight="700" fill="#8a7a68">BACK</text>
          <path d="M248 22 C 246 60, 248 110, 256 140 L 356 140 C 364 110, 366 60, 364 22 Z" fill="#fbf6ee" stroke="#d8c9b2" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M306 70 L 306 140" stroke="#e0d3bf" strokeWidth="2" />
          <text x="306" y="162" textAnchor="middle" fontSize="10.5" fill="#8a7a68">Upper outer</text>
          <text x="306" y="175" textAnchor="middle" fontSize="10.5" fill="#8a7a68">part of each side</text>
        </>
      )}

      {sites.map((s) => {
        const z = ZONES[s.id];
        const t = tone(days[s.id]);
        const isNext = next?.id === s.id;
        const d = days[s.id];
        const status = d === undefined ? "not used yet" : d === 0 ? "used today" : d === 1 ? "used yesterday" : `used ${d} days ago`;
        return (
          <g
            key={s.id}
            role="button"
            tabIndex={0}
            aria-label={`${s.label}, ${status}${isNext ? ", suggested next" : ""}`}
            onClick={() => onPick(s.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onPick(s.id);
              }
            }}
            style={{ cursor: "pointer", outline: "none" }}
          >
            {isNext && <ellipse cx={z.cx} cy={z.cy} rx={z.rx + 6} ry={z.ry + 6} fill="none" stroke="#6c7150" strokeWidth="2.5" strokeDasharray="5 4" />}
            <ellipse cx={z.cx} cy={z.cy} rx={z.rx} ry={z.ry} fill={t.fill} stroke="rgba(51,41,31,0.12)" strokeWidth="1.5" />
            {isNext && (
              <text x={z.cx} y={z.cy + 4} textAnchor="middle" fontSize="10.5" fontWeight="800" fill={t.ink}>
                Next
              </text>
            )}
            {!isNext && d !== undefined && d < 4 && (
              <text x={z.cx} y={z.cy + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill={t.ink}>
                {d === 0 ? "Today" : `${d}d`}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function Legend() {
  const items = [
    { c: "#c96f86", t: "Today" },
    { c: "#e3a3b2", t: "Yesterday" },
    { c: "#f1cdd5", t: "2 to 3 days" },
    { c: "#dfe6cf", t: "Rested" },
  ];
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "6px 14px", margin: "8px 0 0" }}>
      {items.map((i) => (
        <span key={i.t} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "#6f6457" }}>
          <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: "50%", background: i.c }} />
          {i.t}
        </span>
      ))}
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "#6f6457" }}>
        <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: "50%", border: "2px dashed #6c7150" }} />
        Best next spot
      </span>
    </div>
  );
}

const linkButton: CSSProperties = {
  border: "none",
  background: "none",
  padding: "8px 4px",
  fontFamily: "inherit",
  fontSize: 14,
  fontWeight: 700,
  color: "#9a5560",
  cursor: "pointer",
};

/** The four everyday spots, as simple buttons. Tummy means the lower tummy, either side of the belly button. */
export const QUICK_SITES = [
  { id: "stomach-lower-left", label: "Tummy left" },
  { id: "stomach-lower-right", label: "Tummy right" },
  { id: "thigh-left", label: "Thigh left" },
  { id: "thigh-right", label: "Thigh right" },
] as const;

export const quickName = (id: string) => QUICK_SITES.find((q) => q.id === id)?.label ?? siteLabel(id);

/** The quick spot that has rested longest (never-used first), never the one used last time. */
export function suggestedQuickSite(log: SiteLogEntry[]) {
  const last = log[log.length - 1]?.siteId;
  const lastIndex: Record<string, number> = {};
  log.forEach((e, i) => (lastIndex[e.siteId] = i));
  return [...QUICK_SITES].filter((q) => q.id !== last).sort((a, b) => (lastIndex[a.id] ?? -1) - (lastIndex[b.id] ?? -1))[0];
}

/** One line for the Medication page: where you went last and where to go next. */
export function lastAndNext(log: SiteLogEntry[]) {
  const last = log[log.length - 1];
  return {
    last: last ? `${quickName(last.siteId)}, ${describeDay(last.dateKey)}` : "",
    next: suggestedQuickSite(log).label,
  };
}

/** Shown under an injection after you tick it: four quick buttons. */
export function InjectionSitePicker({ medication, onDone, onOpenTips }: { medication: string; onDone: () => void; onOpenTips?: () => void }) {
  const log = useSiteLog();
  const next = suggestedQuickSite(log);
  const { last } = lastAndNext(log);
  return (
    <div className="med-site">
      <p className="med-site__q">Where did you inject?</p>
      {last && <p className="med-site__last">Last time: {last}</p>}
      <div className="med-site__options">
        {QUICK_SITES.map((q) => (
          <button
            key={q.id}
            type="button"
            className={`med-site__option${q.id === next.id ? " is-suggested" : ""}`}
            onClick={() => {
              logInjectionSite(q.id, medication);
              onDone();
            }}
          >
            {q.label}
            {q.id === next.id && <span>Try this one</span>}
          </button>
        ))}
      </div>
      <div className="med-site__foot">
        <button type="button" onClick={onDone}>Skip</button>
        {onOpenTips && <button type="button" onClick={onOpenTips}>Injection tips ›</button>}
      </div>
    </div>
  );
}

/** The full card: map, recent history and gentle rotation tips. */
export default function InjectionMap({ title = "Injection sites", medication }: { title?: string; medication?: string }) {
  const log = useSiteLog();
  const [showBack, setShowBack] = useState(() => log.some((e) => e.siteId.startsWith("bottom")));
  const [justLogged, setJustLogged] = useState<string | null>(null);
  const next = suggestedSite(log);
  const recent = [...log].reverse().slice(0, 6);

  return (
    <section
      aria-labelledby="injection-map-title"
      style={{ borderRadius: 24, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.16)", padding: 18, boxShadow: "0 10px 24px -22px rgba(51,41,31,0.5)", margin: "20px 0" }}
    >
      <h2 id="injection-map-title" style={{ margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.35rem", color: "#33291f" }}>
        {title}
      </h2>
      <p style={{ margin: "4px 0 12px", fontSize: 14, lineHeight: 1.5, color: "#6f6457" }}>
        Moving your injections around helps with bruising and soreness. Tap a spot to log it.
        {next && log.length > 0 && <> Next time, try your <strong style={{ color: "#4f5a35" }}>{next.label.toLowerCase()}</strong>.</>}
      </p>

      <BodyMap
        log={log}
        showBack={showBack}
        onPick={(id) => {
          logInjectionSite(id, medication);
          setJustLogged(id);
        }}
      />
      <Legend />
      <p style={{ margin: "8px 0 0", textAlign: "center", fontSize: 12.5, color: "#8a7a68" }}>
        Drawn as you look down at yourself. Keep about 5cm (2 inches) away from your belly button.
      </p>

      {justLogged && (
        <div role="status" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 12, padding: "8px 12px", borderRadius: 14, background: "#eef0e3", fontSize: 14, color: "#4f5a35" }}>
          <span>✓ Logged {siteLabel(justLogged).toLowerCase()}</span>
          <button
            type="button"
            style={{ ...linkButton, color: "#4f5a35" }}
            onClick={() => {
              removeLastSite();
              setJustLogged(null);
            }}
          >
            Undo
          </button>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "center", marginTop: 4 }}>
        <button type="button" style={linkButton} onClick={() => setShowBack((v) => !v)}>
          {showBack ? "Hide the back view" : "Injecting into your bottom? Show the back view"}
        </button>
      </div>
      {showBack && (
        <p style={{ margin: "0 0 4px", fontSize: 13, lineHeight: 1.5, color: "#6f6457" }}>
          Injections into the muscle (like some progesterone) usually go in the upper, outer part of the bottom. Your nurse will show you or your partner exactly where.
        </p>
      )}

      {recent.length > 0 && (
        <>
          <h3 style={{ margin: "14px 0 4px", fontSize: 13, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: "#7d815d" }}>Recent</h3>
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {recent.map((e, i) => (
              <li key={`${e.dateKey}-${e.time}-${i}`} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "7px 0", borderTop: i ? "1px solid rgba(125,129,93,0.12)" : "none", fontSize: 14, color: "#4a3f33" }}>
                <span>
                  {siteLabel(e.siteId)}
                  {e.medication && <span style={{ color: "#8a7a68" }}> · {e.medication.replace(/\s*\(.*\)$/, "")}</span>}
                </span>
                <span style={{ color: "#8a7a68", whiteSpace: "nowrap" }}>
                  {describeDay(e.dateKey).replace(/^on /, "")}
                  {e.time ? `, ${e.time}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
