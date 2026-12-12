import { useEffect, useState } from "react";
import { getSyncState } from "../lib/sync";
import { Icon } from "./Icon";
import { MOODS, MoodFace } from "./HomeMoodCheckin";
import {
  LOVE_GAP_MS,
  MAX_NEEDS,
  NEEDS,
  TOGETHER_EVENT,
  myLastLove,
  needInfo,
  CHECKIN_WORDS,
  readLoveForMe,
  readTheirCheckin,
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
  const checkin = readTheirCheckin();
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
  const showPicker = editing;

  return (
    <section className="together" aria-label={`What you each need today`}>
      <div className="together-row together-row--top">
        <p className="together-label">{Them} needs today</p>
        <button
          type="button"
          className="together-love-btn"
          disabled={loveSent}
          aria-label={loveSent ? `Sent to ${Them}` : `Send ${Them} a "thinking of you"`}
          onClick={() => {
            sendThinkingOfYou();
            setLoveSent(true);
          }}
        >
          <Icon name="heart" size={15} /> {loveSent ? "Sent" : "Thinking of you"}
        </button>
      </div>
      {theirs ? (
        <>
          <div className="together-chips">
            {theirs.needs.map((id) => (
              <span key={id} className="together-chip together-chip--theirs"><Icon name={needInfo(id).icon} size={15} color="inherit" /> {needInfo(id).label}</span>
            ))}
          </div>
          {theirs.note && <p className="together-note">“{theirs.note}”</p>}
        </>
      ) : (
        <p className="together-empty">{Them} hasn't shared yet today.</p>
      )}
      {love && (
        <p className="together-love" role="status">
          <Icon name="heart" size={14} /> {Them} is thinking of you <span>· {ago(love.at)}</span>
        </p>
      )}

      {checkin && (
        <div className="together-checkin">
          <span className="together-checkin__face" aria-hidden="true">
            <MoodFace mood={checkin.mood} fill={MOODS.find((m) => m.label === checkin.mood)?.fill ?? "#ece2cf"} />
          </span>
          <div>
            <p className="together-checkin__line">{Them} checked in: {CHECKIN_WORDS[checkin.mood].toLowerCase()} <span>· {ago(checkin.at)}</span></p>
            {checkin.note && <p className="together-note">“{checkin.note}”</p>}
          </div>
        </div>
      )}

      <div className="together-mine">
        <div className="together-row">
          <p className="together-label">You</p>
          {!showPicker && (
            <button type="button" className="together-link" onClick={startEditing}>{mine ? "Change" : "Share what you need"}</button>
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
                    <Icon name={n.icon} size={17} color="inherit" /> {n.label}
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
              <button type="button" className="together-link" onClick={() => setEditing(false)}>Cancel</button>
            </div>
          </>
        ) : mine ? (
          <>
            <div className="together-chips">
              {mine.needs.map((id) => (
                <span key={id} className="together-chip"><Icon name={needInfo(id).icon} size={15} color="inherit" /> {needInfo(id).label}</span>
              ))}
            </div>
            {mine.note && <p className="together-note together-note--mine">“{mine.note}”</p>}
            {justSaved && online && <p className="together-when">{Them} will get a notification.</p>}
          </>
        ) : (
          <p className="together-empty">A hug, some space, food sorted… let {Them} know.</p>
        )}
      </div>

      <style>{`
        .together {
          padding: 14px 16px; border-radius: 22px;
          background: #fffdf9; border: 1px solid rgba(196, 146, 72, 0.18);
          box-shadow: 0 10px 24px -22px rgba(120, 80, 30, 0.45);
        }
        .together-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
        .together-label { margin: 0; font-size: 0.7rem; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #a08a6e; }
        .together-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
        .together-chip { display: inline-flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 999px; background: #f3ecdf; color: #4a3f33; font-size: 0.85rem; font-weight: 700; }
        .together-chip--theirs { background: #fbefd9; color: #6a4a1c; }
        .together-note { margin: 6px 0 0; font-family: "DM Serif Text", serif; font-style: italic; font-size: 0.92rem; line-height: 1.4; color: #4a3f33; }
        .together-note--mine { color: #6a5e50; }
        .together-when { margin: 6px 0 0; font-size: 0.78rem; color: #8a7a68; }
        .together-empty { margin: 6px 0 0; font-size: 0.88rem; color: #8a7a68; }
        .together-love { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin: 8px 0 0; font-size: 0.85rem; font-weight: 700; color: #6a4a1c; }
        .together-love span:last-child { font-weight: 500; color: #8a7a68; }
        .together-checkin { display: flex; align-items: flex-start; gap: 10px; margin-top: 10px; }
        .together-checkin__face { flex: none; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: #f7f2e9; }
        .together-checkin__face svg { width: 24px; height: 24px; }
        .together-checkin__line { margin: 7px 0 0; font-size: 0.85rem; font-weight: 700; color: #4a3f33; }
        .together-checkin__line span { font-weight: 500; color: #8a7a68; }
        .together-mine { margin-top: 12px; padding-top: 12px; border-top: 1px solid rgba(160, 138, 110, 0.16); }
        .together-hint { margin: 4px 0 0; font-size: 0.82rem; color: #8a7a68; }
        .together-options { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px; }
        .together-option {
          display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 8px 10px; border-radius: 14px; border: 1px solid rgba(160, 138, 110, 0.3); background: #fffdf9;
          font: inherit; font-size: 0.86rem; font-weight: 700; color: #4a3f33; text-align: left; cursor: pointer;
        }
        .together-option[aria-pressed="true"] { background: #6c7150; border-color: #6c7150; color: #fbf8f2; }
        .together-option:disabled { opacity: 0.45; cursor: default; }
        .together-input {
          width: 100%; box-sizing: border-box; margin-top: 10px; min-height: 44px; padding: 0 14px; border-radius: 14px;
          border: 1px solid rgba(160, 138, 110, 0.3); background: #fffdf9; font: inherit; font-size: 1rem; color: #33291f;
        }
        .together-actions { display: flex; align-items: center; gap: 16px; margin-top: 12px; }
        .together-save { min-height: 42px; padding: 0 18px; border: none; border-radius: 999px; background: #33291f; color: #fbf8f2; font: inherit; font-size: 0.88rem; font-weight: 700; cursor: pointer; }
        .together-save:disabled { opacity: 0.4; cursor: default; }
        .together-link { min-height: 36px; padding: 0; border: none; background: transparent; color: #9a6a2c; font: inherit; font-size: 0.86rem; font-weight: 700; cursor: pointer; }
        .together-love-btn {
          flex: none; display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 12px; border-radius: 999px;
          border: 1px solid rgba(196, 146, 72, 0.35); background: #fdf3e6; color: #6a4a1c; font: inherit; font-size: 0.82rem; font-weight: 800; cursor: pointer;
        }
        .together-love-btn:disabled { opacity: 0.7; cursor: default; }
      `}</style>
    </section>
  );
}
