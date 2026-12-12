import React, { useEffect, useState } from 'react';
import { getSyncState } from '../lib/sync';

/**
 * Notes between the two of you: each person has one note they can write or change
 * for the other. Stored together in one shared key so both phones see both notes.
 * Saving also stamps "ivf-partner-note-date" with who wrote it, which the reminder
 * service uses to tell the other person a note is waiting.
 */

const PARTNER_NOTE_KEY = 'ivf-partner-note';
const PARTNER_NOTE_DATE_KEY = 'ivf-partner-note-date';

type Note = { text: string; at: string; name?: string };
type Notes = Record<string, Note>;

const ME_OFFLINE = 'me';

/** The saved date can carry who wrote it: "iso|userId|name". */
function parseStamp(raw: string): { iso: string; by: string; name: string } {
  const [iso = '', by = '', ...rest] = raw.split('|');
  return { iso, by, name: rest.join('|') };
}

function loadNotes(): Notes {
  let raw = '';
  let stamp = '';
  try {
    raw = localStorage.getItem(PARTNER_NOTE_KEY) || '';
    stamp = localStorage.getItem(PARTNER_NOTE_DATE_KEY) || '';
  } catch {
    return {};
  }
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.v === 2 && parsed.notes && typeof parsed.notes === 'object') return parsed.notes as Notes;
  } catch {
    /* an older plain-text note */
  }
  // Older single note: keep it, credited to whoever the date says wrote it.
  const s = parseStamp(stamp);
  return { [s.by || 'earlier']: { text: raw, at: s.iso, name: s.name } };
}

/** The newest note from the other person (for the "left you a note" banner). */
export function theirLatestNote(): { at: string; name?: string } | null {
  const notes = loadNotes();
  const myId = getSyncState().session?.user.id ?? ME_OFFLINE;
  const n = Object.entries(notes)
    .filter(([id, x]) => id !== myId && x?.text)
    .sort((a, b) => (b[1].at || '').localeCompare(a[1].at || ''))[0]?.[1];
  return n ? { at: n.at || '', name: n.name } : null;
}

function describeWhen(iso: string): string {
  const date = new Date(iso);
  if (!iso || Number.isNaN(date.getTime())) return '';
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'today';
  if (date.toDateString() === yesterday.toDateString()) return 'yesterday';
  return `on ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
}

const HomePartnerNote: React.FC<{ otherName?: string }> = ({ otherName }) => {
  const [notes, setNotes] = useState<Notes>(loadNotes);
  const [draft, setDraft] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    const refresh = () => setNotes(loadNotes());
    window.addEventListener('ivf-sync-changed', refresh);
    return () => window.removeEventListener('ivf-sync-changed', refresh);
  }, []);

  const sync = getSyncState();
  const myId = sync.session?.user.id ?? ME_OFFLINE;
  const mine = notes[myId];
  // Their note: the newest one not written by me.
  const theirs = Object.entries(notes)
    .filter(([id, n]) => id !== myId && n?.text)
    .sort((a, b) => (b[1].at || '').localeCompare(a[1].at || ''))[0]?.[1];

  const them = otherName?.trim() || theirs?.name?.trim() || 'your supporter';
  const Them = them.charAt(0).toUpperCase() + them.slice(1);

  const handleSave = () => {
    const text = draft.trim();
    const latest = loadNotes();
    const now = new Date().toISOString();
    const changed = text !== (latest[myId]?.text ?? '');
    if (text) latest[myId] = { text, at: changed ? now : latest[myId]?.at || now, name: sync.myName || undefined };
    else delete latest[myId];
    setNotes(latest);
    setIsEditing(false);
    try {
      localStorage.setItem(PARTNER_NOTE_KEY, JSON.stringify({ v: 2, notes: latest }));
      if (changed && text) {
        const by = sync.session ? `|${sync.session.user.id}|${(sync.myName || '').replace(/\|/g, ' ')}` : '';
        localStorage.setItem(PARTNER_NOTE_DATE_KEY, `${now}${by}`);
      }
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="partner-note-card">
      <svg className="partner-note-sprig" aria-hidden="true" viewBox="0 0 80 80" width="80" height="80">
        <path d="M70 6C56 20 46 38 42 70" fill="none" stroke="#b8c49a" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M60 18c-8-1-13 3-14 9 7 1 12-2 14-9ZM52 32c8-2 13 1 14 7-7 2-12 0-14-7ZM47 45c-8 0-12 4-12 10 7 0 11-3 12-10Z" fill="#cdd6b4" />
      </svg>
      <div className="partner-note-head">
        <div className="partner-note-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#b5636f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20Z" />
          </svg>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 className="partner-note-title">Little notes</h3>
          <p className="partner-note-sub">Just between you and {them}</p>
        </div>
      </div>

      <div className="partner-note-letter">
        {theirs ? (
          <>
            <span className="partner-note-quote" aria-hidden="true">&ldquo;</span>
            <p className="partner-note-text">{theirs.text}</p>
            <p className="partner-note-sign">
              {Them}
              {theirs.at && <span> · {describeWhen(theirs.at)}</span>}
            </p>
          </>
        ) : (
          <p className="partner-note-empty">When {them} leaves you a note, it'll be waiting for you here.</p>
        )}
      </div>

      <div className="partner-note-mine">
        <div className="partner-note-row">
          <p className="partner-note-label">Your note to {them}</p>
          {!isEditing && (
            <button type="button" className="partner-note-edit" onClick={() => { setDraft(mine?.text ?? ''); setIsEditing(true); }}>
              {mine ? 'Edit' : 'Write one'}
            </button>
          )}
        </div>
        {isEditing ? (
          <>
            <textarea
              className="partner-note-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Something kind for ${them}…`}
              aria-label={`Note to ${them}`}
              rows={3}
              autoFocus
            />
            <div className="partner-note-actions">
              <button type="button" className="partner-note-save" onClick={handleSave}>
                Save note
              </button>
              <button type="button" className="partner-note-edit" onClick={() => setIsEditing(false)}>
                Cancel
              </button>
            </div>
            {sync.session && <p className="partner-note-when" style={{ marginTop: 8 }}>{Them} will get a notification on their phone.</p>}
          </>
        ) : mine ? (
          <p className="partner-note-text partner-note-text--mine">
            {mine.text}
            {mine.at && <span className="partner-note-when"> · {describeWhen(mine.at)}</span>}
          </p>
        ) : null}
      </div>
      <style>{`
        .partner-note-card {
          position: relative; overflow: hidden;
          padding: 16px 16px 14px;
          background: linear-gradient(160deg, #fbefee 0%, #fdf8f2 55%, #f4f1e4 100%);
          border: 1px solid rgba(181, 99, 111, 0.16);
          border-radius: 26px;
          box-shadow: 0 12px 28px -22px rgba(120, 60, 60, 0.45);
        }
        .partner-note-sprig { position: absolute; top: -6px; right: -4px; opacity: 0.85; pointer-events: none; }
        .partner-note-head { position: relative; display: flex; align-items: center; gap: 12px; }
        .partner-note-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .partner-note-actions { display: flex; align-items: center; gap: 16px; }
        .partner-note-icon {
          flex: none; width: 38px; height: 38px; display: grid; place-items: center;
          border-radius: 50%; background: #fffdf9; box-shadow: 0 4px 12px -8px rgba(181, 99, 111, 0.6);
        }
        .partner-note-title { margin: 0; font-family: "DM Serif Text", serif; font-weight: 400; font-size: 1.15rem; color: #33291f; }
        .partner-note-sub { margin: 1px 0 0; font-size: 0.82rem; color: #8a6a66; }
        .partner-note-letter {
          position: relative; margin-top: 14px; padding: 16px 16px 12px 40px;
          background-color: #fffdf9; border-radius: 18px;
          box-shadow: 0 8px 20px -16px rgba(51, 41, 31, 0.45);
          /* Notepaper: a faint pink margin line and thin blue rules every 22px */
          background-image:
            linear-gradient(90deg, transparent 29px, rgba(214, 120, 132, 0.35) 29px 30px, transparent 30px),
            repeating-linear-gradient(transparent 0 21px, rgba(91, 141, 176, 0.26) 21px 22px);
          background-position: 0 0, 0 19px;
        }
        .partner-note-quote {
          position: absolute; top: -4px; left: 6px; font-family: "DM Serif Text", serif; font-size: 2.4rem; line-height: 1; color: #e2b3ba;
        }
        .partner-note-text {
          margin: 0; font-family: "Caveat", "DM Serif Text", cursive; font-weight: 500; font-size: 1.4rem; line-height: 22px; color: #3f3a52;
          white-space: pre-wrap;
        }
        .partner-note-sign { margin: 0; text-align: right; font-family: "Caveat", cursive; font-weight: 600; font-size: 1.3rem; line-height: 22px; color: #a65d68; }
        .partner-note-sign span { font-family: "DM Sans", sans-serif; font-style: normal; font-size: 0.78rem; color: #8a7a68; }
        .partner-note-empty { margin: 0; font-family: "DM Serif Text", serif; font-style: italic; font-size: 0.95rem; line-height: 22px; color: #8a7a68; }
        .partner-note-mine { margin-top: 12px; padding: 0 4px; }
        .partner-note-label {
          margin: 0; font-size: 0.7rem; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #a08a6e;
        }
        .partner-note-text--mine { margin-top: 4px; font-size: 1.35rem; line-height: 1.3; color: #5c5468; }
        .partner-note-input {
          font-family: "Caveat", cursive !important; font-size: 1.4rem !important; line-height: 1.3;
          width: 100%; padding: 12px 14px; border: 1px solid rgba(181, 99, 111, 0.25); border-radius: 14px; background: #fffdf9;
          font-family: inherit; font-size: 1rem; color: #33291f; resize: vertical; box-sizing: border-box; margin: 8px 0 10px;
        }
        .partner-note-input:focus { outline: none; border-color: #b5636f; box-shadow: 0 0 0 3px rgba(181, 99, 111, 0.15); }
        .partner-note-save {
          padding: 10px 20px; border: none; border-radius: 999px; background: #33291f; color: #fbf8f2;
          font-family: inherit; font-size: 0.9rem; font-weight: 700; cursor: pointer;
        }
        .partner-note-when { margin: 0; font-family: "DM Sans", sans-serif; font-style: normal; font-size: 0.78rem; color: #8a7a68; }
        .partner-note-edit {
          padding: 4px 0; border: none; background: transparent; color: #a65d68;
          font-family: inherit; font-size: 0.88rem; font-weight: 700; cursor: pointer;
        }
      `}</style>
    </div>
  );
};

export default HomePartnerNote;
