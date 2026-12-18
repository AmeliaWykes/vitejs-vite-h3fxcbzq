import React, { useEffect, useState } from "react";
import { getPushStatus, sendTestNotification, turnOffPush, turnOnPush, type PushStatus } from "../lib/push";
import { isPartnerMode, otherPersonName, saveOwnSetting, useSync } from "../lib/sync";
import { DEMO } from "../lib/demo";
import { MORNING_LOG_TIMES, REMINDER_SETTINGS_KEY, REMINDER_TIMINGS, readReminderSettings, saveReminderSettings, type ReminderSettings } from "../lib/reminderSettings";
import { Icon } from "./Icon";
import { TimeField } from "./Pickers";

const STYLES = `
  .remind-card {
    display: grid; gap: 12px; margin-bottom: 18px; padding: 18px; border-radius: 24px;
    background: #fffdf9; border: 1px solid rgba(125, 129, 93, 0.16); box-shadow: 0 12px 28px -24px rgba(51, 41, 31, 0.45);
    font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif;
  }
  .remind-top { display: flex; align-items: center; gap: 14px; }
  .remind-icon { flex: 0 0 auto; width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; background: #eef0e3; color: #5f6447; }
  .remind-text { flex: 1; min-width: 0; }
  .remind-text h2 { margin: 0; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.15rem; color: #33291f; }
  .remind-text p { margin: 2px 0 0; font-size: 0.86rem; line-height: 1.45; color: #766858; }
  .remind-switch { position: relative; flex: 0 0 auto; width: 50px; height: 30px; border-radius: 999px; border: none; background: #ddd6c9; cursor: pointer; transition: background 0.2s; padding: 0; }
  .remind-switch::after { content: ""; position: absolute; top: 3px; left: 3px; width: 24px; height: 24px; border-radius: 50%; background: #fffdf9; box-shadow: 0 2px 6px rgba(51, 41, 31, 0.25); transition: transform 0.2s; }
  .remind-switch[aria-checked="true"] { background: #6c7150; }
  .remind-switch[aria-checked="true"]::after { transform: translateX(20px); }
  .remind-switch:disabled { opacity: 0.6; cursor: default; }
  .remind-help { margin: 0; padding: 12px 14px; border-radius: 16px; background: #f3efe5; font-size: 0.86rem; line-height: 1.5; color: #5c4f40; }
  .remind-help strong { color: #33291f; }
  .remind-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
  .remind-link { padding: 0; border: none; background: none; font: inherit; font-size: 0.88rem; font-weight: 700; color: #6c7150; cursor: pointer; }
  .remind-msg { margin: 0; font-size: 0.85rem; color: #6c7150; font-weight: 600; }
  .remind-msg--error { color: #9a3d4a; }
  .remind-settings { display: grid; gap: 14px; padding-top: 14px; border-top: 1px solid rgba(125, 129, 93, 0.14); }
  .remind-label { margin: 0 0 8px; font-size: 0.88rem; font-weight: 700; color: #33291f; }
  .remind-chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .remind-chip {
    min-height: 36px; padding: 0 14px; border-radius: 999px; border: 1px solid rgba(125, 129, 93, 0.28);
    background: #fffdf9; color: #5c4f40; font: inherit; font-size: 0.86rem; font-weight: 700; cursor: pointer;
  }
  .remind-chip[aria-pressed="true"] { background: #6c7150; border-color: #6c7150; color: #fbf8f2; }
  .remind-row { display: flex; align-items: center; gap: 14px; }
  .remind-row .remind-text strong { display: block; font-size: 0.88rem; color: #33291f; }
  .remind-row .remind-text span { display: block; font-size: 0.8rem; line-height: 1.4; color: #776a5a; }
  .remind-settings { gap: 12px; }
  .remind-group { margin: 6px 0 -2px; font-size: 0.7rem; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: #a08a6e; }
  .remind-group:first-child { margin-top: 0; }
  .remind-choice { display: grid; gap: 10px; }
  .remind-choice-icon { flex: 0 0 auto; width: 36px; height: 36px; border-radius: 12px; display: grid; place-items: center; background: #f6f2ea; }
  .remind-sub { padding-left: 50px; }

  /* "How they'll look": pretend phone notifications */
  .rp { display: grid; gap: 10px; padding-top: 14px; border-top: 1px solid rgba(125, 129, 93, 0.14); }
  .rp-intro { margin: 0; font-size: 0.82rem; line-height: 1.45; color: #776a5a; }
  .rp-phone { display: grid; gap: 8px; padding: 12px; border-radius: 22px; background: linear-gradient(160deg, #3b3a33 0%, #2a2925 100%); }
  .rp-note { display: grid; gap: 4px; padding: 10px 12px; border-radius: 16px; background: rgba(250, 247, 240, 0.96); }
  .rp-head { display: flex; align-items: center; gap: 6px; font-size: 0.72rem; color: #6f665a; }
  .rp-app { display: inline-grid; place-items: center; width: 16px; height: 16px; border-radius: 5px; background: #4f5338; }
  .rp-app img { width: 12px; height: 12px; display: block; }
  .rp-title { margin: 0; font-size: 0.92rem; font-weight: 700; color: #22201b; }
  .rp-body { margin: 0; font-size: 0.84rem; line-height: 1.4; color: #4f4a42; }
  .rp-actions { display: flex; gap: 16px; margin-top: 4px; }
  .rp-actions span { font-size: 0.82rem; font-weight: 700; color: #4f5338; }
`;

/** First medication and next appointment, so the examples use the person's own things where possible. */
function exampleBits() {
  let med = { name: "Progesterone", dose: "400 mg", route: "" };
  let appt = { type: "Lining scan", clinic: "" };
  try {
    const meds = JSON.parse(localStorage.getItem("ivf-medications") || "[]");
    const m = Array.isArray(meds) ? meds.find((x) => x && typeof x.name === "string" && x.name.trim()) : null;
    if (m) med = { name: m.name.replace(/\s*\(.*\)\s*$/, "").trim() || m.name, dose: typeof m.dose === "string" ? m.dose : "", route: typeof m.route === "string" ? m.route : "" };
    const appts = JSON.parse(localStorage.getItem("ivf-appointments") || "[]");
    const a = Array.isArray(appts) ? appts.find((x) => x && typeof x.type === "string" && x.type.trim()) : null;
    if (a) appt = { type: a.type.replace(/\s*\(.*\)\s*$/, "").trim() || a.type, clinic: typeof a.clinic === "string" ? a.clinic.trim() : "" };
  } catch {
    /* use the made-up examples */
  }
  return { med, appt };
}

function ReminderPreview({ hideNames, partner, ownerName }: { hideNames: boolean; partner: boolean; ownerName: string }) {
  const { med, appt } = exampleBits();
  const other = otherPersonName();
  const what = [med.name, med.dose].filter(Boolean).join(" ");
  const apptName = hideNames ? "Appointment" : appt.type;
  const where = appt.clinic ? ` at ${appt.clinic}` : "";
  const notes: { title: string; body: string; actions?: string[] }[] = partner
    ? [
        { title: `💊 Reminder for ${ownerName}`, body: hideNames ? `${ownerName}'s 8pm medication is due.` : `${what} is due at 8pm.` },
        { title: `📅 ${ownerName}'s appointment tomorrow`, body: `${apptName} at 9:15am${where}.` },
      ]
    : [
        hideNames
          ? { title: "💊 Time for your medication", body: "Your 8pm dose is due. Open the app to see it.", actions: ["Taken ✓", "Open"] }
          : { title: `💊 ${what}`, body: `Due at 8pm${med.route ? ` · ${med.route}` : ""}`, actions: ["Taken ✓", "Open"] },
        { title: `📅 Tomorrow: ${apptName}`, body: `9:15am${where}. Sleep well 💛` },
      ];
  if (other) notes.push({ title: `💌 ${other} left you a note`, body: "Open the app to read it." });
  return (
    <div className="rp" aria-label="Examples of how reminders look">
      <p className="remind-group" style={{ margin: 0 }}>How they'll look</p>
      <p className="rp-intro">Examples on a phone's lock screen. On Android you can tick a dose off straight from the reminder.</p>
      <div className="rp-phone">
        {notes.map((n) => (
          <div className="rp-note" key={n.title}>
            <div className="rp-head">
              <span className="rp-app" aria-hidden="true"><img src={`${import.meta.env.BASE_URL}notification-badge-96.png`} alt="" /></span>
              Hatch &amp; Bloom · now
            </div>
            <p className="rp-title">{n.title}</p>
            <p className="rp-body">{n.body}</p>
            {n.actions && (
              <div className="rp-actions" aria-hidden="true">
                {n.actions.map((a) => <span key={a}>{a}</span>)}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </svg>
  );
}

/** Medication page card for switching phone reminders on or off on this phone. */
export default function ReminderCard({ onSetUpAccount }: { onSetUpAccount: () => void }) {
  const sync = useSync();
  const partner = isPartnerMode(sync);
  const ownerName = sync.joined?.name ?? "";
  const [status, setStatus] = useState<PushStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [settings, setSettings] = useState<ReminderSettings>(readReminderSettings);
  const updateSettings = (patch: Partial<ReminderSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveReminderSettings(next);
    // A partner's own settings aren't part of the data they're viewing, so save them to their account directly.
    if (partner) void saveOwnSetting(REMINDER_SETTINGS_KEY);
  };

  useEffect(() => {
    if (!sync.session) return;
    let live = true;
    void getPushStatus().then((s) => live && setStatus(s));
    return () => {
      live = false;
    };
  }, [sync.session]);

  const description = partner
    ? `Get reminders on this phone for ${ownerName}'s medication and appointments (whichever they share with you).`
    : "Reminders on this phone for your medication, appointments and when you're running low.";

  const toggle = async () => {
    setBusy(true);
    setMessage(null);
    if (status === "on") {
      await turnOffPush();
      setStatus("off");
      setMessage({ text: "Reminders are off on this phone." });
    } else {
      const err = await turnOnPush();
      const next = await getPushStatus();
      setStatus(next);
      setMessage(err ? { text: err, error: true } : { text: "Reminders are on. You can send yourself a test below." });
    }
    setBusy(false);
  };

  const test = async () => {
    setBusy(true);
    setMessage(null);
    const err = await sendTestNotification();
    setMessage(err ? { text: err, error: true } : { text: "Test sent. It should arrive in a few seconds." });
    setBusy(false);
  };

  const canToggle = status === "on" || status === "off";

  return (
    <div className="remind-card">
      <style>{STYLES}</style>
      <div className="remind-top">
        <span className="remind-icon">
          <BellIcon />
        </span>
        <div className="remind-text">
          <h2>Phone reminders</h2>
          <p>{description}</p>
        </div>
        {sync.session && canToggle && (
          <button
            type="button"
            role="switch"
            aria-checked={status === "on"}
            aria-label="Phone reminders"
            className="remind-switch"
            disabled={busy}
            onClick={() => void toggle()}
          />
        )}
      </div>

      {DEMO && <p className="remind-help">Phone reminders aren't available in the preview. They work in your real app.</p>}
      {!DEMO && !sync.session && (
        <p className="remind-help">
          Reminders need an account, so they can reach your phone even when the app is closed.{" "}
          <button type="button" className="remind-link" onClick={onSetUpAccount}>
            Set up your account →
          </button>
        </p>
      )}
      {sync.session && status === "needs-install" && (
        <p className="remind-help">
          <strong>Add the app to your home screen first.</strong> In Safari, tap the Share button, then "Add to Home
          Screen". Open the app from your home screen and switch reminders on here.
        </p>
      )}
      {sync.session && status === "app-soon" && (
        <p className="remind-help">Phone reminders are coming to the iPhone app very soon.</p>
      )}
      {sync.session && status === "blocked" && (
        <p className="remind-help">
          <strong>Notifications are turned off for this app.</strong> On iPhone: Settings → Notifications → Hatch & Bloom →
          Allow Notifications. Then come back here.
        </p>
      )}
      {sync.session && status === "unsupported" && (
        <p className="remind-help">This browser can't show reminders. Try opening the app from your home screen.</p>
      )}

      {sync.session && status === "on" && (
        <div className="remind-actions">
          <button type="button" className="remind-link" disabled={busy} onClick={() => void test()}>
            Send me a test
          </button>
        </div>
      )}
      {message && <p className={`remind-msg${message.error ? " remind-msg--error" : ""}`} role="status">{message.text}</p>}
      {(sync.session || DEMO) && <NotificationChoices settings={settings} update={updateSettings} partner={partner} ownerName={ownerName} />}
      <ReminderPreview hideNames={settings.hideNames} partner={partner} ownerName={ownerName || "them"} />
    </div>
  );
}

function Choice({ icon, title, text, on, onChange, children }: { icon: string; title: string; text: string; on: boolean; onChange: (v: boolean) => void; children?: React.ReactNode }) {
  return (
    <div className="remind-choice">
      <div className="remind-row">
        <span className="remind-choice-icon"><Icon name={icon} size={19} /></span>
        <div className="remind-text">
          <strong>{title}</strong>
          <span>{text}</span>
        </div>
        <button type="button" role="switch" aria-checked={on} aria-label={title} className="remind-switch" onClick={() => onChange(!on)} />
      </div>
      {on && children}
    </div>
  );
}

const timeLabel = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
};

/** Preset wake-up times, or enter any time. */
function MorningLogTime({ value, onChange }: { value: string; onChange: (t: string) => void }) {
  const preset = (MORNING_LOG_TIMES as readonly string[]).includes(value);
  const [own, setOwn] = useState(!preset);
  return (
    <div className="remind-sub" style={{ display: "grid", gap: 10 }}>
      <div className="remind-chips" role="group" aria-label="Time of reminder">
        {MORNING_LOG_TIMES.map((t) => (
          <button key={t} type="button" className="remind-chip" aria-pressed={!own && value === t} onClick={() => { setOwn(false); onChange(t); }}>
            {timeLabel(t)}
          </button>
        ))}
        <button type="button" className="remind-chip" aria-pressed={own} onClick={() => setOwn(true)}>
          {own && !preset ? timeLabel(value) : "Enter time"}
        </button>
      </div>
      {own && (
        <div>
          <TimeField label="Reminder time" value={value} onChange={(t) => t && onChange(t)} compact />
        </div>
      )}
    </div>
  );
}

/** The notification centre: every kind of notification, each with its own switch. */
function NotificationChoices({ settings, update, partner, ownerName }: { settings: ReminderSettings; update: (p: Partial<ReminderSettings>) => void; partner: boolean; ownerName: string }) {
  const them = partner ? ownerName || "they" : "you";
  return (
    <div className="remind-settings">
      <p className="remind-group">Medication</p>
      <Choice icon="pill" title="Doses" text={partner ? `When ${them} has a dose due, and a nudge if it isn't ticked.` : "Before each dose, and a nudge if it isn't ticked."} on={settings.doses !== false} onChange={(v) => update({ doses: v })}>
        {!partner && (
          <div className="remind-chips remind-sub" role="group" aria-label="How long before each dose">
            {REMINDER_TIMINGS.map((t) => (
              <button key={t.value} type="button" className="remind-chip" aria-pressed={settings.minutesBefore === t.value} onClick={() => update({ minutesBefore: t.value })}>
                {t.label}
              </button>
            ))}
          </div>
        )}
      </Choice>
      <Choice icon="syringe" title="Trigger injection" text="1 hour and 15 minutes before, and a nudge after." on={settings.trigger !== false} onChange={(v) => update({ trigger: v })} />
      <Choice icon="box" title="Running low" text="At 10am when tracked stock has 3 days or less left." on={settings.lowStock} onChange={(v) => update({ lowStock: v })} />

      <p className="remind-group">Appointments</p>
      <Choice icon="calendar" title="Appointment reminders" text="The evening before at 7pm, and 1 hour before." on={settings.appointments} onChange={(v) => update({ appointments: v })} />
      <Choice icon="car" title="Time to leave" text="When it's time to set off, for appointments with a travel time." on={settings.leave !== false} onChange={(v) => update({ leave: v })} />

      <p className="remind-group">Each morning</p>
      <Choice icon="sun" title="Morning summary" text={partner ? `At 8am, ${ownerName || "their"}'s plan for the day: doses and appointments.` : "At 8am, your plan for the day: doses and appointments."} on={settings.morningSummary ?? partner} onChange={(v) => update({ morningSummary: v })} />
      {!partner && (
        <Choice icon="thermometer" title="Log temperature and sleep" text="A gentle reminder to take your temperature before you get up, and log how you slept." on={settings.morningLog !== false} onChange={(v) => update({ morningLog: v })}>
          <MorningLogTime value={settings.morningLogTime ?? "07:30"} onChange={(t) => update({ morningLogTime: t })} />
        </Choice>
      )}

      <p className="remind-group">From each other</p>
      <Choice icon="envelope" title="Notes and messages" text={`When ${otherPersonName() || "the person you link with"} leaves you a note, shares what they need today, is thinking of you, or replies about an appointment.`} on={settings.notes !== false} onChange={(v) => update({ notes: v })} />

      {!partner && (
        <>
          <p className="remind-group">Privacy</p>
          <Choice icon="lock" title="Hide names in reminders" text={'Shows "Time for your medication" or "Appointment" instead, if others can see your phone.'} on={settings.hideNames} onChange={(v) => update({ hideNames: v })} />
        </>
      )}
    </div>
  );
}

/** Whether phone reminders are switched on for this phone (null while checking). */
export function usePushOn(): boolean | null {
  const sync = useSync();
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    if (DEMO || !sync.session) {
      setOn(false);
      return;
    }
    let live = true;
    const check = () => void getPushStatus().then((s) => live && setOn(s === "on"));
    check();
    document.addEventListener("visibilitychange", check);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", check);
    };
  }, [sync.session]);
  return on;
}

const LINE_STYLES = `
  .remind-line {
    display: flex; align-items: center; gap: 10px; width: 100%; margin: 0 0 18px; padding: 10px 14px;
    border-radius: 16px; border: 1px solid rgba(125, 129, 93, 0.16); background: rgba(255, 253, 249, 0.85);
    font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif; font-size: 0.9rem; color: #5c4f40; text-align: left; cursor: pointer;
  }
  .remind-line-icon { flex: 0 0 auto; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; background: #eef0e3; color: #5f6447; }
  .remind-line--off .remind-line-icon { background: #efebe4; color: #776a5a; }
  .remind-line-text { flex: 1; min-width: 0; }
  .remind-line-link { flex: 0 0 auto; font-weight: 700; color: #6c7150; }
`;

/** One line for the Medication and Appointments pages, linking to the Notifications page. */
export function ReminderStatusLine({ onOpen, bare = false }: { onOpen: () => void; bare?: boolean }) {
  const on = usePushOn();
  if (on === null) return null;
  if (bare)
    return (
      <button type="button" className={`med-remind${on ? " is-on" : ""}`} onClick={onOpen}>
        <span className="med-remind__dot" aria-hidden="true" />
        <span className="med-remind__text">{on ? "Reminders on" : "Reminders off"}</span>
        <span className="med-remind__link">{on ? "Settings ›" : "Turn on ›"}</span>
      </button>
    );
  return (
    <button type="button" className={`remind-line${on ? "" : " remind-line--off"}`} onClick={onOpen}>
      <style>{LINE_STYLES}</style>
      <span className="remind-line-icon">
        <BellIcon />
      </span>
      <span className="remind-line-text">{on ? "Reminders are on for this phone" : "Reminders are off on this phone"}</span>
      <span className="remind-line-link">{on ? "Settings ›" : "Turn on ›"}</span>
    </button>
  );
}

/** About me → Notifications. */
export function NotificationsPage({ onSetUpAccount }: { onSetUpAccount: () => void }) {
  return (
    <section aria-labelledby="notifications-title" style={{ fontFamily: '"DM Sans", ui-sans-serif, system-ui, sans-serif' }}>
      <p style={{ margin: 0, color: "#9f6d47", fontWeight: 700, letterSpacing: "0.16em", fontSize: "0.72rem", textTransform: "uppercase" }}>
        About me
      </p>
      <h1
        id="notifications-title"
        style={{ fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "2rem", lineHeight: 1.15, color: "#33291f", margin: "6px 0 6px" }}
      >
        Notifications
      </h1>
      <p style={{ margin: "0 0 18px", color: "#766858", fontSize: "0.98rem", lineHeight: 1.55 }}>
        Pick and choose what you'd like to be notified about.
      </p>
      <ReminderCard onSetUpAccount={onSetUpAccount} />
    </section>
  );
}
