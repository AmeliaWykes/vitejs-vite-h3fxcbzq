// Runs every minute (scheduled with pg_cron). Finds medication doses whose
// reminder time has just arrived, plus doses still not marked 30 minutes after
// they were due, and sends a phone notification to the person and to a linked
// partner who has Medication shared with them. Each reminder is sent once.
import webpush from "npm:web-push@3.6.7";
import { sendApns } from "./apns.ts";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import {
  dateInZone,
  dosesOn,
  formatTime,
  lowStock,
  parseDoseHistory,
  readMedicationArray,
  zonedInstant,
  type Dose,
} from "./schedule.ts";

const WINDOW_MS = 10 * 60_000; // catch up on anything missed in the last 10 minutes
const NUDGE_AFTER_MS = 30 * 60_000;
const APP_URL = "https://www.hatchandbloom.co.uk/";

type Sub = { endpoint: string; p256dh: string; auth: string };
/** Sends to one phone: the iPhone app through Apple, everything else by web push. */
function deliver(sub: Sub, payload: string, options: { TTL: number; urgency?: "high" }) {
  if (sub.endpoint.startsWith("apns:")) return sendApns(sub.endpoint.slice(5), payload, options.TTL);
  return webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload, options);
}

function decode(data: unknown): unknown {
  if (data && typeof data === "object") {
    const d = data as { json?: unknown; text?: string };
    if ("json" in d) return d.json;
    if (typeof d.text === "string") {
      try {
        return JSON.parse(d.text);
      } catch {
        return d.text;
      }
    }
  }
  return data;
}

type Kind = "due" | "nudge";

function message(dose: Dose, kind: Kind, forPartner: boolean, ownerName: string) {
  const t = formatTime(dose.time);
  const what = [dose.name, dose.dose].filter(Boolean).join(" ");
  const hidden = dose.privateNotification;
  if (!forPartner) {
    if (kind === "due") {
      return hidden
        ? { title: "Time for your medication", body: `Your ${t} dose is due. Open the app to see it.` }
        : { title: what, body: `Due at ${t}${dose.route ? ` · ${dose.route}` : ""}` };
    }
    return hidden
      ? { title: "Did you take it?", body: `Your ${t} medication isn't marked as taken yet.` }
      : { title: `Did you take your ${dose.name}?`, body: `It was due at ${t}. Tap Taken if you have.` };
  }
  if (kind === "due") {
    return hidden
      ? { title: `Reminder for ${ownerName}`, body: `${ownerName}'s ${t} medication is due.` }
      : { title: `Reminder for ${ownerName}`, body: `${what} is due at ${t}.` };
  }
  return hidden
    ? { title: `Check in with ${ownerName}`, body: `${ownerName}'s ${t} medication isn't marked as taken yet.` }
    : { title: `Check in with ${ownerName}`, body: `${dose.name} (${t}) isn't marked as taken yet.` };
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

/** "Send me a test": a signed-in person gets a test notification on their own phones. */
async function sendTest(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const { data: user } = await db.auth.getUser(token);
  if (!user?.user) return Response.json({ error: "Please log in first." }, { status: 401, headers: CORS });
  webpush.setVapidDetails(APP_URL, Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);
  const { data: subs } = await db.from("push_subscriptions").select("id,endpoint,p256dh,auth").eq("user_id", user.user.id);
  let sent = 0;
  for (const sub of subs ?? []) {
    try {
      await deliver(
        sub,
        JSON.stringify({ title: "🌱 Reminders are working", body: "This is how your reminders will look.", url: "#/medication", tag: "test" }),
        { TTL: 600, urgency: "high" },
      );
      sent++;
    } catch (err) {
      const status = (err as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) await db.from("push_subscriptions").delete().eq("id", sub.id);
    }
  }
  return Response.json({ sent }, { headers: CORS });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (new URL(req.url).searchParams.get("test") === "1") return sendTest(req);
  if (req.headers.get("x-cron-secret") !== Deno.env.get("CRON_SECRET")) {
    return new Response("Not allowed", { status: 401 });
  }
  const options = await req.json().catch(() => ({}));
  const dryRun = options.dryRun === true;
  const now = options.now ? new Date(options.now) : new Date();

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  webpush.setVapidDetails(APP_URL, Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);

  const [{ data: rows }, { data: links }, { data: shares }, { data: profiles }, { data: subs }] = await Promise.all([
    db
      .from("user_data")
      .select("owner_id,key,data")
      .in("key", ["ivf-medications", "ivf-dose-history", "ivf-reminder-settings", "ivf-appointments", "ivf-trigger", "ivf-partner-note-date", "ivf-needs-today", "ivf-thinking-of-you", "ivf-attending"]),
    db.from("partner_links").select("owner_id,partner_id").eq("status", "accepted"),
    db.from("share_settings").select("owner_id,sections"),
    db.from("profiles").select("id,display_name"),
    db.from("push_subscriptions").select("id,user_id,endpoint,p256dh,auth"),
  ]);

  const owners = new Map<string, Record<string, unknown>>();
  for (const r of rows ?? []) {
    const o = owners.get(r.owner_id) ?? {};
    o[r.key] = decode(r.data);
    owners.set(r.owner_id, o);
  }
  const names = new Map((profiles ?? []).map((p) => [p.id, p.display_name || "Someone"]));
  const sharedSections = new Map((shares ?? []).map((s) => [s.owner_id, (s.sections ?? []) as string[]]));
  const partnersOf = (ownerId: string, section: string) =>
    (sharedSections.get(ownerId) ?? []).includes(section)
      ? (links ?? []).filter((l) => l.owner_id === ownerId).map((l) => l.partner_id)
      : [];

  // Everything due right now, before deciding who gets it.
  interface Outgoing {
    id: string;
    ownerId: string;
    recipients: string[];
    url: string;
    tag: string;
    at: number;
    /** Dose reminders: the dose, so the person having treatment can tap Taken. */
    taken?: string;
    build: (forPartner: boolean, ownerName: string) => { title: string; body: string };
  }
  const outgoing: Outgoing[] = [];
  const inWindow = (at: number) => at <= now.getTime() && at > now.getTime() - WINDOW_MS;
  const today = dateInZone(now, "Europe/London");

  for (const [ownerId, data] of owners) {
    const prefs = (data["ivf-reminder-settings"] ?? {}) as {
      minutesBefore?: unknown;
      hideNames?: unknown;
      appointments?: unknown;
      lowStock?: unknown;
    };
    const minutesBefore = [0, 5, 10, 15, 30, 60].includes(prefs.minutesBefore as number) ? (prefs.minutesBefore as number) : 15;
    const hideNames = prefs.hideNames === true;

    // ----- Medication doses -----
    const medications = readMedicationArray(data["ivf-medications"]);
    const statuses = parseDoseHistory(data["ivf-dose-history"]);
    const medPartners = partnersOf(ownerId, "medication");
    const dates = new Set([-1, 0, 1].map((d) => dateInZone(new Date(now.getTime() + d * 86_400_000), "Europe/London")));
    for (const found of [...dates].flatMap((date) => dosesOn(date, medications))) {
      const dose = { ...found, offsetMinutes: minutesBefore, privateNotification: hideNames };
      if (statuses[dose.occurrenceKey]) continue;
      const doseAt = zonedInstant(dose.date, dose.time, dose.timezone).getTime();
      const due = doseAt - dose.offsetMinutes * 60_000;
      const nudge = doseAt + NUDGE_AFTER_MS;
      for (const [kind, at] of [["due", due], ["nudge", nudge]] as [Kind, number][]) {
        if (!inWindow(at)) continue;
        outgoing.push({
          id: `${ownerId}|${dose.occurrenceKey}|${kind}`,
          ownerId,
          recipients: [ownerId, ...medPartners],
          url: "#/medication",
          tag: `${dose.occurrenceKey}|${kind}`,
          at,
          taken: dose.occurrenceKey,
          build: (forPartner, ownerName) => message(dose, kind, forPartner, ownerName),
        });
      }
    }

    // ----- Morning summary at 8am: the day's doses, appointments and trigger -----
    const summaryAt = zonedInstant(today, "08:00", "Europe/London").getTime();
    if (inWindow(summaryAt)) {
      const shared = sharedSections.get(ownerId) ?? [];
      const wantsSummary = (userId: string, byDefault: boolean) => {
        const v = ((owners.get(userId) ?? {})["ivf-reminder-settings"] as { morningSummary?: unknown } | undefined)?.morningSummary;
        return typeof v === "boolean" ? v : byDefault;
      };
      const doseTimes = [...new Set(dosesOn(today, medications).map((d) => d.time))].sort();
      const dayAppts = (Array.isArray(data["ivf-appointments"]) ? (data["ivf-appointments"] as Record<string, unknown>[]) : [])
        .filter((a) => a.date === today)
        .map((a) => ({
          type: hideNames ? "Appointment" : (typeof a.type === "string" && a.type.trim()) || "Appointment",
          time: typeof a.time === "string" && /^\d{1,2}:\d{2}/.test(a.time) ? a.time.slice(0, 5).padStart(5, "0") : "",
        }))
        .sort((a, b) => a.time.localeCompare(b.time));
      const t0 = data["ivf-trigger"] as { date?: unknown; time?: unknown; takenAt?: unknown } | null | undefined;
      const triggerToday = t0 && t0.date === today && typeof t0.time === "string" && !t0.takenAt ? t0.time.slice(0, 5) : "";
      const parts = (meds: boolean, appts: boolean) => {
        const out: string[] = [];
        if (meds && doseTimes.length)
          out.push(`${doseTimes.length} ${doseTimes.length === 1 ? "dose" : "doses"}: ${doseTimes.map(formatTime).join(", ")}`);
        if (meds && triggerToday) out.push(`Trigger injection at ${formatTime(triggerToday)}`);
        if (appts) for (const a of dayAppts) out.push(a.time ? `${a.type} at ${formatTime(a.time)}` : a.type);
        return out;
      };
      const groups: { recipients: string[]; forPartner: boolean; lines: string[] }[] = [];
      if (wantsSummary(ownerId, false)) groups.push({ recipients: [ownerId], forPartner: false, lines: parts(true, true) });
      const partnerIds = (links ?? []).filter((l) => l.owner_id === ownerId).map((l) => l.partner_id).filter((id) => wantsSummary(id, true));
      if (partnerIds.length) groups.push({ recipients: partnerIds, forPartner: true, lines: parts(shared.includes("medication"), shared.includes("appointments")) });
      for (const g of groups) {
        if (!g.lines.length) continue;
        outgoing.push({
          id: `${ownerId}|summary|${today}|${g.forPartner ? "partner" : "owner"}`,
          ownerId,
          recipients: g.recipients,
          url: "#/home",
          tag: `summary|${today}`,
          at: summaryAt,
          build: (_forPartner, ownerName) => ({ title: g.forPartner ? `${ownerName}'s day` : "Your day", body: g.lines.join(" · ") }),
        });
      }
    }

    // ----- Trigger injection: 1 hour and 15 minutes before, and a nudge 20 minutes after if not marked done -----
    const trig = data["ivf-trigger"] as { date?: unknown; time?: unknown; medicine?: unknown; takenAt?: unknown } | null | undefined;
    if (
      trig &&
      typeof trig.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(trig.date) &&
      typeof trig.time === "string" && /^\d{1,2}:\d{2}/.test(trig.time) &&
      !trig.takenAt
    ) {
      const time = trig.time.slice(0, 5).padStart(5, "0");
      const trigAt = zonedInstant(trig.date, time, "Europe/London").getTime();
      const name = hideNames || typeof trig.medicine !== "string" || !trig.medicine.trim() ? "trigger injection" : `${trig.medicine.trim()} trigger`;
      const t = formatTime(time);
      const events: ["hour" | "quarter" | "late", number][] = [["hour", trigAt - 60 * 60_000], ["quarter", trigAt - 15 * 60_000], ["late", trigAt + 20 * 60_000]];
      for (const [kind, at] of events) {
        if (!inWindow(at)) continue;
        outgoing.push({
          id: `${ownerId}|trigger|${trig.date}|${time}|${kind}`,
          ownerId,
          recipients: [ownerId, ...medPartners],
          url: "#/home",
          tag: `trigger|${kind}`,
          at,
          build: (forPartner, ownerName) => {
            if (kind === "late") {
              return forPartner
                ? { title: `Check in with ${ownerName}`, body: `Their ${name} (${t}) isn't marked as done yet.` }
                : { title: "Did you have your trigger?", body: `It was due at ${t}. Tap Done in the app, or call your clinic if something went wrong.` };
            }
            const when = kind === "hour" ? "in 1 hour" : "in 15 minutes";
            return forPartner
              ? { title: `${ownerName}'s trigger ${when}`, body: `${name[0].toUpperCase()}${name.slice(1)} at ${t} exactly.` }
              : { title: `Trigger injection ${when}`, body: `${name[0].toUpperCase()}${name.slice(1)} at ${t} exactly. Get everything ready.` };
          },
        });
      }
    }

    // ----- Running low on medication (checked at 10am) -----
    {
      const checkAt = zonedInstant(today, "10:00", "Europe/London").getTime();
      if (inWindow(checkAt)) {
        for (const low of lowStock(medications, statuses, today)) {
          const level = low.daysLeft === 0 ? "out" : "low";
          outgoing.push({
            id: `${ownerId}|stock|${low.medicationId}|${level}`,
            ownerId,
            recipients: [ownerId, ...medPartners],
            url: "#/medication",
            tag: `stock|${low.medicationId}`,
            at: checkAt,
            build: (forPartner, ownerName) => {
              const name = hideNames ? "a medication" : low.name;
              const left = `${low.quantity} ${low.unit}`.trim();
              if (level === "out") {
                return forPartner
                  ? { title: `${ownerName} has run out of ${name}`, body: "Their recorded stock has run out. Time to reorder." }
                  : { title: `You've run out of ${name}`, body: "Your recorded stock has run out. Update it on the Medication page once you've restocked." };
              }
              const days = low.daysLeft === 1 ? "1 more day" : `${low.daysLeft} more days`;
              return forPartner
                ? { title: `${ownerName} is running low`, body: `Enough ${hideNames ? "medication" : low.name} for about ${days}${left ? ` (${left} left)` : ""}.` }
                : { title: `Running low on ${name}`, body: `Enough for about ${days}${left ? ` (${left} left)` : ""}. Time to reorder.` };
            },
          });
        }
      }
    }

    // ----- Appointments: 7pm the evening before, and 1 hour before -----
    {
      const apptPartners = partnersOf(ownerId, "appointments");
      const appts = Array.isArray(data["ivf-appointments"]) ? (data["ivf-appointments"] as Record<string, unknown>[]) : [];
      for (const appt of appts) {
        const date = typeof appt.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(appt.date) ? appt.date : null;
        if (!date) continue;
        const time = typeof appt.time === "string" && /^\d{1,2}:\d{2}/.test(appt.time) ? appt.time.slice(0, 5).padStart(5, "0") : "";
        const id = typeof appt.id === "string" ? appt.id : `${date}|${time}`;
        const type = (typeof appt.type === "string" && appt.type.trim()) || "Appointment";
        const clinic = typeof appt.clinic === "string" ? appt.clinic.trim() : "";
        const [y, m, d] = date.split("-").map(Number);
        const dayBefore = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
        const travel = typeof appt.travelMinutes === "number" && appt.travelMinutes > 0 && appt.travelMinutes <= 240 ? appt.travelMinutes : 0;
        const events: ["eve" | "soon" | "leave", number][] = [["eve", zonedInstant(dayBefore, "19:00", "Europe/London").getTime()]];
        if (time) {
          const start = zonedInstant(date, time, "Europe/London").getTime();
          // With a travel time, a "time to leave" nudge replaces the 1-hour one when they'd be close together.
          if (travel) events.push(["leave", start - travel * 60_000]);
          if (!travel || travel < 45) events.push(["soon", start - 60 * 60_000]);
        }
        const when = time ? formatTime(time) : "";
        const where = clinic ? ` at ${clinic}` : "";
        for (const [kind, at] of events) {
          if (!inWindow(at)) continue;
          outgoing.push({
            id: `${ownerId}|appt|${id}|${date}|${time}|${kind}`,
            ownerId,
            recipients: [ownerId, ...apptPartners],
            url: "#/appointments",
            tag: `appt|${id}|${kind}`,
            at,
            build: (forPartner, ownerName) => {
              const what = hideNames ? "Appointment" : type;
              if (kind === "leave") {
                return forPartner
                  ? { title: `Time to leave for ${ownerName}'s appointment`, body: `${what} at ${when}${where}.` }
                  : { title: `Time to leave`, body: `${what} at ${when}${where}. Take your folder and a drink.` };
              }
              if (kind === "eve") {
                return forPartner
                  ? { title: `${ownerName}'s appointment tomorrow`, body: `${what}${when ? ` at ${when}` : ""}${where}.` }
                  : { title: `Tomorrow: ${what}`, body: `${when ? `${when}${where}` : `Tomorrow${where}`}. Sleep well 💛` };
              }
              return forPartner
                ? { title: `${ownerName}'s appointment in 1 hour`, body: `${what} at ${when}${where}.` }
                : { title: `${what} in 1 hour`, body: `${when}${where}.` };
            },
          });
        }
      }
    }
  }

  // ----- A note left for the other person: tell whoever didn't write it -----
  for (const [ownerId, data] of owners) {
    const raw = typeof data["ivf-partner-note-date"] === "string" ? (data["ivf-partner-note-date"] as string) : "";
    const [iso = "", writerId = "", ...rest] = raw.split("|");
    const at = new Date(iso).getTime();
    if (!writerId || !Number.isFinite(at) || !inWindow(at)) continue;
    const everyone = [ownerId, ...(links ?? []).filter((l) => l.owner_id === ownerId).map((l) => l.partner_id)];
    const recipients = everyone.filter((id) => id !== writerId);
    if (!recipients.length) continue;
    const writer = rest.join("|").trim() || names.get(writerId) || "Someone";
    outgoing.push({
      id: `${ownerId}|note|${iso}`,
      ownerId,
      recipients,
      url: "#/home",
      tag: "partner-note",
      at,
      build: () => ({ title: `${writer} left you a note`, body: "Open the app to read it." }),
    });
  }

  // ----- "What I need today" and "Thinking of you": tell the other person -----
  const peopleIn = (value: unknown): Record<string, Record<string, unknown>> => {
    const v = value as { v?: number; people?: unknown } | null;
    return v && v.v === 1 && v.people && typeof v.people === "object" ? (v.people as Record<string, Record<string, unknown>>) : {};
  };
  for (const [ownerId, data] of owners) {
    const everyone = [ownerId, ...(links ?? []).filter((l) => l.owner_id === ownerId).map((l) => l.partner_id)];
    if (everyone.length < 2) continue;
    for (const [kind, key] of [["needs", "ivf-needs-today"], ["love", "ivf-thinking-of-you"]] as const) {
      for (const [writerId, entry] of Object.entries(peopleIn(data[key]))) {
        const iso = typeof entry.at === "string" ? entry.at : "";
        const at = new Date(iso).getTime();
        if (!Number.isFinite(at) || !inWindow(at)) continue;
        const recipients = everyone.filter((id) => id !== writerId);
        if (!recipients.length) continue;
        const writer = (typeof entry.name === "string" && entry.name.trim()) || names.get(writerId) || "Someone";
        const text = typeof entry.text === "string" ? entry.text.slice(0, 120) : "";
        const note = typeof entry.note === "string" ? entry.note.slice(0, 140) : "";
        outgoing.push({
          id: `${ownerId}|${kind}|${writerId}|${iso}`,
          ownerId,
          recipients,
          url: "#/home",
          tag: kind === "needs" ? "partner-needs" : "partner-love",
          at,
          build: () =>
            kind === "needs"
              ? { title: `What ${writer} needs today`, body: note ? `${text}. "${note}"` : text || "Open the app to see." }
              : { title: `${writer} is thinking of you`, body: "Just a little reminder that you're not on your own." },
        });
      }
    }
  }

  // ----- "I'll be there" on appointments: answers and asks go to the other person -----
  for (const [ownerId, data] of owners) {
    const everyone = [ownerId, ...(links ?? []).filter((l) => l.owner_id === ownerId).map((l) => l.partner_id)];
    if (everyone.length < 2) continue;
    const hideNames = ((data["ivf-reminder-settings"] ?? {}) as { hideNames?: unknown }).hideNames === true;
    for (const [writerId, appts] of Object.entries(peopleIn(data["ivf-attending"]))) {
      if (!appts || typeof appts !== "object") continue;
      for (const [apptId, raw] of Object.entries(appts as Record<string, Record<string, unknown>>)) {
        const e = raw ?? {};
        const status = e.s === "yes" || e.s === "no" || e.s === "ask" ? e.s : null;
        const iso = typeof e.at === "string" ? e.at : "";
        const at = new Date(iso).getTime();
        if (!status || !Number.isFinite(at) || !inWindow(at)) continue;
        const date = typeof e.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.date) ? e.date : "";
        if (!date || date < today) continue;
        const recipients = everyone.filter((id) => id !== writerId);
        if (!recipients.length) continue;
        const writer = (typeof e.name === "string" && e.name.trim()) || names.get(writerId) || "Someone";
        const what = hideNames ? "Appointment" : (typeof e.what === "string" && e.what.trim().slice(0, 60)) || "Appointment";
        const [y, m, d] = date.split("-").map(Number);
        const day = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
        const time = typeof e.time === "string" && /^\d{1,2}:\d{2}/.test(e.time) ? formatTime(e.time.slice(0, 5).padStart(5, "0")) : "";
        const when = `${day}${time ? ` at ${time}` : ""}`;
        outgoing.push({
          id: `${ownerId}|attend|${writerId}|${apptId}|${iso}`,
          ownerId,
          recipients,
          url: "#/appointments",
          tag: `partner-attend|${apptId}`,
          at,
          build: () =>
            status === "yes"
              ? { title: `${writer} will be there`, body: `${what}, ${when}.` }
              : status === "no"
                ? { title: `${writer} can't make it`, body: `${what}, ${when}.` }
                : { title: `${writer} would love you there`, body: `${what}, ${when}. Can you make it?` },
        });
      }
    }
  }

  // ----- Morning reminder to log temperature (BBT) and last night's sleep -----
  const partnerIds = new Set((links ?? []).map((l) => l.partner_id));
  for (const [userId, data] of owners) {
    if (partnerIds.has(userId)) continue;
    const p = (data["ivf-reminder-settings"] ?? {}) as { morningLog?: unknown; morningLogTime?: unknown };
    if (p.morningLog === false) continue;
    const time = typeof p.morningLogTime === "string" && /^\d{2}:\d{2}$/.test(p.morningLogTime) ? p.morningLogTime : "07:30";
    const at = zonedInstant(today, time, "Europe/London").getTime();
    if (!inWindow(at)) continue;
    outgoing.push({
      id: `${userId}|morning-log|${today}`,
      ownerId: userId,
      recipients: [userId],
      url: "#/calendar",
      tag: `morning-log|${today}`,
      at,
      build: () => ({ title: Number(time.slice(0, 2)) < 12 ? "Good morning" : "Time to log", body: "Before you get up, take your temperature, then log it with how you slept." }),
    });
  }

  // Each person chooses which kinds of notification they get (Notifications page).
  const categoryOf = (tag: string) =>
    tag.startsWith("trigger|") ? "trigger"
    : tag.startsWith("stock|") ? "lowStock"
    : tag.startsWith("appt|") ? (tag.endsWith("|leave") ? "leave" : "appointments")
    : tag === "partner-note" || tag === "partner-needs" || tag === "partner-love" || tag.startsWith("partner-attend") ? "notes"
    : tag.startsWith("morning-log|") ? "morningLog"
    : tag.startsWith("summary|") ? "summary"
    : "doses";
  // One small picture per kind of reminder, so they're easy to tell apart at a glance.
  const EMOJI: Record<string, string> = {
    doses: "💊", trigger: "💉", lowStock: "📦", appointments: "📅", leave: "🚗", notes: "💌", morningLog: "🌡️", summary: "☀️",
  };
  const wants = (userId: string, category: string) => {
    if (category === "summary" || category === "morningLog") return true; // decided above
    const p = ((owners.get(userId) ?? {})["ivf-reminder-settings"] ?? {}) as Record<string, unknown>;
    return p[category] !== false;
  };

  const report: unknown[] = [];
  let sent = 0;
  for (const item of outgoing) {
    report.push({ id: item.id, recipients: item.recipients.length, at: new Date(item.at).toISOString(), preview: item.build(false, names.get(item.ownerId) ?? "Someone") });
    if (dryRun) continue;
    // Claim it first, so it is never sent twice even if two runs overlap.
    const { error: claimError } = await db.from("reminders_sent").insert({ id: item.id });
    if (claimError) continue;
    const category = categoryOf(item.tag);
    for (const userId of item.recipients.filter((u) => wants(u, category))) {
      const note = item.build(userId !== item.ownerId, names.get(item.ownerId) ?? "Someone");
      const isOwner = userId === item.ownerId;
      const emoji = item.tag === "partner-needs" || item.tag === "partner-love" ? "💛" : item.tag.startsWith("partner-attend") ? "📅" : EMOJI[category];
      const payload = JSON.stringify({
        ...note,
        title: emoji ? `${emoji} ${note.title}` : note.title,
        url: item.url,
        tag: item.tag,
        urgent: category === "trigger",
        ...(item.taken && isOwner
          ? { taken: item.taken, actions: [{ action: "taken", title: "Taken ✓" }, { action: "open", title: "Open" }] }
          : {}),
      });
      for (const sub of (subs ?? []).filter((s) => s.user_id === userId)) {
        try {
          await deliver(
            sub,
            payload,
            { TTL: 60 * 60, urgency: "high" },
          );
          sent++;
        } catch (err) {
          const status = (err as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) await db.from("push_subscriptions").delete().eq("id", sub.id);
          else console.error("push failed", status);
        }
      }
    }
  }

  // New "become a tester" requests from the website: tell the moderators.
  if (!dryRun) {
    const { data: fresh } = await db
      .from("tester_requests")
      .select("id,first_name")
      .is("notified_at", null)
      .order("created_at")
      .limit(20);
    if (fresh?.length) {
      // Claim them first, so nobody is told twice if two runs overlap.
      const { data: claimed } = await db
        .from("tester_requests")
        .update({ notified_at: now.toISOString() })
        .in("id", fresh.map((r) => r.id))
        .is("notified_at", null)
        .select("id,first_name");
      if (claimed?.length) {
        const { data: mods } = await db.from("forum_moderators").select("user_id");
        const modIds = new Set((mods ?? []).map((m) => m.user_id));
        const who = claimed.length === 1 ? `${claimed[0].first_name} would` : `${claimed.length} people would`;
        const payload = JSON.stringify({
          title: "🌱 New tester request",
          body: `${who} like to test Hatch & Bloom. Open Account to see the details.`,
          url: "#/account",
          tag: "tester-request",
        });
        for (const sub of (subs ?? []).filter((s) => modIds.has(s.user_id))) {
          try {
            await deliver(sub, payload, { TTL: 24 * 60 * 60 });
            sent++;
          } catch (err) {
            const status = (err as { statusCode?: number }).statusCode;
            if (status === 404 || status === 410) await db.from("push_subscriptions").delete().eq("id", sub.id);
            else console.error("push failed", status);
          }
        }
      }
    }
  }

  // Tidy the log of reminders older than 3 days.
  if (!dryRun) await db.from("reminders_sent").delete().lt("sent_at", new Date(now.getTime() - 3 * 86_400_000).toISOString());

  return Response.json({ checkedAt: now.toISOString(), reminders: report, sent });
});
