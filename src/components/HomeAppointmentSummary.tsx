import { Icon } from "./Icon";
import { attendLine } from "./AppointmentAttend";
import { useEffect, useMemo, useState } from "react";

export interface Appointment {
  id: string;
  type: string;
  date: string;
  time: string;
  clinic: string;
  travelMinutes?: number;
  location: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

const APPOINTMENTS_STORAGE_KEY = "ivf-appointments";
export const APPOINTMENTS_UPDATED_EVENT = "ivf-appointments-updated";

function isAppointment(value: unknown): value is Appointment {
  if (!value || typeof value !== "object") {
    return false;
  }

  const appointment = value as Partial<Appointment>;

  return (
    typeof appointment.id === "string" &&
    typeof appointment.type === "string" &&
    typeof appointment.date === "string" &&
    typeof appointment.time === "string"
  );
}

export function readAppointments(): Appointment[] {
  try {
    const saved = localStorage.getItem(
      APPOINTMENTS_STORAGE_KEY,
    );

    if (!saved) {
      return [];
    }

    const parsed = JSON.parse(saved) as unknown;

    const entries = Array.isArray(parsed)
      ? parsed
      : parsed &&
          typeof parsed === "object" &&
          Array.isArray(
            (parsed as { appointments?: unknown }).appointments,
          )
        ? (parsed as { appointments: unknown[] }).appointments
        : [];

    return entries.filter(isAppointment).map((appointment) => ({
      id: appointment.id,
      type: appointment.type,
      date: appointment.date,
      time: appointment.time,
      clinic:
        typeof appointment.clinic === "string"
          ? appointment.clinic
          : "",
      ...(typeof appointment.travelMinutes === "number" && appointment.travelMinutes > 0 ? { travelMinutes: appointment.travelMinutes } : {}),
      location:
        typeof appointment.location === "string"
          ? appointment.location
          : "",
      notes:
        typeof appointment.notes === "string"
          ? appointment.notes
          : "",
      createdAt:
        typeof appointment.createdAt === "string"
          ? appointment.createdAt
          : "",
      updatedAt:
        typeof appointment.updatedAt === "string"
          ? appointment.updatedAt
          : "",
    }));
  } catch {
    return [];
  }
}

function appointmentTimestamp(
  appointment: Pick<Appointment, "date" | "time">,
): number {
  const [year, month, day] = appointment.date
    .split("-")
    .map(Number);

  const [hours, minutes] = appointment.time
    .split(":")
    .map(Number);

  if (
    !year ||
    !month ||
    !day ||
    Number.isNaN(hours) ||
    Number.isNaN(minutes)
  ) {
    return Number.NaN;
  }

  return new Date(
    year,
    month - 1,
    day,
    hours,
    minutes,
    0,
    0,
  ).getTime();
}

function leaveBy(time: string, travelMinutes?: number): string {
  if (!travelMinutes || !/^\d{2}:\d{2}/.test(time)) return "";
  const [h, m] = time.split(":").map(Number);
  const total = (((h * 60 + m - travelMinutes) % 1440) + 1440) % 1440;
  const hh = Math.floor(total / 60);
  const mm = total % 60;
  return `${hh % 12 || 12}${mm ? `:${String(mm).padStart(2, "0")}` : ""}${hh < 12 ? "am" : "pm"}`;
}

function formatTime(timeValue: string): string {
  const [hours, minutes] = timeValue.split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return timeValue;
  }

  return `${hours % 12 === 0 ? 12 : hours % 12}:${String(minutes).padStart(2, "0")}${hours >= 12 ? "pm" : "am"}`;
}

export default function HomeAppointmentSummary({ attendOther }: { attendOther?: string } = {}) {
  const [, setAttendTick] = useState(0);
  useEffect(() => {
    const refresh = () => setAttendTick((n) => n + 1);
    window.addEventListener("ivf-together-updated", refresh);
    return () => window.removeEventListener("ivf-together-updated", refresh);
  }, []);
  const [appointments, setAppointments] = useState<Appointment[]>(
    readAppointments,
  );

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const refreshAppointments = () => {
      setAppointments(readAppointments());
      setNow(Date.now());
    };

    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 60_000);

    window.addEventListener(
      APPOINTMENTS_UPDATED_EVENT,
      refreshAppointments,
    );
    window.addEventListener("storage", refreshAppointments);
    window.addEventListener("focus", refreshAppointments);
    window.addEventListener("ivf-sync-changed", refreshAppointments);

    return () => {
      window.clearInterval(interval);

      window.removeEventListener(
        APPOINTMENTS_UPDATED_EVENT,
        refreshAppointments,
      );
      window.removeEventListener(
        "storage",
        refreshAppointments,
      );
      window.removeEventListener("focus", refreshAppointments);
      window.removeEventListener("ivf-sync-changed", refreshAppointments);
    };
  }, []);

  const upcomingAppointments = useMemo(() => {
    return appointments
      .filter((appointment) => {
        const timestamp = appointmentTimestamp(appointment);

        return (
          !Number.isNaN(timestamp) &&
          timestamp >= now
        );
      })
      .sort(
        (first, second) =>
          appointmentTimestamp(first) -
          appointmentTimestamp(second),
      );
  }, [appointments, now]);

  const nextAppointment = upcomingAppointments[0];

  const additionalCount = Math.max(
    0,
    upcomingAppointments.length - 1,
  );

  if (!nextAppointment) {
    return (
      <div className="home-appointment-summary">
        <style>{summaryStyles}</style>

        <p className="home-appointment-summary__title" style={{ fontSize: "1.1rem" }}>
          Nothing booked yet
        </p>

        <p className="home-appointment-summary__empty">
          Add an appointment to keep its date and time close at
          hand.
        </p>
      </div>
    );
  }

  const [y, m, d] = nextAppointment.date.split("-").map(Number);
  const apptDate = new Date(y, (m || 1) - 1, d || 1);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysAway = Math.round((apptDate.getTime() - today.getTime()) / 86400000);
  const when = daysAway <= 0 ? "Today" : daysAway === 1 ? "Tomorrow" : `In ${daysAway} days`;

  return (
    <div className="home-appointment-summary">
      <style>{summaryStyles}</style>

      <p className="home-appointment-summary__title">{nextAppointment.type}</p>
      {nextAppointment.clinic && <p className="home-appointment-summary__clinic">{nextAppointment.clinic}</p>}

      <div className="home-appointment-summary__chips">
        <span className="home-appointment-summary__chip">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#b9788a" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
            <path d="M8 3v4M16 3v4M3.5 10h17" />
          </svg>
          {apptDate.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}
          {nextAppointment.time ? ` · ${formatTime(nextAppointment.time)}` : ""}
        </span>
        <span className="home-appointment-summary__when">{when}</span>
      </div>
      {leaveBy(nextAppointment.time, nextAppointment.travelMinutes) && (
        <p className="home-appointment-summary__clinic" style={{ marginTop: 8 }}><Icon name="car" size={15} /> Leave by {leaveBy(nextAppointment.time, nextAppointment.travelMinutes)}</p>
      )}

      {attendOther !== undefined && (() => {
        const line = attendLine(nextAppointment.id, attendOther);
        return line ? (
          <p className="home-appointment-summary__clinic" style={{ marginTop: 8, color: line.yes ? "#4f6b3a" : "#9a6a2c", fontWeight: 700 }}>
            <Icon name={line.yes ? "heart" : "people"} size={15} color="inherit" /> {line.text}
          </p>
        ) : null;
      })()}

      {additionalCount > 0 && (
        <p className="home-appointment-summary__additional">
          +{additionalCount} more {additionalCount === 1 ? "appointment" : "appointments"} coming up
        </p>
      )}
    </div>
  );
}

const summaryStyles = `
  .home-appointment-summary { width: 100%; color: #33291f; text-align: left; }
  .home-appointment-summary__title {
    margin: 0; color: #33291f; font-family: "DM Serif Text", Georgia, serif;
    font-size: 1.3rem; font-weight: 600; line-height: 1.25;
  }
  .home-appointment-summary__clinic { margin: 3px 0 0; color: #766858; font-size: 0.9rem; }
  .home-appointment-summary__chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
  .home-appointment-summary__chip {
    display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; border-radius: 999px;
    background: #f8f4ec; color: #33291f; font-size: 0.82rem; font-weight: 800;
  }
  .home-appointment-summary__when {
    padding: 5px 12px; border-radius: 999px; background: #fbeff0; color: #9a5560; font-size: 0.82rem; font-weight: 800;
  }
  .home-appointment-summary__additional { margin: 12px 0 0; color: #776a5a; font-size: 0.82rem; font-weight: 700; }
  .home-appointment-summary__empty { margin: 4px 0 0; color: #766858; font-size: 0.92rem; line-height: 1.5; }
`;
