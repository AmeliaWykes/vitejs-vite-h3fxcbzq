import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { MOODS, MoodFace } from "./HomeMoodCheckin";
import {
  CHECKIN_WORDS,
  TOGETHER_EVENT,
  myCheckinToday,
  readMyCheckins,
  saveMyCheckin,
  todayKey,
  type CheckinMood,
} from "../lib/together";

/**
 * The supporter's own check-in: how they're doing, just for them unless they
 * choose to share it. Shown on the supporter's home page only.
 */
export default function PartnerCheckin({ myName, otherName }: { myName?: string; otherName?: string }) {
  const Them = (otherName?.trim() || "your partner").replace(/^./, (c) => c.toUpperCase());
  const [, setTick] = useState(0);
  const saved = myCheckinToday();
  const [editing, setEditing] = useState(!saved);
  const [mood, setMood] = useState<CheckinMood | null>(saved?.mood ?? null);
  const [note, setNote] = useState(saved?.note ?? "");
  const [share, setShare] = useState(saved?.shared ?? false);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    const refresh = () => setTick((n) => n + 1);
    window.addEventListener(TOGETHER_EVENT, refresh);
    return () => window.removeEventListener(TOGETHER_EVENT, refresh);
  }, []);

  const save = () => {
    saveMyCheckin(mood, note, share);
    setEditing(!mood);
    setJustSaved(true);
  };
  const change = () => {
    const s = myCheckinToday();
    setMood(s?.mood ?? null);
    setNote(s?.note ?? "");
    setShare(s?.shared ?? false);
    setJustSaved(false);
    setEditing(true);
  };

  const history = readMyCheckins();
  const days = Array.from({ length: 7 }, (_, i) => new Date(Date.now() - (6 - i) * 86400_000));
  const logged = days.filter((d) => history[todayKey(d)]).length;
  const shown = editing ? mood : saved?.mood ?? null;
  const hard = shown === "Low" || shown === "Struggling";

  return (
    <div className="mood-checkin-card pcheck">
      <h4 className="mood-checkin-title">How are you doing{myName ? `, ${myName}` : ""}?</h4>
      <p className="pcheck-sub">Supporting someone through treatment is a lot too. This is just for you.</p>

      {editing ? (
        <>
          <div className="mood-options" role="group" aria-label="How you're feeling">
            {MOODS.map((m) => (
              <button
                key={m.label}
                type="button"
                className={`mood-option ${mood === m.label ? "mood-option--active" : ""}`}
                aria-pressed={mood === m.label}
                aria-label={m.label}
                onClick={() => setMood(mood === m.label ? null : (m.label as CheckinMood))}
              >
                <span className="mood-option__emoji" aria-hidden="true"><MoodFace mood={m.label} fill={m.fill} /></span>
                <span className="mood-option__label" style={{ fontSize: 11, whiteSpace: "normal", lineHeight: 1.15 }}>{"short" in m ? m.short : m.label}</span>
              </button>
            ))}
          </div>
          {mood && (
            <>
              <textarea
                className="pcheck-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={140}
                rows={2}
                placeholder="Anything on your mind? (optional)"
                aria-label="Anything on your mind"
              />
              <label className="pcheck-share">
                <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} />
                <span>Let {Them} see how I'm doing</span>
              </label>
            </>
          )}
          <div className="pcheck-actions">
            <button type="button" className="pcheck-save" disabled={!mood && !saved} onClick={save}>
              {mood ? "Save" : "Clear today"}
            </button>
            {saved && <button type="button" className="pcheck-link" onClick={() => setEditing(false)}>Cancel</button>}
          </div>
        </>
      ) : saved ? (
        <div className="pcheck-done">
          <span className="pcheck-face" aria-hidden="true"><MoodFace mood={saved.mood} fill={MOODS.find((m) => m.label === saved.mood)!.fill} /></span>
          <div className="pcheck-done__text">
            <strong>{CHECKIN_WORDS[saved.mood]} today</strong>
            {saved.note && <span className="pcheck-done__note">“{saved.note}”</span>}
            <span className="pcheck-done__who">
              <Icon name={saved.shared ? "people" : "lock"} size={13} color="inherit" />{" "}
              {saved.shared ? (justSaved ? `Shared with ${Them}. They'll get a notification.` : `Shared with ${Them}`) : "Only you can see this"}
            </span>
          </div>
          <button type="button" className="pcheck-link" onClick={change}>Change</button>
        </div>
      ) : null}

      {hard && (
        <div className="pcheck-help">
          <p className="pcheck-help__title">It's okay to find this hard too.</p>
          <ul>
            <li>Talk to someone you trust: a friend, family, or someone who's been through it.</li>
            <li>Your clinic offers counselling, and it's for partners too. Just ask them.</li>
            <li>
              <a href="https://fertilitynetworkuk.org/" target="_blank" rel="noreferrer">Fertility Network UK</a> has a free support line and groups.
            </li>
            {shown === "Struggling" && (
              <li>
                If you need to talk to someone right now, call <a href="tel:116123">Samaritans on 116 123</a>. It's free, day or night.
              </li>
            )}
          </ul>
        </div>
      )}

      {logged > 0 && (
        <div className="pcheck-week" aria-label="Your last 7 days">
          <span className="pcheck-week__label">Your last 7 days</span>
          <div className="pcheck-week__days">
            {days.map((d) => {
              const e = history[todayKey(d)];
              const fill = e ? MOODS.find((m) => m.label === e.mood)?.fill : undefined;
              return (
                <span key={todayKey(d)} className="pcheck-week__day" title={`${d.toLocaleDateString("en-GB", { weekday: "long" })}: ${e ? CHECKIN_WORDS[e.mood].toLowerCase() : "no check-in"}`}>
                  <span className="pcheck-week__dot" style={fill ? { background: fill, borderStyle: "solid", borderColor: fill } : undefined} />
                  <span className="pcheck-week__letter">{d.toLocaleDateString("en-GB", { weekday: "narrow" })}</span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      <style>{`
        .pcheck-sub { margin: 4px 0 12px; font-size: 0.86rem; line-height: 1.45; color: #7a6c5c; }
        .pcheck-note {
          width: 100%; box-sizing: border-box; margin-top: 12px; padding: 10px 14px; border-radius: 14px; resize: none;
          border: 1px solid rgba(160, 138, 110, 0.3); background: #fffdf9; font: inherit; font-size: 1rem; color: #33291f;
        }
        .pcheck-share { display: flex; align-items: center; gap: 10px; min-height: 44px; margin-top: 6px; font-size: 0.9rem; font-weight: 700; color: #4a3f33; cursor: pointer; }
        .pcheck-share input { width: 20px; height: 20px; accent-color: #6c7150; }
        .pcheck-actions { display: flex; align-items: center; gap: 16px; margin-top: 10px; }
        .pcheck-save { min-height: 42px; padding: 0 20px; border: none; border-radius: 999px; background: #33291f; color: #fbf8f2; font: inherit; font-size: 0.88rem; font-weight: 700; cursor: pointer; }
        .pcheck-save:disabled { opacity: 0.4; cursor: default; }
        .pcheck-link { min-height: 36px; padding: 0; border: none; background: transparent; color: #9a6a2c; font: inherit; font-size: 0.86rem; font-weight: 700; cursor: pointer; }
        .pcheck-done { display: flex; align-items: flex-start; gap: 12px; }
        .pcheck-face { flex: none; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: #f7f2e9; }
        .pcheck-done__text { flex: 1; min-width: 0; display: grid; gap: 3px; }
        .pcheck-done__text strong { font-size: 0.98rem; color: #33291f; }
        .pcheck-done__note { font-family: "DM Serif Text", serif; font-style: italic; font-size: 0.92rem; line-height: 1.4; color: #5a4e40; }
        .pcheck-done__who { display: inline-flex; align-items: center; gap: 4px; font-size: 0.78rem; color: #8a7a68; }
        .pcheck-help { margin-top: 14px; padding: 12px 14px; border-radius: 16px; background: #f6f1f7; }
        .pcheck-help__title { margin: 0 0 6px; font-weight: 800; font-size: 0.92rem; color: #4a3a52; }
        .pcheck-help ul { margin: 0; padding-left: 18px; display: grid; gap: 5px; font-size: 0.86rem; line-height: 1.45; color: #4a3f33; }
        .pcheck-help a { color: #6c4a7a; font-weight: 700; }
        .pcheck-week { display: grid; gap: 8px; margin-top: 14px; padding-top: 12px; border-top: 1px solid rgba(125, 129, 93, 0.12); }
        .pcheck-week__label { font-size: 0.8rem; font-weight: 700; color: #766858; }
        .pcheck-week__days { display: flex; justify-content: space-between; gap: 2px; }
        .pcheck-week__day { min-width: 30px; display: flex; flex-direction: column; align-items: center; gap: 3px; }
        .pcheck-week__dot { width: 14px; height: 14px; border-radius: 50%; border: 1.5px dashed #d8cfbf; box-sizing: border-box; }
        .pcheck-week__letter { font-size: 9.5px; font-weight: 700; color: #776a5a; }
      `}</style>
    </div>
  );
}
