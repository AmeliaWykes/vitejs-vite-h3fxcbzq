import { useEffect, useState } from "react";
import { getSyncState } from "../lib/sync";
import { Icon } from "./Icon";
import {
  LOVE_GAP_MS,
  MAX_NEEDS,
  NEEDS,
  TOGETHER_EVENT,
  myLastLove,
  needInfo,
  readLoveForMe,
  readNeeds,
  saveMyNeeds,
  sendThinkingOfYou,
  type NeedId,
} from "../lib/together";

function ago(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  return `${h} hr ago`;
}

/**
 * "Today, together": what the other person needs today, what I need, and a one-tap
 * "Thinking of you". Only shown when two people are linked.
 */
export default function HomeTogether({ otherName }: { otherName?: string }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const refresh = () => setTick((n) => n + 1);
    window.addEventListener(TOGETHER_EVENT, refresh);
    window.addEventListener("ivf-sync-changed", refresh);
    const timer = window.setInterval(refresh, 30_000);
    return () => {
      window.removeEventListener(TOGETHER_EVENT, refresh);
      window.removeEventListener("ivf-sync-changed", refresh);
      window.clearInterval(timer);
    };
  }, []);

  const { mine, theirs } = readNeeds();
  const love = readLoveForMe();
  const them = otherName?.trim() || theirs?.name || love?.name || "your supporter";
  const Them = them.charAt(0).toUpperCase() + them.slice(1);
  const online = !!getSyncState().session;

  const [editing, setEditing] = useState(false);
  const [picked, setPicked] = useState<NeedId[]>([]);
  const [note, setNote] = useState("");
  const [justSaved, setJustSaved] = useState(false);
  const sinceLove = Date.now() - myLastLove();
  const [loveSent, setLoveSent] = useState(sinceLove < LOVE_GAP_MS);
  useEffect(() => {
    if (!loveSent) return;
    const t = window.setTimeout(() => setLoveSent(false), Math.max(1000, LOVE_GAP_MS - (Date.now() - myLastLove())));
    return () => window.clearTimeout(t);
  }, [loveSent]);

  const startEditing = () => {
    setPicked(mine?.needs ?? []);
    setNote(mine?.note ?? "");
    setEditing(true);
    setJustSaved(false);
  };
  const toggle = (id: NeedId) =>
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= MAX_NEEDS ? p : [...p, id]));
  const save = () => {
    saveMyNeeds(picked, note);
    setEditing(false);
    setJustSaved(picked.length > 0);
  };
  const showPicker = editing || !mine;

  return (
    <section className="together" aria-label="Today, together">
      <div className="together-head">
        <span className="together-icon" aria-hidden="true"><Icon name="heart" size={18} /></span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3>Today, together</h3>
          <p>Little ways to look after each other</p>
        </div>
      </div>

      <div className="together-theirs">
        <p className="together-label">{Them} needs today</p>
        {theirs ? (
          <>
            <div className="together-chips">
              {theirs.needs.map((id) => (
                <span key={id} className="together-chip together-chip--theirs"><Icon name={needInfo(id).icon} size={16} color="inherit" /> {needInfo(id).label}</span>
              ))}
            </div>
            {theirs.note && <p className="together-note">“{theirs.note}”</p>}
            <p className="together-when">Shared {ago(theirs.at)}</p>
          </>
        ) : (
          <p className="together-empty">{Them} hasn't shared yet today.</p>
        )}
        {love && (
          <p className="together-love" role="status">
            <Icon name="heart" size={16} /> {Them} is thinking of you <span>· {ago(love.at)}</span>
          </p>
        )}
      </div>

      <div className="together-mine">
        <div className="together-row">
          <p className="together-label">{showPicker ? "What do you need today?" : "You need today"}</p>
          {!showPicker && (
            <button type="button" className="together-link" onClick={startEditing}>Change</button>
          )}
        </div>
        {showPicker ? (
          <>
            <p className="together-hint">Pick up to {MAX_NEEDS}. {Them} will see it here.</p>
            <div className="together-options" role="group" aria-label="What you need today">
              {NEEDS.map((n) => {
                const on = picked.includes(n.id);
                return (
                  <button
                    key={n.id}
                    type="button"
                    className="together-option"
                    aria-pressed={on}
                    disabled={!on && picked.length >= MAX_NEEDS}
                    onClick={() => toggle(n.id)}
                  >
                    <Icon name={n.icon} size={18} color="inherit" /> {n.label}
                  </button>
                );
              })}
            </div>
            {picked.length > 0 && (
              <input
                className="together-input"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={140}
                placeholder="Anything to add? (optional)"
                aria-label="Anything to add"
              />
            )}
            <div className="together-actions">
              <button type="button" className="together-save" disabled={!picked.length && !mine} onClick={save}>
                {picked.length || !mine ? "Share with " + Them : "Clear for today"}
              </button>
              {editing && (
                <button type="button" className="together-link" onClick={() => setEditing(false)}>Cancel</button>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="together-chips">
              {mine!.needs.map((id) => (
                <span key={id} className="together-chip"><Icon name={needInfo(id).icon} size={16} color="inherit" /> {needInfo(id).label}</span>
              ))}
            </div>
            {mine!.note && <p className="together-note together-note--mine">“{mine!.note}”</p>}
            {justSaved && online && <p className="together-when">{Them} will get a notification.</p>}
          </>
        )}
      </div>

      <button
        type="button"
        className="together-love-btn"
        disabled={loveSent}
        onClick={() => {
          sendThinkingOfYou();
          setLoveSent(true);
        }}
      >
        <Icon name="heart" size={18} /> {loveSent ? `Sent to ${Them}` : `Send ${Them} a "thinking of you"`}
      </button>

      <style>{`
        .together {
          padding: 16px; border-radius: 26px;
          background: linear-gradient(165deg, #fdf3e6 0%, #fffaf3 60%, #f6f2e6 100%);
          border: 1px solid rgba(196, 146, 72, 0.2);
          box-shadow: 0 12px 28px -22px rgba(120, 80, 30, 0.45);
        }
        .together-head { display: flex; align-items: center; gap: 12px; }
        .together-icon { flex: none; width: 38px; height: 38px; display: grid; place-items: center; border-radius: 50%; background: #fffdf9; font-size: 1.05rem; box-shadow: 0 4px 12px -8px rgba(196, 146, 72, 0.7); }
        .together h3 { margin: 0; font-family: "DM Serif Text", serif; font-weight: 400; font-size: 1.15rem; color: #33291f; }
        .together-head p { margin: 1px 0 0; font-size: 0.82rem; color: #8a7458; }
        .together-theirs { margin-top: 14px; padding: 14px; border-radius: 18px; background: #fffdf9; box-shadow: 0 8px 20px -16px rgba(51, 41, 31, 0.45); }
        .together-mine { margin-top: 14px; padding: 0 4px; }
        .together-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .together-label { margin: 0; font-size: 0.7rem; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #a08a6e; }
        .together-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
        .together-chip { display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px; border-radius: 999px; background: #f3ecdf; color: #4a3f33; font-size: 0.9rem; font-weight: 700; }
        .together-chip--theirs { background: #fbefd9; color: #6a4a1c; }
        .together-note { margin: 8px 0 0; font-family: "DM Serif Text", serif; font-style: italic; font-size: 0.98rem; line-height: 1.45; color: #4a3f33; }
        .together-note--mine { color: #6a5e50; }
        .together-when { margin: 6px 0 0; font-size: 0.78rem; color: #8a7a68; }
        .together-empty { margin: 6px 0 0; font-family: "DM Serif Text", serif; font-style: italic; font-size: 0.95rem; color: #8a7a68; }
        .together-love { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin: 12px 0 0; padding-top: 10px; border-top: 1px solid rgba(196, 146, 72, 0.18); font-size: 0.9rem; font-weight: 700; color: #6a4a1c; }
        .together-love span:last-child { font-weight: 500; color: #8a7a68; }
        .together-hint { margin: 4px 0 0; font-size: 0.82rem; color: #8a7a68; }
        .together-options { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px; }
        .together-option {
          display: flex; align-items: center; gap: 8px; min-height: 46px; padding: 8px 10px; border-radius: 14px; border: 1px solid rgba(160, 138, 110, 0.3); background: #fffdf9;
          font: inherit; font-size: 0.88rem; font-weight: 700; color: #4a3f33; text-align: left; cursor: pointer;
        }
        .together-option[aria-pressed="true"] { background: #6c7150; border-color: #6c7150; color: #fbf8f2; }
        .together-option:disabled { opacity: 0.45; cursor: default; }
        .together-input {
          width: 100%; box-sizing: border-box; margin-top: 10px; min-height: 46px; padding: 0 14px; border-radius: 14px;
          border: 1px solid rgba(160, 138, 110, 0.3); background: #fffdf9; font: inherit; font-size: 1rem; color: #33291f;
        }
        .together-actions { display: flex; align-items: center; gap: 16px; margin-top: 12px; }
        .together-save { min-height: 44px; padding: 0 20px; border: none; border-radius: 999px; background: #33291f; color: #fbf8f2; font: inherit; font-size: 0.9rem; font-weight: 700; cursor: pointer; }
        .together-save:disabled { opacity: 0.4; cursor: default; }
        .together-link { padding: 4px 0; border: none; background: transparent; color: #9a6a2c; font: inherit; font-size: 0.88rem; font-weight: 700; cursor: pointer; }
        .together-love-btn {
          display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 50px; margin-top: 16px; border-radius: 999px; border: 1px solid rgba(196, 146, 72, 0.35);
          background: #fffdf9; color: #6a4a1c; font: inherit; font-size: 0.95rem; font-weight: 800; cursor: pointer;
        }
        .together-love-btn:disabled { background: #fbefd9; cursor: default; }
      `}</style>
    </section>
  );
}
