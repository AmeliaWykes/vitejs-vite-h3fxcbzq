// Runs every minute (scheduled with pg_cron). Finds medication doses whose
// reminder time has just arrived, plus doses still not marked 30 minutes after
// they were due, and sends a phone notification to the person and to a linked
// partner who has Medication shared with them. Each reminder is sent once.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import {
  dateInZone,
  dosesOn,
  formatTime,
  parseDoseHistory,
  readMedicationArray,
  zonedInstant,
  type Dose,
} from "./schedule.ts";

const WINDOW_MS = 10 * 60_000; // catch up on anything missed in the last 10 minutes
const NUDGE_AFTER_MS = 30 * 60_000;
const APP_URL = "https://ameliawykes.github.io/vitejs-vite-h3fxcbzq/";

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
      : { title: `Did you take your ${dose.name}?`, body: `It was due at ${t}. Tap to mark it as taken.` };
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
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify({ title: "Reminders are working 💛", body: "This is how your medication reminders will look.", url: "#/medication", tag: "test" }),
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
    db.from("user_data").select("owner_id,key,data").in("key", ["ivf-medications", "ivf-dose-history", "ivf-reminder-settings"]),
    db.from("partner_links").select("owner_id,partner_id").eq("status", "accepted"),
    db.from("share_settings").select("owner_id,sections"),
    db.from("profiles").select("id,display_name"),
    db.from("push_subscriptions").select("id,user_id,endpoint,p256dh,auth"),
  ]);

  const owners = new Map<string, { meds: unknown; history: unknown; settings: unknown }>();
  for (const r of rows ?? []) {
    const o = owners.get(r.owner_id) ?? { meds: null, history: null, settings: null };
    if (r.key === "ivf-medications") o.meds = decode(r.data);
    else if (r.key === "ivf-reminder-settings") o.settings = decode(r.data);
    else o.history = decode(r.data);
    owners.set(r.owner_id, o);
  }
  const names = new Map((profiles ?? []).map((p) => [p.id, p.display_name || "your partner"]));
  const sharesMed = new Set((shares ?? []).filter((s) => (s.sections ?? []).includes("medication")).map((s) => s.owner_id));

  const report: unknown[] = [];
  let sent = 0;

  for (const [ownerId, { meds, history, settings }] of owners) {
    const medications = readMedicationArray(meds);
    if (!medications.length) continue;
    // One setting for every medication (Medication page → Phone reminders).
    const prefs = (settings && typeof settings === "object" ? settings : {}) as { minutesBefore?: unknown; hideNames?: unknown };
    const minutesBefore = [0, 5, 10, 15, 30, 60].includes(prefs.minutesBefore as number) ? (prefs.minutesBefore as number) : 15;
    const hideNames = prefs.hideNames === true;
    const statuses = parseDoseHistory(history);
    const partnerIds = sharesMed.has(ownerId)
      ? (links ?? []).filter((l) => l.owner_id === ownerId).map((l) => l.partner_id)
      : [];

    const dates = new Set([-1, 0, 1].map((d) => dateInZone(new Date(now.getTime() + d * 86_400_000), "Europe/London")));
    const doses = [...dates].flatMap((date) => dosesOn(date, medications));

    for (const found of doses) {
      const dose = { ...found, offsetMinutes: minutesBefore, privateNotification: hideNames };
      if (statuses[dose.occurrenceKey]) continue;
      const doseAt = zonedInstant(dose.date, dose.time, dose.timezone).getTime();
      const events: Kind[] = [];
      const remindAt = doseAt - dose.offsetMinutes * 60_000;
      if (remindAt <= now.getTime() && remindAt > now.getTime() - WINDOW_MS) events.push("due");
      const nudgeAt = doseAt + NUDGE_AFTER_MS;
      if (nudgeAt <= now.getTime() && nudgeAt > now.getTime() - WINDOW_MS) events.push("nudge");

      for (const kind of events) {
        const id = `${ownerId}|${dose.occurrenceKey}|${kind}`;
        const recipients = [ownerId, ...partnerIds];
        report.push({ id, kind, recipients: recipients.length, at: new Date(kind === "due" ? remindAt : nudgeAt).toISOString() });
        if (dryRun) continue;
        // Claim it first, so it is never sent twice even if two runs overlap.
        const { error: claimError } = await db.from("reminders_sent").insert({ id });
        if (claimError) continue;

        for (const userId of recipients) {
          const forPartner = userId !== ownerId;
          const note = message(dose, kind, forPartner, names.get(ownerId) ?? "your partner");
          const payload = JSON.stringify({ ...note, url: "#/medication", tag: `${dose.occurrenceKey}|${kind}` });
          for (const sub of (subs ?? []).filter((s) => s.user_id === userId)) {
            try {
              await webpush.sendNotification(
                { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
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
    }
  }

  // Tidy the log of reminders older than 3 days.
  if (!dryRun) await db.from("reminders_sent").delete().lt("sent_at", new Date(now.getTime() - 3 * 86_400_000).toISOString());

  return Response.json({ checkedAt: now.toISOString(), reminders: report, sent });
});
