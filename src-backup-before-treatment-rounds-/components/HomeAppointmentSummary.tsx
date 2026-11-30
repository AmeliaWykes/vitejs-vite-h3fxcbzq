import { useEffect, useMemo, useState } from "react";

interface Appointment {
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
const APPOINTMENTS_UPDATED_EVENT = "ivf-appointments-updated";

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

function readAppointments(): Appointment[] {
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

  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

function formatTime(timeValue: string): string {
  const [hours, minutes] = timeValue.split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return timeValue;
  }

  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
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

  return (
    <div className="home-appointment-summary">
      <style>{summaryStyles}</style>

      <p className="home-appointment-summary__title">
        {nextAppointment.type}
      </p>

      <div className="home-appointment-summary__details">
        <div className="home-appointment-summary__detail">
          <span className="home-appointment-summary__detail-label">
            Date
          </span>

          <strong>{formatDate(nextAppointment.date)}</strong>
        </div>

        <div className="home-appointment-summary__detail">
          <span className="home-appointment-summary__detail-label">
            Time
          </span>

          <strong>{formatTime(nextAppointment.time)}</strong>
        </div>
      </div>

      {nextAppointment.clinic && (
        <p className="home-appointment-summary__clinic">
          {nextAppointment.clinic}
        </p>
      )}

      {additionalCount > 0 && (
        <p className="home-appointment-summary__additional">
          +{additionalCount} more upcoming{" "}
          {additionalCount === 1
            ? "appointment"
            : "appointments"}
        </p>
      )}
    </div>
  );
}

const summaryStyles = `
  .home-appointment-summary {
    width: 100%;
    color: #33291f;
    text-align: left;
  }

  .home-appointment-summary__title {
    margin: 0;
    color: #443725;
    font-family: "Lora", Georgia, serif;
    font-size: 1.08rem;
    font-weight: 600;
    line-height: 1.35;
  }

  .home-appointment-summary__details {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin-top: 16px;
  }

  .home-appointment-summary__detail {
    padding: 11px 12px;
    border-radius: 14px;
    background: rgba(223, 225, 210, 0.68);
  }

  .home-appointment-summary__detail-label {
    display: block;
    margin-bottom: 2px;
    color: #766858;
    font-size: 0.67rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .home-appointment-summary__detail strong {
    display: block;
    color: #443725;
    font-size: 0.85rem;
    line-height: 1.35;
  }

  .home-appointment-summary__clinic {
    margin: 12px 0 0;
    color: #623d20;
    font-size: 0.84rem;
    font-weight: 800;
    line-height: 1.4;
  }

  .home-appointment-summary__additional {
    margin: 8px 0 0;
    color: #766858;
    font-size: 0.78rem;
    font-weight: 700;
  }

  .home-appointment-summary__empty {
    margin: 8px 0 0;
    color: #766858;
    font-size: 0.86rem;
    line-height: 1.5;
  }
`;