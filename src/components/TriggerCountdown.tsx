import { otherPersonName } from "../lib/sync";
import { Icon } from "./Icon";
import { useEffect, useState, type CSSProperties } from "react";
import { askConfirm, showMessage } from "./ConfirmSheet";
import { DateField, TimeField } from "./Pickers";
import { addDays, COLLECTION_MATCH, daysBetween, niceDate, niceTime, parseKey, todayKey, upcomingAppointments } from "../lib/treatmentDates";

/**
 * The trigger injection: one injection that has to be done at an exact time
 * (usually about 36 hours before egg collection). A big countdown, a "Done" button
 * that records the exact time, and phone reminders 1 hour and 15 minutes before.
 */

export const TRIGGER_KEY = "ivf-trigger";
const CHANGED = "ivf-trigger-updated";
/** Home screen only: the trigger/collection the person chose to hide (comes back if it changes). */
const HIDE_KEY = "ui-trigger-hidden";

export interface Trigger {
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  medicine: string;
  takenAt: string | null; // ISO time it was marked done
}

const MEDICINES = ["Ovitrelle", "Pregnyl", "Gonasi", "Buserelin", "Decapeptyl", "Suprecur"];

export function readTrigger(): Trigger | null {
  try {
    const v = JSON.parse(localStorage.getItem(TRIGGER_KEY) || "null");
    return v && typeof v.date === "string" && typeof v.time === "string" ? { medicine: "", takenAt: null, ...v } : null;
  } catch {
    return null;
  }
}

function writeTrigger(t: Trigger | null) {
  try {
    if (t) localStorage.setItem(TRIGGER_KEY, JSON.stringify(t));
    else localStorage.setItem(TRIGGER_KEY, "null");
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(CHANGED));
}

function useTrigger() {
  const [t, setT] = useState<Trigger | null>(readTrigger);
  useEffect(() => {
    const refresh = () => setT(readTrigger());
    window.addEventListener(CHANGED, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(CHANGED, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return t;
}

function useNow(everyMs = 15000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), everyMs);
    const onVis = () => document.visibilityState === "visible" && setNow(Date.now());
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [everyMs]);
  return now;
}

const at = (date: string, time: string) => {
  const d = parseKey(date);
  const [h, m] = time.split(":").map(Number);
  d.setHours(h || 0, m || 0, 0, 0);
  return d.getTime();
};

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const dayName = (key: string) => {
  const diff = daysBetween(todayKey(), key);
  if (diff === 0) return "today";
  if (diff === 1) return "tomorrow";
  if (diff === -1) return "yesterday";
  return parseKey(key).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
};

function nextCollection() {
  return upcomingAppointments(addDays(todayKey(), -1)).find((a) => COLLECTION_MATCH.test(a.type)) ?? null;
}

/** About 36 hours before collection, as a starting suggestion. */
function suggestedTime(collection: { date: string; time: string } | null) {
  if (!collection || !/^\d{1,2}:\d{2}/.test(collection.time)) return null;
  const d = new Date(at(collection.date, collection.time) - 36 * 3600000);
  return { date: todayKey(d), time: hhmm(d) };
}

function untilText(ms: number) {
  const mins = Math.max(0, Math.round(ms / 60000));
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return `${d} ${d === 1 ? "day" : "days"} ${h} ${h === 1 ? "hr" : "hrs"}`;
  if (h > 0) return `${h} ${h === 1 ? "hr" : "hrs"} ${m} min`;
  return `${m} min`;
}

const S = {
  card: { borderRadius: 26, background: "linear-gradient(160deg, #fbeff0 0%, #fffdf9 60%)", border: "1px solid rgba(166,93,104,0.2)", padding: 20, boxShadow: "0 12px 28px -22px rgba(51,41,31,0.55)" } as CSSProperties,
  eyebrow: { margin: 0, fontSize: 12, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: "#8a4a55" } as CSSProperties,
  big: { margin: "6px 0 0", fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.7rem", lineHeight: 1.2, color: "#33291f" } as CSSProperties,
  p: { margin: "6px 0 0", fontSize: 15, lineHeight: 1.55, color: "#4a3f33" } as CSSProperties,
  small: { margin: "8px 0 0", fontSize: 13, lineHeight: 1.5, color: "#6f6457" } as CSSProperties,
  btn: { minHeight: 50, padding: "0 20px", border: "none", borderRadius: 999, background: "#8a4a55", color: "#fffdf9", font: "inherit", fontSize: 16, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  btn2: { minHeight: 46, padding: "0 18px", border: "none", borderRadius: 999, background: "#6c7150", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  link: { border: "none", background: "none", padding: "8px 0", font: "inherit", fontSize: 14, fontWeight: 700, color: "#5f6447", cursor: "pointer" } as CSSProperties,
  chip: { border: "1px solid rgba(125,129,93,0.3)", background: "#fffdf9", borderRadius: 999, padding: "6px 12px", font: "inherit", fontSize: 13, fontWeight: 700, color: "#5f6447", cursor: "pointer" } as CSSProperties,
  input: { width: "100%", boxSizing: "border-box", minHeight: 46, padding: "10px 12px", borderRadius: 14, border: "1px solid rgba(125,129,93,0.3)", background: "#fffdf9", font: "inherit", fontSize: 16, color: "#33291f" } as CSSProperties,
};

/**
 * `soon`: home screen mode, only shown from 5 days before egg collection (or once a time is
 * set) until the day after collection. Without it (Medication page), shown whenever egg
 * collection is coming up or a time is set.
 */
export default function TriggerCountdown({ soon = false, partnerView = false, hideable = soon }: { soon?: boolean; partnerView?: boolean; hideable?: boolean }) {
  const trigger = useTrigger();
  const now = useNow();
  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [medicine, setMedicine] = useState("");
  const [hiddenSig, setHiddenSig] = useState<string | null>(() => {
    try {
      return localStorage.getItem(HIDE_KEY);
    } catch {
      return null;
    }
  });

  const collection = nextCollection();
  const today = todayKey();
  const triggerAt = trigger ? at(trigger.date, trigger.time) : null;

  // When to show. On the home screen it's kept tight: from 5 days before until about
  // 12 hours after the trigger (or after marking it done), and it can be hidden.
  const HOUR = 3600000;
  const takenMs = trigger?.takenAt ? new Date(trigger.takenAt).getTime() : null;
  const triggerRelevant =
    triggerAt !== null &&
    (soon
      ? triggerAt - now <= 5 * 86400000 && now < (takenMs ?? triggerAt) + 12 * HOUR
      : now < triggerAt + 3 * 86400000);
  const collectionSoon = Boolean(collection && daysBetween(today, collection.date) <= (soon ? 5 : 21) && collection.date >= today);
  const signature = triggerRelevant && trigger ? `t:${trigger.date}T${trigger.time}:${trigger.takenAt ? "done" : ""}` : collection ? `c:${collection.date}` : "";
  if (hideable && hiddenSig !== null && hiddenSig === signature && !editing) return null;
  if (!triggerRelevant && !collectionSoon && !editing) return null;
  if (partnerView && !triggerRelevant) return null;

  const hideFromHome = () => {
    try {
      localStorage.setItem(HIDE_KEY, signature);
    } catch {
      /* fine */
    }
    setHiddenSig(signature);
  };
  const hideButton = hideable ? (
    <button
      type="button"
      onClick={hideFromHome}
      aria-label="Hide this card from the home screen"
      style={{ position: "absolute", top: 10, right: 10, width: 36, height: 36, border: "none", borderRadius: 999, background: "rgba(255,253,249,0.8)", color: "#776a5a", fontSize: 16, cursor: "pointer" }}
    >
      ✕
    </button>
  ) : null;

  const startEdit = () => {
    const sug = suggestedTime(collection);
    setDate(trigger?.date ?? sug?.date ?? "");
    setTime(trigger?.time ?? sug?.time ?? "");
    setMedicine(trigger?.medicine ?? "");
    setEditing(true);
  };

  const save = () => {
    if (!date || !time) return;
    const changed = !trigger || trigger.date !== date || trigger.time !== time;
    writeTrigger({ date, time, medicine: medicine.trim(), takenAt: changed ? null : trigger?.takenAt ?? null });
    setEditing(false);
    showMessage("Trigger time saved");
  };

  const markDone = () => {
    if (!trigger) return;
    writeTrigger({ ...trigger, takenAt: new Date().toISOString() });
    showMessage("Done. Well done.");
  };

  const undoDone = async () => {
    if (!trigger) return;
    const ok = await askConfirm({ title: "Mark as not done?", body: "This clears the time you recorded.", yes: "Clear it" });
    if (ok) writeTrigger({ ...trigger, takenAt: null });
  };

  const remove = async () => {
    const ok = await askConfirm({ title: "Remove the trigger time?", yes: "Remove", danger: true });
    if (ok) {
      writeTrigger(null);
      setEditing(false);
    }
  };

  const collectionLine = collection
    ? `Egg collection: ${dayName(collection.date)}${collection.time ? ` at ${niceTime(collection.time)}` : ""}`
    : null;

  if (editing) {
    const sug = suggestedTime(collection);
    return (
      <section style={S.card} aria-labelledby="trigger-title">
        <p style={S.eyebrow}>Trigger injection</p>
        <h2 id="trigger-title" style={{ ...S.big, fontSize: "1.4rem" }}>When is your trigger?</h2>
        <p style={S.p}>Enter the exact date and time your clinic gave you.</p>
        {sug && (
          <p style={S.small}>
            For a {niceTime(collection!.time)} collection, 36 hours before is {niceTime(sug.time)} {dayName(sug.date)}. Only use this if your clinic said 36 hours.
          </p>
        )}
        <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
          <DateField label="Trigger date" value={date} onChange={setDate} required quick={[]} />
          <TimeField label="Trigger time" value={time} onChange={setTime} />
          <label style={{ display: "grid", gap: 6, fontSize: 14, fontWeight: 700, color: "#4a3f33" }}>
            Medicine (optional)
            <input value={medicine} onChange={(e) => setMedicine(e.target.value)} placeholder="e.g. Ovitrelle" style={S.input} />
          </label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {MEDICINES.map((m) => (
              <button key={m} type="button" style={S.chip} onClick={() => setMedicine(m)} aria-pressed={medicine === m}>
                {m}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <button type="button" style={S.btn2} onClick={save} disabled={!date || !time}>Save trigger time</button>
            <button type="button" style={S.link} onClick={() => setEditing(false)}>Cancel</button>
            {trigger && (
              <button type="button" style={{ ...S.link, color: "#a65d68", marginLeft: "auto" }} onClick={() => void remove()}>
                Remove
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  if (!trigger || triggerAt === null || !triggerRelevant) {
    if (soon && !collectionSoon) return null;
    return (
      <section style={{ ...S.card, position: "relative" }} aria-labelledby="trigger-title">
        {hideButton}
        <p style={S.eyebrow}>Trigger injection</p>
        <h2 id="trigger-title" style={{ ...S.big, fontSize: "1.4rem" }}>Got your trigger time?</h2>
        <p style={S.p}>
          Your clinic will give you an exact time for your trigger injection, usually about 36 hours before egg collection. Add it here for a countdown and reminders.
        </p>
        {collectionLine && <p style={S.small}>{collectionLine}</p>}
        <button type="button" style={{ ...S.btn2, width: "100%", marginTop: 14 }} onClick={startEdit}>
          Add trigger time
        </button>
      </section>
    );
  }

  const what = trigger.medicine || "trigger injection";
  const left = triggerAt - now;
  const taken = trigger.takenAt ? new Date(trigger.takenAt) : null;
  const when = `${niceTime(trigger.time)} ${dayName(trigger.date)}`;

  let heading: string;
  let body: string;
  if (taken) {
    heading = "Trigger done";
    const off = Math.round((taken.getTime() - triggerAt) / 60000);
    body = `You marked it done at ${niceTime(hhmm(taken))} ${dayName(todayKey(taken))}${Math.abs(off) <= 1 ? ", right on time" : ""}. Your clinic may ask for this time.`;
  } else if (left > 5 * 60000) {
    heading = `In ${untilText(left)}`;
    body = `${what[0].toUpperCase()}${what.slice(1)} at ${when}.`;
  } else if (left > -15 * 60000) {
    heading = "It's time now";
    body = `Your ${what} is due at ${niceTime(trigger.time)}. Tap Done once you've had it.`;
  } else {
    heading = "Did you have it?";
    body = `Your ${what} was due at ${when}. If it's been missed or something went wrong, call your clinic straight away.`;
  }

  return (
    <section style={{ ...S.card, position: "relative" }} aria-labelledby="trigger-title" aria-live="polite">
      {hideButton}
      <p style={S.eyebrow}>Trigger injection{trigger.medicine && !taken ? ` · ${trigger.medicine}` : ""}</p>
      <h2 id="trigger-title" style={S.big}>{heading}</h2>
      <p style={S.p}>{body}</p>
      {collectionLine && <p style={S.small}>{collectionLine}</p>}

      {!taken && left < 3 * 3600000 && (
        <p style={S.small}>Have everything ready: the pen or syringe, a sharps bin, and an alarm set as a backup.</p>
      )}

      {!taken && left < 6 * 3600000 && (
        <button type="button" style={{ ...S.btn, width: "100%", marginTop: 14 }} onClick={markDone}>
          Done: I've had it
        </button>
      )}

      <div style={{ display: "flex", gap: 16, marginTop: 6, flexWrap: "wrap" }}>
        {taken ? (
          <button type="button" style={S.link} onClick={() => void undoDone()}>Not done yet?</button>
        ) : (
          !partnerView && <button type="button" style={S.link} onClick={startEdit}>Change time</button>
        )}
      </div>

      {!taken && left > 0 && (
        <p style={S.small}>
          Phone reminders come 1 hour and 15 minutes before{partnerView ? "" : ` (to ${otherPersonName() || "the person you link with"} too, if you share Medication)`}, if reminders are switched on.
        </p>
      )}
    </section>
  );
}
