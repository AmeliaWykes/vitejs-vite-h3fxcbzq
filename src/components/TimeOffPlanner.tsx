import { BackIcon } from "./PageBack";
import { useMemo, useState, type CSSProperties } from "react";
import { showMessage } from "./ConfirmSheet";
import { niceTime, procedureKind, todayKey, upcomingAppointments } from "../lib/treatmentDates";

/** Turns upcoming appointments into a message for a manager, to ask for time off. */

function howLong(type: string): string {
  const kind = procedureKind(type);
  if (kind === "collection") return "full day, as it's done under sedation";
  if (kind === "transfer") return "half a day";
  if (/scan|ultrasound|blood|test|labs|screening|acupunct/i.test(type)) return "about 1 to 2 hours";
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

const STYLES = [
  { id: "simple", label: "Short and simple" },
  { id: "friendly", label: "Friendly" },
  { id: "formal", label: "Formal, for HR" },
  { id: "flexible", label: "Ask to work flexibly" },
] as const;
type StyleId = (typeof STYLES)[number]["id"];

function buildMessage(o: { style: StyleId; forPartner: boolean; sayIvf: boolean; lines: string[]; name: string }): string {
  const { style, forPartner, sayIvf, lines, name } = o;
  const what = forPartner
    ? sayIvf
      ? "appointments for my partner's fertility (IVF) treatment, which I'd like to be there for"
      : "medical appointments I need to go to with my partner"
    : sayIvf
      ? "appointments for my fertility (IVF) treatment"
      : "medical appointments";
  const sign = ["", style === "formal" ? "Kind regards," : "Thank you,", name].join("\n");
  const list = ["", ...lines, ""];
  if (style === "simple") {
    return ["Hi,", "", `I need time off for some ${what}:`, ...list, "I'll let you know if anything changes.", sign].join("\n").trimEnd();
  }
  if (style === "formal") {
    return [
      "Dear [name],",
      "",
      `I'm writing to request time off for ${what} on the following dates:`,
      ...list,
      "These dates are set by the clinic and can sometimes change at short notice. I'll update you as soon as I know of any changes.",
      "",
      "Please could you let me know whether this time should be recorded as medical leave, annual leave or unpaid leave, and whether we have a fertility or medical appointments policy I should follow?",
      "",
      "I'd be grateful if this could be kept confidential.",
      sign,
    ].join("\n").trimEnd();
  }
  if (style === "flexible") {
    return [
      "Hi,",
      "",
      `I have some ${what} coming up:`,
      ...list,
      "Rather than taking whole days off, I'd like to work flexibly around them if that's okay, for example starting later, working from home that day, or making the time up later in the week.",
      "",
      "Dates can change at short notice, so I'll keep you posted. Happy to chat about what works best for the team.",
      sign,
    ].join("\n").trimEnd();
  }
  return [
    "Hi,",
    "",
    `I hope you're well. I have some ${what} coming up, and wanted to let you know as early as I can:`,
    ...list,
    "Dates can sometimes change at short notice, so I'll keep you updated as soon as I know. I'm happy to talk about how to cover my work or make up the time.",
    sign,
  ].join("\n").trimEnd();
}

/** Expected start of the new right to leave after pregnancy loss before 24 weeks (Employment Rights Act 2025). */
const LOSS_LEAVE_FROM = "2027-04-01";

function lossMessage(o: { forPartner: boolean; name: string; lawInForce: boolean }): string {
  const { forPartner, name, lawInForce } = o;
  const what = forPartner ? "My partner and I have had a pregnancy loss" : "I've had a pregnancy loss";
  const ask = lawInForce
    ? "I'd like to take pregnancy loss leave, which I understand is up to 2 weeks. I'll confirm the days I need as soon as I can."
    : "I'd like to take some time off to recover. Please could you let me know what leave I can take, for example compassionate, sick or annual leave?";
  return [
    "Hi,",
    "",
    `${what} (an unsuccessful IVF embryo transfer), and I need some time away from work.`,
    "",
    ask,
    "",
    "I'd rather not go into details, and I'd be grateful if this could be kept confidential. Thank you for understanding.",
    "",
    name,
  ]
    .join("\n")
    .trimEnd();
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
  .toff .chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 4px 0 6px; }
  .toff .chip { min-height: 40px; padding: 0 14px; border-radius: 999px; border: 1px solid rgba(125,129,93,0.3); background: #fffdf9; font: inherit; font-size: 14px; font-weight: 700; color: #4a3f33; cursor: pointer; }
  .toff .chip[aria-pressed="true"] { background: #33291f; border-color: #33291f; color: #fbf8f2; }
  .toff .loss { background: linear-gradient(165deg, #efe9f3 0%, #fffdf9 100%); }
  .toff .loss ul { list-style: disc; margin: 8px 0 0; padding-left: 20px; color: #4a3f33; font-size: 0.9rem; line-height: 1.6; }
  .toff .back { position: relative; display: inline-grid; place-items: center; width: 42px; height: 42px; padding: 0; border-radius: 999px; border: 1px solid rgba(125,129,93,0.22); background: rgba(255,253,249,0.85); margin-bottom: 8px; color: #5f6447; cursor: pointer; }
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
  const [style, setStyle] = useState<StyleId>("friendly");
  const [forPartner, setForPartner] = useState(false);
  const [lossOpen, setLossOpen] = useState(false);
  const [lossEdited, setLossEdited] = useState<string | null>(null);
  const name = readName();
  const lawInForce = todayKey() >= LOSS_LEAVE_FROM;
  const lossText = lossEdited ?? lossMessage({ forPartner, name, lawInForce });

  const chosen = appts.filter((a) => !left.has(a.id));

  const message = useMemo(() => {
    const lines = chosen.map((a) => {
      const time = a.time ? ` at ${niceTime(a.time)}` : "";
      const length = withLength ? ` (${sayIvf ? `${a.type}, ` : ""}${howLong(a.type)})` : sayIvf ? ` (${a.type})` : "";
      return `• ${longDate(a.date)}${time}${length}`;
    });
    return buildMessage({ style, forPartner, sayIvf, lines, name });
  }, [chosen, sayIvf, withLength, name, style, forPartner]);

  const text = edited ?? message;

  const share = async (text: string) => {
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
      <button type="button" className="back" onClick={onBack}><BackIcon label="Appointments" /></button>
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
            <div className="chips" role="group" aria-label="Who the time off is for">
              <button type="button" className="chip" aria-pressed={!forPartner} onClick={() => { setForPartner(false); setEdited(null); }}>For my treatment</button>
              <button type="button" className="chip" aria-pressed={forPartner} onClick={() => { setForPartner(true); setEdited(null); }}>To support my partner</button>
            </div>
            <div className="chips" role="group" aria-label="Message style">
              {STYLES.map((st) => (
                <button key={st.id} type="button" className="chip" aria-pressed={style === st.id} onClick={() => { setStyle(st.id); setEdited(null); }}>
                  {st.label}
                </button>
              ))}
            </div>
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
            <button type="button" className="btn" onClick={() => void share(text)} disabled={!chosen.length}>
              Share or copy message
            </button>
          </div>
        </>
      )}

      <div className="card loss">
        <h2>If a transfer doesn't work</h2>
        <p className="small">
          {lawInForce
            ? "You have a legal right to time off after a pregnancy loss before 24 weeks, and that includes an unsuccessful embryo transfer."
            : "From April 2027, there's expected to be a new legal right to time off after a pregnancy loss before 24 weeks, and that includes an unsuccessful embryo transfer."}
        </p>
        <ul>
          <li>Up to 2 weeks' leave. By law it's unpaid, but some employers pay it, so check your policy.</li>
          <li>Partners can take it too.</li>
          <li>You can take it in one go or as separate days, within 56 weeks of the loss.</li>
          <li>You don't have to show your employer any proof.</li>
          <li>It covers a transfer that doesn't work. It doesn't cover embryos that don't make it to transfer.</li>
        </ul>
        {!lawInForce && (
          <p className="small" style={{ marginTop: 8 }}>
            Until then, there's no set right to this leave, so you might use sick leave, compassionate leave or annual leave. The details may change before it starts, so check gov.uk or Acas nearer the time.
          </p>
        )}
        {!lossOpen ? (
          <button type="button" className="btn" style={{ background: "#5b5480" }} onClick={() => setLossOpen(true)}>
            Write a message to my manager
          </button>
        ) : (
          <div style={{ marginTop: 12 }}>
            <textarea value={lossText} onChange={(e) => setLossEdited(e.target.value)} rows={Math.min(14, lossText.split("\n").length + 2)} aria-label="Message about pregnancy loss leave" />
            <p className="small" style={{ marginTop: 6 }}>Change anything you like. You don't have to say more than you want to.</p>
            <button type="button" className="btn" style={{ background: "#5b5480" }} onClick={() => void share(lossText)}>
              Share or copy message
            </button>
          </div>
        )}
      </div>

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
