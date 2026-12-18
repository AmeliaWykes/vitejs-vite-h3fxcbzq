import { NATIVE } from "./native";
import { procedureKind } from "./treatmentDates";

/**
 * Makes a calendar file (.ics) for appointments, which phones open in their own
 * calendar app ("Add to calendar"). Times are left as local time, so they show
 * at the same clock time on the phone.
 */

export interface CalendarAppointment {
  id: string;
  type: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM or ""
  clinic?: string;
  notes?: string;
}

const pad = (n: number) => String(n).padStart(2, "0");

function minutesFor(type: string) {
  const kind = procedureKind(type);
  if (kind === "collection") return 240;
  if (kind === "transfer") return 120;
  return 60;
}

function esc(text: string) {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

function stamp(d: Date) {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

function event(a: CalendarAppointment): string[] {
  const [y, m, d] = a.date.split("-").map(Number);
  const lines = ["BEGIN:VEVENT", `UID:${a.id}@ivf-support`, `DTSTAMP:${stamp(new Date())}`, `SUMMARY:${esc(a.type)}`];
  if (/^\d{1,2}:\d{2}/.test(a.time)) {
    const [h, min] = a.time.split(":").map(Number);
    const start = new Date(y, m - 1, d, h, min);
    const end = new Date(start.getTime() + minutesFor(a.type) * 60000);
    const local = (t: Date) => `${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}T${pad(t.getHours())}${pad(t.getMinutes())}00`;
    lines.push(`DTSTART:${local(start)}`, `DTEND:${local(end)}`);
  } else {
    const next = new Date(y, m - 1, d + 1);
    lines.push(`DTSTART;VALUE=DATE:${y}${pad(m)}${pad(d)}`, `DTEND;VALUE=DATE:${next.getFullYear()}${pad(next.getMonth() + 1)}${pad(next.getDate())}`);
  }
  if (a.clinic) lines.push(`LOCATION:${esc(a.clinic)}`);
  if (a.notes) lines.push(`DESCRIPTION:${esc(a.notes)}`);
  lines.push(
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(a.type)} tomorrow`, "TRIGGER:-P1D", "END:VALARM",
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(a.type)} in an hour`, "TRIGGER:-PT1H", "END:VALARM",
    "END:VEVENT",
  );
  return lines;
}

export function makeCalendarFile(appts: CalendarAppointment[]): string {
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Hatch & Bloom//Appointments//EN", "CALSCALE:GREGORIAN", ...appts.flatMap(event), "END:VCALENDAR"].join("\r\n");
}

/** Opens the file so the phone offers to add it to its calendar. */
export async function addToPhoneCalendar(appts: CalendarAppointment[], name = "appointment") {
  const text = makeCalendarFile(appts);
  const fileName = `${name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "appointment"}.ics`;
  const file = new File([text], fileName, { type: "text/calendar" });
  // Phones that can share files (most Android phones) let you pick the calendar app.
  try {
    // The iPhone app can't open downloaded files, so it uses the share sheet too.
    if (navigator.canShare?.({ files: [file] }) && (NATIVE || !/iPhone|iPad|iPod/.test(navigator.userAgent))) {
      await navigator.share({ files: [file], title: "Add to calendar" });
      return;
    }
  } catch (e) {
    if ((e as Error)?.name === "AbortError") return;
  }
  // iPhone and others: open the file, which shows "Add to Calendar".
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}
