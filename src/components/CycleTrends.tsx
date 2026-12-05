import { Icon } from "./Icon";
import { useState } from "react";
import { CollapsibleCard } from "./CollapsibleCard";
import { readDayHealth } from "./HealthExtras";
import { readAppointments } from "./HomeAppointmentSummary";
import { addDays, niceDate, todayKey } from "../lib/treatmentDates";

/**
 * Sleep, water, mood and symptoms laid out day by day, with clinic appointments marked,
 * so patterns across treatment are easy to spot (and to show the clinic).
 */

const MOODS: Record<string, { colour: string; label: string; score: number }> = {
  Good: { colour: "#7d9a5a", label: "Good", score: 5 },
  Calm: { colour: "#a9b88a", label: "Calm", score: 4 },
  Okay: { colour: "#e0c48f", label: "Okay", score: 3 },
  Low: { colour: "#9fb2c4", label: "Low", score: 2 },
  Struggling: { colour: "#d58e9c", label: "Hard day", score: 1 },
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "null");
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

interface Day {
  key: string;
  mood?: string;
  sleep?: number;
  water: number;
  symptoms: number;
  appts: string[];
}

function buildDays(span: number): Day[] {
  const today = todayKey();
  const logs = readJson<Record<string, { mood?: string }>>("ivf-cycle-logs", {});
  const sym = readJson<{ date: string }[]>("ivf-symptom-logs", []);
  const symCount: Record<string, number> = {};
  (Array.isArray(sym) ? sym : []).forEach((s) => s && typeof s.date === "string" && (symCount[s.date] = (symCount[s.date] ?? 0) + 1));
  const appts = readAppointments();
  return Array.from({ length: span }, (_, i) => {
    const key = addDays(today, i - span + 1);
    const h = readDayHealth(key);
    return {
      key,
      mood: logs[key]?.mood,
      sleep: h.sleep?.hours,
      water: h.water,
      symptoms: symCount[key] ?? 0,
      appts: appts.filter((a) => a.date === key).map((a) => a.type),
    };
  });
}

const W = 340;
const LEFT = 58;
const ROW = { appt: 14, mood: 40, sleep: 82, water: 124, sym: 160, axis: 184 };

export default function CycleTrends() {
  const [span, setSpan] = useState<14 | 28>(14);
  const days = buildDays(span);
  const col = (W - LEFT - 4) / span;
  const x = (i: number) => LEFT + col * i + col / 2;

  const slept = days.filter((d) => d.sleep);
  const avgSleep = slept.length ? slept.reduce((n, d) => n + (d.sleep ?? 0), 0) / slept.length : null;
  const drank = days.filter((d) => d.water);
  const avgWater = drank.length ? drank.reduce((n, d) => n + d.water, 0) / drank.length : null;
  const moodDays = days.filter((d) => d.mood && MOODS[d.mood]);
  const lowDays = moodDays.filter((d) => MOODS[d.mood!].score <= 2).length;
  const symDays = days.filter((d) => d.symptoms).length;
  const apptDays = days.filter((d) => d.appts.length);
  const anything = slept.length || drank.length || moodDays.length || symDays;

  const lines: string[] = [];
  if (avgSleep !== null) lines.push(`You slept ${avgSleep.toFixed(1)} hours a night on average.`);
  if (avgWater !== null) lines.push(`You drank about ${Math.round(avgWater)} glasses of water on the days you logged it.`);
  if (moodDays.length) lines.push(lowDays ? `${lowDays} of the ${moodDays.length} days you logged your mood were low or hard.` : `None of the days you logged your mood were low.`);
  if (symDays) lines.push(`You logged symptoms on ${symDays} day${symDays === 1 ? "" : "s"}.`);

  return (
    <CollapsibleCard
      id="trends-title"
      title="Trends"
      icon="📈"
      storageKey="ui-cal-trends-open"
      summary={anything ? `Sleep, water, mood and symptoms over ${span} days` : "Builds up as you use your daily log"}
    >
      <div style={{ display: "flex", gap: 6, marginTop: 12 }} role="group" aria-label="How many days">
        {([14, 28] as const).map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={span === n}
            onClick={() => setSpan(n)}
            style={{ minHeight: 36, padding: "0 14px", borderRadius: 999, border: "1px solid rgba(125,129,93,0.3)", background: span === n ? "#33291f" : "#fffdf9", color: span === n ? "#fbf8f2" : "#4a3f33", font: "inherit", fontSize: 13.5, fontWeight: 700, cursor: "pointer" }}
          >
            {n} days
          </button>
        ))}
      </div>

      {!anything ? (
        <p style={{ margin: "12px 0 0", fontSize: 14, lineHeight: 1.55, color: "#6f6457" }}>
          Log your mood, sleep, water or symptoms in the daily log and your trends will appear here.
        </p>
      ) : (
        <>
          <svg viewBox={`0 0 ${W} 196`} width="100%" role="img" aria-label={`Trends for the last ${span} days. ${lines.join(" ")}`} style={{ display: "block", marginTop: 12, fontFamily: '"DM Sans", sans-serif' }}>
            {[
              ["Visits", ROW.appt],
              ["Mood", ROW.mood],
              ["Sleep", ROW.sleep - 10],
              ["Water", ROW.water - 10],
              ["Symptoms", ROW.sym],
            ].map(([t, y]) => (
              <text key={t} x={0} y={Number(y) + 4} fontSize="10.5" fontWeight="700" fill="#8a7a68">
                {t}
              </text>
            ))}
            {days.map((d, i) => {
              const cx = x(i);
              const isToday = i === days.length - 1;
              const bw = Math.max(3, col - 3);
              return (
                <g key={d.key}>
                  {isToday && <rect x={cx - col / 2} y={2} width={col} height={190} rx={4} fill="#f6f2ea" />}
                  {d.appts.length > 0 && (
                    <g>
                      <title>{`${niceDate(d.key, false)}: ${d.appts.join(", ")}`}</title>
                      <circle cx={cx} cy={ROW.appt} r={Math.min(5, col / 2.6)} fill="#b5636f" />
                    </g>
                  )}
                  {d.mood && MOODS[d.mood] ? (
                    <circle cx={cx} cy={ROW.mood} r={Math.min(6, col / 2.4)} fill={MOODS[d.mood].colour}>
                      <title>{`${niceDate(d.key, false)}: ${MOODS[d.mood].label}`}</title>
                    </circle>
                  ) : (
                    <circle cx={cx} cy={ROW.mood} r={1.5} fill="#ddd5c6" />
                  )}
                  {d.sleep ? (
                    <rect x={cx - bw / 2} y={ROW.sleep + 10 - Math.min(10, d.sleep) * 2.6} width={bw} height={Math.min(10, d.sleep) * 2.6} rx={2} fill="#9d97c4">
                      <title>{`${niceDate(d.key, false)}: ${d.sleep} hours sleep`}</title>
                    </rect>
                  ) : null}
                  {d.water ? (
                    <rect x={cx - bw / 2} y={ROW.water + 10 - Math.min(10, d.water) * 2.6} width={bw} height={Math.min(10, d.water) * 2.6} rx={2} fill="#8fb3c4">
                      <title>{`${niceDate(d.key, false)}: ${d.water} glasses of water`}</title>
                    </rect>
                  ) : null}
                  {d.symptoms > 0 ? (
                    <g>
                      <title>{`${niceDate(d.key, false)}: ${d.symptoms} symptom${d.symptoms === 1 ? "" : "s"}`}</title>
                      <circle cx={cx} cy={ROW.sym} r={Math.min(7, 3 + d.symptoms)} fill="#e7b8a3" />
                    </g>
                  ) : (
                    <circle cx={cx} cy={ROW.sym} r={1.5} fill="#ddd5c6" />
                  )}
                  {(i % (span === 14 ? 2 : 4) === 0 || isToday) && (
                    <text x={cx} y={ROW.axis + 6} fontSize="9.5" textAnchor="middle" fill={isToday ? "#33291f" : "#9a8b78"} fontWeight={isToday ? 800 : 600}>
                      {Number(d.key.slice(8))}
                    </text>
                  )}
                </g>
              );
            })}
            <line x1={LEFT} x2={W - 4} y1={ROW.sleep + 10 - 7 * 2.6} y2={ROW.sleep + 10 - 7 * 2.6} stroke="#9d97c4" strokeDasharray="2 3" strokeWidth="0.8" />
            <line x1={LEFT} x2={W - 4} y1={ROW.water + 10 - 8 * 2.6} y2={ROW.water + 10 - 8 * 2.6} stroke="#8fb3c4" strokeDasharray="2 3" strokeWidth="0.8" />
          </svg>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", marginTop: 6, fontSize: 11.5, color: "#776a5a" }}>
            {Object.values(MOODS).map((m) => (
              <span key={m.label} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 999, background: m.colour }} />
                {m.label}
              </span>
            ))}
            <span>Dotted lines: 7 hours sleep, 8 glasses</span>
          </div>

          <ul style={{ margin: "12px 0 0", paddingLeft: 18, display: "grid", gap: 4, fontSize: 14, lineHeight: 1.5, color: "#4a3f33" }}>
            {lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>

          {apptDays.length > 0 && (
            <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid rgba(125,129,93,0.14)" }}>
              <p style={{ margin: "0 0 4px", fontSize: 11, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: "#a08a6e" }}>Clinic visits</p>
              {apptDays.map((d) => (
                <p key={d.key} style={{ margin: "2px 0", fontSize: 13.5, color: "#4a3f33" }}>
                  <span aria-hidden="true" style={{ display: "inline-block", width: 8, height: 8, marginRight: 8, borderRadius: 999, background: "#b5636f" }} />
                  {niceDate(d.key, false)}: {d.appts.join(", ")}
                </p>
              ))}
            </div>
          )}
        </>
      )}
    </CollapsibleCard>
  );
}
