import { useEffect, useMemo, useState } from "react";

export interface Appointment {
  id: string;
  type: string;
  date: string;
  time: string;
  clinic: string;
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

function formatDate(dateValue: string): string {
  const [year, month, day] = dateValue.split("-").map(Number);

  if (!year || !month || !day) {
    return dateValue;
  }

  const date = new Date(year, month - 1, day);

  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

function formatTime(timeValue: string): string {
  const [hours, minutes] = timeValue.split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return timeValue;
  }

  return `${hours % 12 === 0 ? 12 : hours % 12}:${String(minutes).padStart(2, "0")}${hours >= 12 ? "pm" : "am"}`;
}

export default function HomeAppointmentSummary() {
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

        <p className="home-appointment-summary__title">
          No upcoming appointments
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

      <div className="home-appointment-summary__row">
        <div className="home-appointment-summary__badge" aria-hidden="true">
          <span className="home-appointment-summary__badge-day">{d}</span>
          <span className="home-appointment-summary__badge-month">
            {apptDate.toLocaleDateString("en-GB", { month: "short" })}
          </span>
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <p className="home-appointment-summary__title">{nextAppointment.type}</p>
          <p className="home-appointment-summary__meta">
            {formatDate(nextAppointment.date)}
            {nextAppointment.time ? ` · ${formatTime(nextAppointment.time)}` : ""}
          </p>
          {nextAppointment.clinic && (
            <p className="home-appointment-summary__clinic">{nextAppointment.clinic}</p>
          )}
        </div>
      </div>

      <div className="home-appointment-summary__footer">
        <span className="home-appointment-summary__when">{when}</span>
        {additionalCount > 0 && (
          <span className="home-appointment-summary__additional">
            +{additionalCount} more {additionalCount === 1 ? "appointment" : "appointments"}
          </span>
        )}
      </div>
    </div>
  );
}

const summaryStyles = `
  .home-appointment-summary { width: 100%; color: #33291f; text-align: left; }
  .home-appointment-summary__row { display: flex; align-items: center; gap: 14px; }
  .home-appointment-summary__badge {
    flex: 0 0 54px; height: 58px; border-radius: 16px;
    background: #fbeff0; color: #9a5560;
    display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1.05;
  }
  .home-appointment-summary__badge-day { font-size: 1.35rem; font-weight: 800; }
  .home-appointment-summary__badge-month { font-size: 0.68rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; }
  .home-appointment-summary__title {
    margin: 0; color: #33291f; font-family: "Lora", Georgia, serif;
    font-size: 1.05rem; font-weight: 600; line-height: 1.3;
  }
  .home-appointment-summary__meta { margin: 3px 0 0; color: #766858; font-size: 0.85rem; line-height: 1.4; }
  .home-appointment-summary__clinic { margin: 2px 0 0; color: #9a5560; font-size: 0.82rem; font-weight: 700; }
  .home-appointment-summary__footer {
    display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
    margin-top: 14px; padding-top: 12px; border-top: 1px solid rgba(125, 129, 93, 0.12);
  }
  .home-appointment-summary__when {
    padding: 4px 11px; border-radius: 999px; background: #f8f4ec;
    color: #766858; font-size: 0.78rem; font-weight: 800;
  }
  .home-appointment-summary__additional { color: #a09382; font-size: 0.78rem; font-weight: 700; }
  .home-appointment-summary__empty { margin: 6px 0 0; color: #766858; font-size: 0.9rem; line-height: 1.5; }
`;
