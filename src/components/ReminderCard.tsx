import { useEffect, useState } from "react";
import { getPushStatus, sendTestNotification, turnOffPush, turnOnPush, type PushStatus } from "../lib/push";
import { isPartnerMode, saveOwnSetting, useSync } from "../lib/sync";
import { DEMO } from "../lib/demo";
import { REMINDER_SETTINGS_KEY, REMINDER_TIMINGS, readReminderSettings, saveReminderSettings, type ReminderSettings } from "../lib/reminderSettings";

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
`;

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
      {sync.session && status === "blocked" && (
        <p className="remind-help">
          <strong>Notifications are turned off for this app.</strong> On iPhone: Settings → Notifications → IVF Support →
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
      {sync.session && partner && (
        <div className="remind-settings">
          <div className="remind-row">
            <div className="remind-text">
              <strong>Morning summary</strong>
              <span>{partner ? `At 8am, ${ownerName}'s plan for the day: doses and appointments.` : "At 8am, your plan for the day: doses and appointments."}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.morningSummary ?? partner}
              aria-label="Morning summary"
              className="remind-switch"
              onClick={() => updateSettings({ morningSummary: !(settings.morningSummary ?? partner) })}
            />
          </div>
        </div>
      )}
      {sync.session && !partner && (
        <div className="remind-settings">
          <div className="remind-row">
            <div className="remind-text">
              <strong>Morning summary</strong>
              <span>{partner ? `At 8am, ${ownerName}'s plan for the day: doses and appointments.` : "At 8am, your plan for the day: doses and appointments."}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.morningSummary ?? partner}
              aria-label="Morning summary"
              className="remind-switch"
              onClick={() => updateSettings({ morningSummary: !(settings.morningSummary ?? partner) })}
            />
          </div>

          <div>
            <p className="remind-label" id="remind-timing">Remind me before each dose</p>
            <div className="remind-chips" role="group" aria-labelledby="remind-timing">
              {REMINDER_TIMINGS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  className="remind-chip"
                  aria-pressed={settings.minutesBefore === t.value}
                  onClick={() => updateSettings({ minutesBefore: t.value })}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div className="remind-row">
            <div className="remind-text">
              <strong>Appointment reminders</strong>
              <span>The evening before at 7pm, and 1 hour before.</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.appointments}
              aria-label="Appointment reminders"
              className="remind-switch"
              onClick={() => updateSettings({ appointments: !settings.appointments })}
            />
          </div>
          <div className="remind-row">
            <div className="remind-text">
              <strong>Running low alerts</strong>
              <span>At 10am when a medication you track stock for has 3 days or less left.</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.lowStock}
              aria-label="Running low alerts"
              className="remind-switch"
              onClick={() => updateSettings({ lowStock: !settings.lowStock })}
            />
          </div>
          <div className="remind-row">
            <div className="remind-text">
              <strong>Hide names in reminders</strong>
              <span>Shows "Time for your medication" or "Appointment" instead, if others can see your phone.</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.hideNames}
              aria-label="Hide names in reminders"
              className="remind-switch"
              onClick={() => updateSettings({ hideNames: !settings.hideNames })}
            />
          </div>
        </div>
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
        Choose what you're reminded about. These settings are for this phone.
      </p>
      <ReminderCard onSetUpAccount={onSetUpAccount} />
    </section>
  );
}
