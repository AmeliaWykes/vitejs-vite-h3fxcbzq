import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  DOSE_HISTORY_EVENT,
  getDosesForDate,
  getLocalDateString,
  setDoseStatus,
  type DayDose,
} from "./HomeMedicationSummary";
import { APPOINTMENTS_UPDATED_EVENT, readAppointments, type Appointment } from "./HomeAppointmentSummary";

const DISPLAY = "'Lora', Georgia, serif";
const SANS = "'Nunito Sans', ui-sans-serif, system-ui, sans-serif";

type PlanItem =
  | { kind: "dose"; time: string; dose: DayDose }
  | { kind: "appointment"; time: string; appointment: Appointment };

/** "20:00" -> "8:00pm" */
function formatTime(time: string): string {
  const match = /^(\d{1,2}):(\d{2})/.exec(time);
  if (!match) return time;
  const h = Number(match[1]);
  const suffix = h >= 12 ? "pm" : "am";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${match[2]}${suffix}`;
}

function formatDay(dateString: string): string {
  const [y, m, d] = dateString.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

function isOverdue(dose: DayDose, now: Date): boolean {
  return dose.status === null && dose.scheduledAt.getTime() < now.getTime() - 30 * 60 * 1000;
}

interface HomeTodayPlanProps {
  onOpenMedication: () => void;
  onOpenAppointments: () => void;
}

export default function HomeTodayPlan({ onOpenMedication, onOpenAppointments }: HomeTodayPlanProps) {
  const [revision, setRevision] = useState(0);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const refresh = () => {
      setNow(new Date());
      setRevision((r) => r + 1);
    };
    const interval = window.setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener(DOSE_HISTORY_EVENT, refresh);
    window.addEventListener(APPOINTMENTS_UPDATED_EVENT, refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener(DOSE_HISTORY_EVENT, refresh);
      window.removeEventListener(APPOINTMENTS_UPDATED_EVENT, refresh);
    };
  }, []);

  const today = getLocalDateString(now);

  const { items, nextAppointment, dosesToday, dosesDone } = useMemo(() => {
    const doses = getDosesForDate(today);
    const appointments = readAppointments();
    const list: PlanItem[] = [
      ...doses.map((dose) => ({ kind: "dose" as const, time: dose.time, dose })),
      ...appointments
        .filter((a) => a.date === today)
        .map((appointment) => ({ kind: "appointment" as const, time: appointment.time || "00:00", appointment })),
    ].sort((a, b) => a.time.localeCompare(b.time));
    const next = appointments
      .filter((a) => a.date > today)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
    return {
      items: list,
      nextAppointment: next,
      dosesToday: doses.length,
      dosesDone: doses.filter((d) => d.status !== null).length,
    };
    // revision forces a re-read after changes made elsewhere
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today, revision]);

  const mark = (dose: DayDose, status: "taken" | "skipped" | null) => {
    setDoseStatus(dose, status);
    setRevision((r) => r + 1);
  };

  const card: CSSProperties = {
    padding: "20px 18px 16px",
    borderRadius: 24,
    background: "rgba(255,253,249,0.85)",
    border: "1px solid rgba(125,129,93,0.16)",
    boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
    fontFamily: SANS,
  };
  const link: CSSProperties = {
    border: "none",
    background: "none",
    padding: 0,
    fontFamily: SANS,
    fontSize: "0.88rem",
    fontWeight: 700,
    color: "#6c7150",
    cursor: "pointer",
  };
  const smallButton = (primary: boolean): CSSProperties => ({
    padding: "7px 14px",
    borderRadius: 999,
    border: primary ? "none" : "1px solid rgba(125,129,93,0.3)",
    background: primary ? "#33291f" : "#fffdf9",
    color: primary ? "#fbf8f2" : "#4a3f33",
    fontFamily: SANS,
    fontSize: "0.82rem",
    fontWeight: 700,
    cursor: "pointer",
  });

  return (
    <section style={card} aria-labelledby="today-plan-title">
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, marginBottom: 4 }}>
        <h3 id="today-plan-title" style={{ margin: 0, fontFamily: DISPLAY, fontSize: "1.1rem", fontWeight: 600, color: "#33291f" }}>
          Today's plan
        </h3>
        {dosesToday > 0 && (
          <span style={{ fontSize: "0.8rem", fontWeight: 700, color: dosesDone === dosesToday ? "#5f6544" : "#766858" }}>
            {dosesDone === dosesToday ? "All doses done 💛" : `${dosesDone} of ${dosesToday} doses done`}
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div style={{ padding: "10px 0 6px" }}>
          <p style={{ margin: "0 0 4px", fontSize: "0.95rem", color: "#4a3f33" }}>Nothing planned for today.</p>
          {nextAppointment ? (
            <p style={{ margin: 0, fontSize: "0.88rem", color: "#766858" }}>
              Next up: <strong style={{ color: "#4a3f33" }}>{nextAppointment.type}</strong>, {formatDay(nextAppointment.date)}
              {nextAppointment.time ? ` at ${formatTime(nextAppointment.time)}` : ""}
            </p>
          ) : (
            <p style={{ margin: 0, fontSize: "0.88rem", color: "#766858" }}>
              Add your medication and appointments, and your day will appear here.
            </p>
          )}
        </div>
      ) : (
        <ol style={{ listStyle: "none", margin: "8px 0 4px", padding: 0, position: "relative" }}>
          {items.map((item, i) => {
            const isLast = i === items.length - 1;
            const isDose = item.kind === "dose";
            const done = isDose && item.dose.status !== null;
            const overdue = isDose && isOverdue(item.dose, now);
            return (
              <li key={isDose ? item.dose.occurrenceKey : item.appointment.id} style={{ display: "flex", gap: 12, alignItems: "stretch" }}>
                <div style={{ flex: "0 0 58px", paddingTop: 12, fontSize: "0.82rem", fontWeight: 700, color: done ? "#a09382" : "#4a3f33" }}>
                  {formatTime(item.time)}
                </div>
                <div style={{ flex: "0 0 14px", display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <span
                    aria-hidden="true"
                    style={{
                      width: 12,
                      height: 12,
                      marginTop: 15,
                      borderRadius: "50%",
                      background: done ? "#7d815d" : isDose ? "#fffdf9" : "#c98fa0",
                      border: `2px solid ${isDose ? "#7d815d" : "#c98fa0"}`,
                      flexShrink: 0,
                    }}
                  />
                  {!isLast && <span aria-hidden="true" style={{ flex: 1, width: 2, background: "rgba(125,129,93,0.2)", marginTop: 4 }} />}
                </div>
                <div style={{ flex: 1, minWidth: 0, padding: "10px 0 14px", borderBottom: isLast ? "none" : "1px solid rgba(125,129,93,0.12)" }}>
                  {isDose ? (
                    <>
                      <p style={{ margin: 0, fontWeight: 700, color: done ? "#a09382" : "#33291f", textDecoration: item.dose.status === "skipped" ? "line-through" : "none" }}>
                        {item.dose.name}
                      </p>
                      <p style={{ margin: "2px 0 8px", fontSize: "0.85rem", color: "#766858" }}>
                        {[item.dose.dose, item.dose.route].filter(Boolean).join(" · ")}
                        {overdue && <span style={{ marginLeft: 6, color: "#a0553a", fontWeight: 700 }}>· Overdue</span>}
                      </p>
                      {done ? (
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ fontSize: "0.82rem", fontWeight: 700, color: item.dose.status === "taken" ? "#5f6544" : "#a09382" }}>
                            {item.dose.status === "taken" ? "✓ Taken" : "Skipped"}
                          </span>
                          <button type="button" onClick={() => mark(item.dose, null)} style={{ ...link, fontSize: "0.8rem", color: "#a09382" }}>
                            Undo
                          </button>
                        </div>
                      ) : (
                        <div style={{ display: "flex", gap: 8 }}>
                          <button type="button" onClick={() => mark(item.dose, "taken")} style={smallButton(true)}>
                            Mark as taken
                          </button>
                          <button type="button" onClick={() => mark(item.dose, "skipped")} style={smallButton(false)}>
                            Skip
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <p style={{ margin: 0, fontWeight: 700, color: "#33291f" }}>{item.appointment.type}</p>
                      <p style={{ margin: "2px 0 0", fontSize: "0.85rem", color: "#766858" }}>
                        {[item.appointment.clinic, item.appointment.location].filter(Boolean).join(" · ") || "Appointment"}
                      </p>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div style={{ display: "flex", gap: 18, marginTop: 10, paddingTop: 12, borderTop: "1px solid rgba(125,129,93,0.12)" }}>
        <button type="button" onClick={onOpenMedication} style={link}>
          Medication →
        </button>
        <button type="button" onClick={onOpenAppointments} style={link}>
          Appointments →
        </button>
      </div>
    </section>
  );
}
