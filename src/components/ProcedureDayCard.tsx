import { Icon } from "./Icon";
import { useEffect, useState, type CSSProperties } from "react";
import { useJourney } from "../lib/journey";
import { daysBetween, nextProcedure, niceDate, niceTime, parseKey, todayKey, type ProcedureKind } from "../lib/treatmentDates";

export const PROCEDURE_CHECKS_KEY = "ivf-procedure-checks";

type Item = { id: string; text: string; note?: string };
type Group = { title: string; items: Item[] };

const SAMPLE_TITLE = "If a partner is giving a sample";

const COLLECTION: Group[] = [
  {
    title: "Before the day",
    items: [
      { id: "trigger", text: "Take the trigger injection at the exact time your clinic gave you", note: "Set two alarms. If anything goes wrong with it, call your clinic straight away." },
      { id: "lift", text: "Arrange a lift home, and someone to stay with you for the rest of the day", note: "You can't drive for 24 hours after sedation." },
      { id: "fasting", text: "Check your fasting time (when to stop eating and drinking)" },
      { id: "nails", text: "Take off nail varnish, make-up, jewellery and piercings" },
      { id: "home", text: "Get the sofa ready: hot water bottle, snacks, something easy to watch" },
    ],
  },
  {
    title: "Bring with you",
    items: [
      { id: "id", text: "Photo ID and any forms the clinic asked for" },
      { id: "clothes", text: "Loose, comfy clothes and warm socks" },
      { id: "pads", text: "Sanitary pads (not tampons) for any spotting afterwards" },
      { id: "phone", text: "Phone charger, and a drink and snack for afterwards" },
      { id: "meds", text: "Your medication list, in case they ask" },
    ],
  },
  {
    title: SAMPLE_TITLE,
    items: [
      { id: "abstain", text: "Follow the clinic's instructions on not ejaculating beforehand", note: "Usually 2 to 5 days. Check what your clinic said." },
      { id: "sample", text: "Know where and when the sample is needed (at the clinic or brought from home)" },
      { id: "partner-id", text: "Bring photo ID too" },
    ],
  },
];

const TRANSFER: Group[] = [
  {
    title: "Before the day",
    items: [
      { id: "support-meds", text: "Keep taking your progesterone and other medication exactly as prescribed" },
      { id: "bladder", text: "Check how much to drink beforehand", note: "Many clinics ask for a comfortably full bladder, as it helps the scan." },
      { id: "no-scent", text: "Skip perfume, scented lotion and strong deodorant, if your clinic asks" },
      { id: "rest-plan", text: "Plan a calm rest of the day, with something nice to look forward to" },
    ],
  },
  {
    title: "Bring with you",
    items: [
      { id: "id", text: "Photo ID and any forms the clinic asked for" },
      { id: "clothes", text: "Comfy clothes and warm socks" },
      { id: "water", text: "A bottle of water" },
      { id: "photo", text: "Ask if you can have a photo of your embryo" },
    ],
  },
  {
    title: "For whoever comes with you",
    items: [
      { id: "come", text: "Check whether they can come into the room with you" },
      { id: "drive", text: "Drive, so you can both just head home and rest" },
    ],
  },
];

type Checks = Record<string, string[]>;

function readChecks(): Checks {
  try {
    const v = JSON.parse(localStorage.getItem(PROCEDURE_CHECKS_KEY) || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

/** Trigger time about 36 hours before collection, as a friendly sentence. */
function triggerHint(date: string, time: string): string | null {
  if (!/^\d{1,2}:\d{2}/.test(time)) return null;
  const [h, m] = time.split(":").map(Number);
  const at = parseKey(date);
  at.setHours(h, m, 0, 0);
  const trig = new Date(at.getTime() - 36 * 3600000);
  const day = trig.toLocaleDateString("en-GB", { weekday: "long" });
  const t = niceTime(`${trig.getHours()}:${String(trig.getMinutes()).padStart(2, "0")}`);
  return `Most clinics time the trigger about 36 hours before collection. For a ${niceTime(time)} collection, that's around ${t} on ${day}. Always use the exact time your clinic gave you.`;
}

const card: CSSProperties = {
  borderRadius: 24,
  background: "linear-gradient(160deg, #fbeff0 0%, #fffdf9 55%)",
  border: "1px solid rgba(166,93,104,0.18)",
  padding: 18,
  boxShadow: "0 10px 24px -22px rgba(51,41,31,0.5)",
};

/**
 * Checklist for egg collection or embryo transfer day.
 * On the home screen it appears from 3 days before (`soon`); on Appointments, for any booked one.
 */
export default function ProcedureDayCard({ soon = false, readOnly = false }: { soon?: boolean; readOnly?: boolean }) {
  const today = todayKey();
  const proc = nextProcedure(today);
  const journey = useJourney();
  const [checks, setChecks] = useState<Checks>(readChecks);
  // On the home screen, open by itself from the day before.
  const [open, setOpen] = useState(() => !!soon && !!proc && daysBetween(today, proc.date) <= 1);

  useEffect(() => {
    const refresh = () => setChecks(readChecks());
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  if (!proc) return null;
  const away = daysBetween(today, proc.date);
  if (soon && away > 3) return null;

  const kind: ProcedureKind = proc.kind;
  const groups = kind === "collection" ? (journey.donorSperm ? COLLECTION.filter((g) => g.title !== SAMPLE_TITLE) : COLLECTION) : TRANSFER;
  const done = new Set(checks[proc.id] ?? []);
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const ticked = groups.reduce((n, g) => n + g.items.filter((i) => done.has(i.id)).length, 0);
  const name = kind === "collection" ? "Egg collection" : "Embryo transfer";
  const when = away === 0 ? "Today" : away === 1 ? "Tomorrow" : `In ${away} days`;
  const hint = kind === "collection" ? triggerHint(proc.date, proc.time) : null;

  const toggle = (id: string) => {
    if (readOnly) return;
    const next = new Set(done);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    const all = { ...readChecks(), [proc.id]: [...next] };
    setChecks(all);
    try {
      localStorage.setItem(PROCEDURE_CHECKS_KEY, JSON.stringify(all));
    } catch {
      /* storage blocked */
    }
  };

  return (
    <section style={card} aria-labelledby="procedure-day-title">
      <p style={{ margin: 0, fontSize: 12, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: "#8f4f5a" }}>
        {when} · {niceDate(proc.date)}{proc.time ? ` · ${niceTime(proc.time)}` : ""}
      </p>
      <h2 id="procedure-day-title" style={{ margin: "6px 0 0", fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.35rem", color: "#33291f" }}>
        {name} checklist
      </h2>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
        <div aria-hidden="true" style={{ flex: 1, height: 6, borderRadius: 999, background: "rgba(166,93,104,0.15)", overflow: "hidden" }}>
          <div style={{ width: `${(ticked / total) * 100}%`, height: "100%", background: "#a65d68", borderRadius: 999, transition: "width .2s" }} />
        </div>
        <span style={{ fontSize: 13, fontWeight: 700, color: "#6f6457" }}>{ticked} of {total} ready</span>
      </div>

      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={false}
          style={{ marginTop: 12, minHeight: 44, padding: "0 18px", border: "1px solid rgba(166,93,104,0.3)", borderRadius: 999, background: "#fffdf9", color: "#8f4f5a", font: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer" }}
        >
          Open checklist
        </button>
      ) : (
        <>
          {hint && (
            <p style={{ margin: "14px 0 0", padding: "10px 12px", borderRadius: 14, background: "#fffdf9", fontSize: 14, lineHeight: 1.5, color: "#4a3f33" }}>
              <Icon name="clock" size={15} /> {hint}
            </p>
          )}
          {groups.map((g) => (
            <div key={g.title} style={{ marginTop: 16 }}>
              <h3 style={{ margin: "0 0 6px", fontSize: 14, fontWeight: 800, color: "#4a3f33" }}>{g.title}</h3>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 4 }}>
                {g.items.map((item) => {
                  const on = done.has(item.id);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={on}
                        aria-disabled={readOnly}
                        onClick={() => toggle(item.id)}
                        style={{ display: "flex", gap: 10, alignItems: "flex-start", width: "100%", padding: "8px 4px", border: "none", background: "none", font: "inherit", textAlign: "left", cursor: readOnly ? "default" : "pointer" }}
                      >
                        <span
                          aria-hidden="true"
                          style={{ flex: "0 0 auto", width: 22, height: 22, marginTop: 1, borderRadius: 7, border: on ? "none" : "2px solid #c99aa2", background: on ? "#a65d68" : "#fffdf9", color: "#fffdf9", display: "grid", placeItems: "center", fontSize: 14, fontWeight: 800 }}
                        >
                          {on ? "✓" : ""}
                        </span>
                        <span>
                          <span style={{ display: "block", fontSize: 15, lineHeight: 1.45, color: on ? "#776a5a" : "#33291f", textDecoration: on ? "line-through" : "none" }}>{item.text}</span>
                          {item.note && <span style={{ display: "block", marginTop: 2, fontSize: 13, lineHeight: 1.45, color: "#6f6457" }}>{item.note}</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          <p style={{ margin: "14px 0 0", fontSize: 13, lineHeight: 1.5, color: "#6f6457" }}>
            Every clinic does things a little differently. If anything here doesn't match what yours told you, go with your clinic.
          </p>
          {(
            <button type="button" onClick={() => setOpen(false)} style={{ marginTop: 6, border: "none", background: "none", padding: "8px 0", font: "inherit", fontSize: 14, fontWeight: 700, color: "#8f4f5a", cursor: "pointer" }}>
              Close checklist
            </button>
          )}
        </>
      )}
    </section>
  );
}
