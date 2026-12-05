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

  const them = otherName?.trim() || theirs?.name?.trim() || 'your partner';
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
      <div className="partner-note-head">
        <div className="partner-note-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="#a65d68" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3.5" y="6" width="17" height="12.5" rx="2.5" />
            <path d="m4.5 7.5 7.5 6 7.5-6" />
          </svg>
        </div>
        <h3 className="partner-note-title">Notes</h3>
      </div>

      <div className="partner-note-block">
        <p className="partner-note-label">From {them}</p>
        {theirs ? (
          <>
            <p className="partner-note-text">{theirs.text}</p>
            {theirs.at && <p className="partner-note-when">Left {describeWhen(theirs.at)}</p>}
          </>
        ) : (
          <p className="partner-note-empty">No note from {them} yet.</p>
        )}
      </div>

      <div className="partner-note-block partner-note-block--mine">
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
              placeholder={`Leave ${them} a note…`}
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
          <>
            <p className="partner-note-text partner-note-text--mine">{mine.text}</p>
            {mine.at && <p className="partner-note-when">Left {describeWhen(mine.at)}</p>}
          </>
        ) : null}
      </div>
      <style>{`
        .partner-note-card {
          padding: 14px 16px;
          background: rgba(255, 253, 249, 0.85);
          border: 1px solid rgba(125, 129, 93, 0.16);
          border-radius: 24px;
          box-shadow: 0 8px 24px -18px rgba(51, 41, 31, 0.35);
        }
        .partner-note-head { display: flex; align-items: center; gap: 12px; }
        .partner-note-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .partner-note-actions { display: flex; align-items: center; gap: 16px; }
        .partner-note-icon {
          flex: none; width: 36px; height: 36px; display: grid; place-items: center;
          border-radius: 50%; background: #fbeff0;
        }
        .partner-note-title {
          flex: 1; margin: 0; font-family: "DM Serif Text", serif; font-weight: 600; font-size: 1.05rem; color: #33291f;
        }
        .partner-note-block { margin-top: 10px; }
        .partner-note-block--mine { padding-top: 10px; border-top: 1px solid rgba(125, 129, 93, 0.14); }
        .partner-note-label {
          margin: 0; font-size: 0.7rem; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #a08a6e;
        }
        .partner-note-text {
          margin: 6px 0 2px; font-family: "DM Serif Text", serif; font-size: 1rem; line-height: 1.55; color: #4a3f33;
          font-style: italic; white-space: pre-wrap;
        }
        .partner-note-text--mine { font-size: 0.95rem; color: #6f6457; }
        .partner-note-empty { margin: 6px 0 0; font-size: 0.9rem; color: #8a7a68; }
        .partner-note-input {
          width: 100%; padding: 12px 14px; border: 1px solid rgba(125, 129, 93, 0.3); border-radius: 14px; background: #fffdf9;
          font-family: inherit; font-size: 1rem; color: #33291f; resize: vertical; box-sizing: border-box; margin: 8px 0 10px;
        }
        .partner-note-input:focus { outline: none; border-color: #7d815d; box-shadow: 0 0 0 3px rgba(125, 129, 93, 0.18); }
        .partner-note-save {
          padding: 10px 20px; border: none; border-radius: 999px; background: #33291f; color: #fbf8f2;
          font-family: inherit; font-size: 0.9rem; font-weight: 700; cursor: pointer;
        }
        .partner-note-when { margin: 0; font-size: 0.8rem; color: #776a5a; }
        .partner-note-edit {
          padding: 4px 0; border: none; background: transparent; color: #6c7150;
          font-family: inherit; font-size: 0.88rem; font-weight: 700; cursor: pointer;
        }
      `}</style>
    </div>
  );
};

export default HomePartnerNote;
