import { useMemo, useState, type CSSProperties } from "react";
import { showMessage } from "./ConfirmSheet";
import { niceTime, procedureKind, todayKey, upcomingAppointments } from "../lib/treatmentDates";

/** Turns upcoming appointments into a message for a manager, to ask for time off. */

function howLong(type: string): string {
  const kind = procedureKind(type);
  if (kind === "collection") return "full day, as it's done under sedation";
  if (kind === "transfer") return "half a day";
  if (/scan|ultrasound|blood|test|labs|screening/i.test(type)) return "about 1 to 2 hours";
  return "a few hours";
}

const longDate = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
};

function readName(): string {
  try {
    return JSON.parse(localStorage.getItem("ivf-profile") || "{}").preferredName || "";
  } catch {
    return "";
  }
}

const css = `
  .toff { max-width: 680px; margin: 0 auto; padding: 24px 18px 130px; font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif; color: #33291f; }
  .toff h1 { margin: 4px 0 6px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 2rem; line-height: 1.1; }
  .toff .eyebrow { margin: 0; color: #8a5a37; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; }
  .toff .intro { margin: 0 0 16px; color: #6f6457; font-size: 0.95rem; line-height: 1.55; }
  .toff .card { background: #fffdf9; border: 1px solid rgba(125,129,93,0.18); border-radius: 22px; padding: 16px; margin-bottom: 14px; }
  .toff h2 { margin: 0 0 8px; font-size: 0.78rem; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #5f6447; }
  .toff .row { display: flex; gap: 10px; align-items: flex-start; width: 100%; padding: 9px 2px; border: none; background: none; font: inherit; text-align: left; cursor: pointer; }
  .toff .row strong { display: block; font-size: 15px; color: #33291f; }
  .toff .row span.sub { display: block; font-size: 13px; color: #6f6457; }
  .toff textarea { display: block; width: 100%; box-sizing: border-box; padding: 12px 14px; border-radius: 14px; border: 1px solid rgba(125,129,93,0.3); background: #fbf8f2; font: inherit; font-size: 15px; line-height: 1.55; color: #33291f; resize: vertical; }
  .toff .btn { width: 100%; min-height: 50px; margin-top: 12px; border: none; border-radius: 999px; background: #6c7150; color: #fbf8f2; font: inherit; font-size: 1rem; font-weight: 700; cursor: pointer; }
  .toff .small { margin: 0; color: #6f6457; font-size: 0.86rem; line-height: 1.55; }
  .toff .back { border: none; background: none; padding: 6px 0; margin-bottom: 8px; font: inherit; font-size: 0.95rem; font-weight: 700; color: #5f6447; cursor: pointer; }
`;

function Box({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      style={{ flex: "0 0 auto", width: 22, height: 22, marginTop: 1, borderRadius: 7, border: on ? "none" : "2px solid #a9b08a", background: on ? "#6c7150" : "#fffdf9", color: "#fffdf9", display: "grid", placeItems: "center", fontSize: 14, fontWeight: 800 }}
    >
      {on ? "✓" : ""}
    </span>
  );
}

export default function TimeOffPlanner({ onBack }: { onBack: () => void }) {
  const appts = useMemo(() => upcomingAppointments(todayKey()), []);
  const [left, setLeft] = useState<Set<string>>(new Set());
  const [sayIvf, setSayIvf] = useState(false);
  const [withLength, setWithLength] = useState(true);
  const [edited, setEdited] = useState<string | null>(null);
  const name = readName();

  const chosen = appts.filter((a) => !left.has(a.id));

  const message = useMemo(() => {
    const what = sayIvf ? "appointments for my fertility (IVF) treatment" : "medical appointments";
    const lines = chosen.map((a) => {
      const time = a.time ? ` at ${niceTime(a.time)}` : "";
      const length = withLength ? ` (${sayIvf ? `${a.type}, ` : ""}${howLong(a.type)})` : sayIvf ? ` (${a.type})` : "";
      return `• ${longDate(a.date)}${time}${length}`;
    });
    return [
      "Hi,",
      "",
      `I have some ${what} coming up, and wanted to let you know as early as I can:`,
      "",
      ...lines,
      "",
      "Dates can sometimes change at short notice, so I'll keep you updated as soon as I know. I'm happy to talk about how to cover my work or make up the time.",
      "",
      "Thank you,",
      name || "",
    ]
      .join("\n")
      .trimEnd();
  }, [chosen, sayIvf, withLength, name]);

  const text = edited ?? message;

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showMessage("Copied. Paste it into an email or message.");
    } catch {
      showMessage("Couldn't copy. You can select the text and copy it yourself.");
    }
  };

  const toggle = (id: string) => {
    setEdited(null);
    setLeft((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const opt: CSSProperties = { fontSize: 15, color: "#33291f" };

  return (
    <section className="toff" aria-labelledby="toff-title">
      <style>{css}</style>
      <button type="button" className="back" onClick={onBack}>← Appointments</button>
      <p className="eyebrow">Work</p>
      <h1 id="toff-title">Time off work</h1>
      <p className="intro">Pick the appointments you need time off for, and we'll write a message for your manager. You choose how much to say.</p>

      {appts.length === 0 ? (
        <div className="card">
          <p className="small">You don't have any upcoming appointments yet. Add them on the Appointments page, then come back here.</p>
        </div>
      ) : (
        <>
          <div className="card">
            <h2>Appointments</h2>
            {appts.map((a) => {
              const on = !left.has(a.id);
              return (
                <button key={a.id} type="button" className="row" role="checkbox" aria-checked={on} onClick={() => toggle(a.id)}>
                  <Box on={on} />
                  <span>
                    <strong>{a.type}</strong>
                    <span className="sub">
                      {longDate(a.date)}
                      {a.time ? `, ${niceTime(a.time)}` : ""} · {howLong(a.type)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="card">
            <h2>What to say</h2>
            <button type="button" className="row" role="checkbox" aria-checked={sayIvf} onClick={() => { setSayIvf((v) => !v); setEdited(null); }}>
              <Box on={sayIvf} />
              <span>
                <span style={opt}>Mention it's for IVF</span>
                <span className="sub">Leave this off to just say "medical appointments". It's up to you how much you share.</span>
              </span>
            </button>
            <button type="button" className="row" role="checkbox" aria-checked={withLength} onClick={() => { setWithLength((v) => !v); setEdited(null); }}>
              <Box on={withLength} />
              <span>
                <span style={opt}>Say roughly how long each one takes</span>
              </span>
            </button>
          </div>

          <div className="card">
            <h2>Your message</h2>
            <textarea value={text} onChange={(e) => setEdited(e.target.value)} rows={Math.min(18, text.split("\n").length + 2)} aria-label="Message to your manager" />
            <p className="small" style={{ marginTop: 6 }}>You can change anything before you send it.</p>
            <button type="button" className="btn" onClick={() => void share()} disabled={!chosen.length}>
              Share or copy message
            </button>
          </div>
        </>
      )}

      <div className="card">
        <h2>Good to know</h2>
        <p className="small">
          In the UK there's no legal right to time off for IVF appointments, but many employers have a fertility or medical leave policy, so it's worth asking HR.
          From the day an embryo is transferred, you're protected by pregnancy discrimination law. Acas has more guidance on IVF at work.
        </p>
      </div>
    </section>
  );
}
