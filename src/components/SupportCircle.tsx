import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import {
  CIRCLE_EVENT,
  HOW_TO_SUPPORT_US,
  STARTERS,
  addPerson,
  ago,
  deleteUpdate,
  lastTold,
  readCircle,
  recordUpdate,
  removePerson,
  shareText,
} from "../lib/circle";

/**
 * Support circle: keep family and friends in the loop by WhatsApp or text,
 * and remember who you've told what. Stays on this phone.
 */
export default function SupportCircle() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const refresh = () => setTick((n) => n + 1);
    window.addEventListener(CIRCLE_EVENT, refresh);
    return () => window.removeEventListener(CIRCLE_EVENT, refresh);
  }, []);

  const data = readCircle();
  const told = lastTold(data);
  const [newName, setNewName] = useState("");
  const [editingPeople, setEditingPeople] = useState(false);
  const [text, setText] = useState("");
  const [to, setTo] = useState<string[]>([]);
  const [sent, setSent] = useState("");
  const [copied, setCopied] = useState(false);
  const [openUpdate, setOpenUpdate] = useState<string | null>(null);
  const [tab, setTab] = useState(STARTERS[0].group);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const addStarter = (s: string) => {
    setSent("");
    setText((t) => (t.trim() ? `${t.trim()} ${s}` : s));
  };
  const toggle = (id: string) => setTo((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const allOn = data.people.length > 0 && to.length === data.people.length;

  const send = async (via: "share" | "whatsapp" | "sms") => {
    if (!text.trim()) return;
    const ok = await shareText(text.trim(), via);
    if (!ok) return;
    recordUpdate(text, to);
    const names = data.people.filter((p) => to.includes(p.id)).map((p) => p.name);
    setSent(names.length ? `Saved. You've noted that ${andList(names)} ${names.length === 1 ? "has" : "have"} been told.` : "Saved to your updates below.");
    setText("");
    setTo([]);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text.trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <section className="circle" aria-labelledby="circle-title">
      <header>
        <h1 id="circle-title">Support circle</h1>
        <p className="circle-intro">
          Keep the people who matter in the loop, without telling the story ten times. Updates go by WhatsApp or text, so they don't need the app. Your circle stays on this phone.
        </p>
      </header>

      <div className="circle-card">
        <div className="circle-row">
          <h2>Your people</h2>
          {data.people.length > 0 && (
            <button type="button" className="circle-link" onClick={() => setEditingPeople(!editingPeople)}>{editingPeople ? "Done" : "Edit"}</button>
          )}
        </div>
        {data.people.length === 0 && <p className="circle-muted">Add the people you'd like to keep updated, like Mum, your best friend or your manager.</p>}
        <ul className="circle-people">
          {data.people.map((p) => (
            <li key={p.id} className="circle-person">
              <span className="circle-avatar" aria-hidden="true">{p.name.charAt(0).toUpperCase()}</span>
              <span className="circle-person__text">
                <strong>{p.name}</strong>
                <span>{told[p.id] ? `Last updated ${ago(told[p.id])}` : "Not updated yet"}</span>
              </span>
              {editingPeople && (
                <button type="button" className="circle-link circle-link--danger" onClick={() => removePerson(p.id)} aria-label={`Remove ${p.name}`}>Remove</button>
              )}
            </li>
          ))}
        </ul>
        <form
          className="circle-add"
          onSubmit={(e) => {
            e.preventDefault();
            addPerson(newName);
            setNewName("");
          }}
        >
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Add someone, e.g. Mum" maxLength={40} aria-label="Name" />
          <button type="submit" className="circle-btn" disabled={!newName.trim()}>Add</button>
        </form>
      </div>

      <div className="circle-card">
        <h2>Write an update</h2>
        <p className="circle-muted">Tap to add some words, then change them however you like.</p>
        <div className="circle-tabs" role="tablist" aria-label="Ideas">
          {STARTERS.map(({ group }) => (
            <button key={group} type="button" role="tab" aria-selected={tab === group} className="circle-tab" onClick={() => setTab(group)}>{group}</button>
          ))}
        </div>
        <div className="circle-chips" role="tabpanel" aria-label={tab}>
          {(STARTERS.find((g) => g.group === tab) ?? STARTERS[0]).items.map((st) => (
            <button key={st} type="button" className="circle-chip" onClick={() => addStarter(st)}>{st}</button>
          ))}
        </div>
        <button type="button" className="circle-link" style={{ marginTop: 4 }} onClick={() => { setSent(""); setText(HOW_TO_SUPPORT_US); }}>
          <Icon name="note" size={15} color="inherit" /> Use our "how to support us" message
        </button>
        <textarea className="circle-text" value={text} onChange={(e) => { setText(e.target.value); setSent(""); }} rows={text.length > 200 ? 10 : 4} placeholder="Your update" aria-label="Your update" />

        {data.people.length > 0 && (
          <>
            <div className="circle-row" style={{ marginTop: 12 }}>
              <p className="circle-label" style={{ margin: 0 }}>Who's it for?</p>
              <button type="button" className="circle-link" onClick={() => setTo(allOn ? [] : data.people.map((p) => p.id))}>{allOn ? "Clear" : "Everyone"}</button>
            </div>
            <div className="circle-chips" role="group" aria-label="Who's it for">
              {data.people.map((p) => (
                <button key={p.id} type="button" className="circle-chip circle-chip--person" aria-pressed={to.includes(p.id)} onClick={() => toggle(p.id)}>
                  {to.includes(p.id) && <Icon name="check" size={13} color="inherit" />} {p.name}
                </button>
              ))}
            </div>
            <p className="circle-muted" style={{ fontSize: "0.8rem" }}>This is so you can remember who you've told. You'll choose the actual chat when you send.</p>
          </>
        )}

        <div className="circle-send">
          {canShare ? (
            <button type="button" className="circle-btn circle-btn--main" disabled={!text.trim()} onClick={() => void send("share")}>
              <Icon name="chat" size={16} color="inherit" /> Send
            </button>
          ) : (
            <>
              <button type="button" className="circle-btn circle-btn--main" disabled={!text.trim()} onClick={() => void send("whatsapp")}>WhatsApp</button>
              <button type="button" className="circle-btn" disabled={!text.trim()} onClick={() => void send("sms")}>Text message</button>
            </>
          )}
          <button type="button" className="circle-link" disabled={!text.trim()} onClick={() => void copy()}>{copied ? "Copied" : "Copy"}</button>
        </div>
        {sent && <p className="circle-done" role="status"><Icon name="check" size={15} color="inherit" /> {sent}</p>}
      </div>

      {data.updates.length > 0 && (
        <div className="circle-card">
          <h2>What you've shared</h2>
          <ul className="circle-updates">
            {data.updates.map((u) => {
              const names = data.people.filter((p) => u.to.includes(p.id)).map((p) => p.name);
              const open = openUpdate === u.id;
              return (
                <li key={u.id} className="circle-update">
                  <button type="button" className="circle-update__main" onClick={() => setOpenUpdate(open ? null : u.id)} aria-expanded={open}>
                    <span className="circle-update__meta">{ago(u.at)}{names.length ? ` · ${andList(names)}` : ""}</span>
                    <span className={`circle-update__text${open ? "" : " circle-update__text--short"}`}>{u.text}</span>
                  </button>
                  {open && <button type="button" className="circle-link circle-link--danger" onClick={() => deleteUpdate(u.id)}>Delete</button>}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <style>{STYLES}</style>
    </section>
  );
}

const andList = (n: string[]) => (n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`);

const STYLES = `
  .circle { max-width: 640px; margin: 0 auto; padding-bottom: 40px; }
  .circle h1 { margin: 0; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 2rem; color: #33291f; }
  .circle-intro { margin: 8px 0 0; font-size: 0.95rem; line-height: 1.5; color: #6a5e50; }
  .circle-card { margin-top: 16px; padding: 16px; border-radius: 22px; background: #fffdf9; border: 1px solid rgba(160, 138, 110, 0.18); }
  .circle-card h2 { margin: 0; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.25rem; color: #33291f; }
  .circle-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .circle-muted { margin: 6px 0 0; font-size: 0.88rem; line-height: 1.45; color: #7a6c5c; }
  .circle-label { margin: 12px 0 6px; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: #a08a6e; }
  .circle-people { margin: 10px 0 0; padding: 0; list-style: none; display: grid; gap: 8px; }
  .circle-person { display: flex; align-items: center; gap: 10px; }
  .circle-avatar { flex: none; width: 36px; height: 36px; display: grid; place-items: center; border-radius: 50%; background: #e9eddc; color: #4f5536; font-weight: 800; }
  .circle-person__text { flex: 1; min-width: 0; display: grid; }
  .circle-person__text strong { font-size: 0.95rem; color: #33291f; }
  .circle-person__text span { font-size: 0.8rem; color: #8a7a68; }
  .circle-add { display: flex; gap: 8px; margin-top: 12px; }
  .circle-add input { flex: 1; min-width: 0; min-height: 44px; padding: 0 14px; border-radius: 14px; border: 1px solid rgba(160, 138, 110, 0.3); background: #fffdf9; font: inherit; font-size: 1rem; color: #33291f; }
  .circle-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; padding: 0 18px; border-radius: 999px; border: 1px solid rgba(160, 138, 110, 0.35); background: #fffdf9; color: #33291f; font: inherit; font-size: 0.9rem; font-weight: 700; cursor: pointer; }
  .circle-btn--main { border: none; background: #33291f; color: #fbf8f2; }
  .circle-btn:disabled { opacity: 0.4; cursor: default; }
  .circle-tabs { display: flex; gap: 4px; margin: 12px 0 10px; padding: 4px; border-radius: 999px; background: #f3ede2; }
  .circle-tab { flex: 1; min-height: 36px; padding: 0 8px; border: none; border-radius: 999px; background: transparent; color: #6a5e50; font: inherit; font-size: 0.82rem; font-weight: 700; cursor: pointer; white-space: nowrap; }
  .circle-tab[aria-selected="true"] { background: #fffdf9; color: #33291f; box-shadow: 0 2px 6px -3px rgba(80, 60, 30, 0.35); }
  .circle-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .circle-chip { display: inline-flex; align-items: center; gap: 4px; min-height: 36px; padding: 6px 12px; border-radius: 16px; border: 1px solid rgba(160, 138, 110, 0.3); background: #fffdf9; color: #4a3f33; font: inherit; font-size: 0.85rem; font-weight: 600; line-height: 1.3; text-align: left; cursor: pointer; }
  .circle-chip--person { border-radius: 999px; font-weight: 700; }
  .circle-chip[aria-pressed="true"] { background: #6c7150; border-color: #6c7150; color: #fbf8f2; }
  .circle-text { width: 100%; box-sizing: border-box; margin-top: 12px; padding: 12px 14px; border-radius: 14px; border: 1px solid rgba(160, 138, 110, 0.3); background: #fffdf9; font: inherit; font-size: 1rem; line-height: 1.45; color: #33291f; resize: vertical; }
  .circle-send { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 14px; }
  .circle-link { display: inline-flex; align-items: center; gap: 5px; min-height: 40px; padding: 0; border: none; background: transparent; color: #9a6a2c; font: inherit; font-size: 0.88rem; font-weight: 700; cursor: pointer; }
  .circle-link:disabled { opacity: 0.4; cursor: default; }
  .circle-link--danger { color: #a24a4a; }
  .circle-done { display: flex; align-items: center; gap: 6px; margin: 10px 0 0; font-size: 0.88rem; font-weight: 700; color: #4f6b3a; }
  .circle-updates { margin: 8px 0 0; padding: 0; list-style: none; display: grid; gap: 4px; }
  .circle-update { border-top: 1px solid rgba(160, 138, 110, 0.16); padding-top: 8px; }
  .circle-update:first-child { border-top: none; }
  .circle-update__main { width: 100%; display: grid; gap: 2px; padding: 4px 0; border: none; background: none; font: inherit; text-align: left; cursor: pointer; }
  .circle-update__meta { font-size: 0.78rem; color: #8a7a68; }
  .circle-update__text { font-size: 0.92rem; line-height: 1.45; color: #33291f; white-space: pre-wrap; }
  .circle-update__text--short { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
`;
