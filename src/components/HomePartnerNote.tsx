import React, { useEffect, useState } from 'react';
import { getSyncState } from '../lib/sync';

const PARTNER_NOTE_KEY = 'ivf-partner-note';
const PARTNER_NOTE_DATE_KEY = 'ivf-partner-note-date';

function loadNoteDate(): string {
  try {
    return localStorage.getItem(PARTNER_NOTE_DATE_KEY) || '';
  } catch {
    return '';
  }
}

/** The saved date can carry who wrote it: "iso|userId|name". */
function parseStamp(raw: string): { iso: string; by: string; name: string } {
  const [iso = '', by = '', ...rest] = raw.split('|');
  return { iso, by, name: rest.join('|') };
}

function describeWhen(raw: string): string {
  const date = new Date(parseStamp(raw).iso);
  if (Number.isNaN(date.getTime())) return '';
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Left today';
  if (date.toDateString() === yesterday.toDateString()) return 'Left yesterday';
  return `Left on ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
}

function loadNote(): string {
  try {
    return localStorage.getItem(PARTNER_NOTE_KEY) || '';
  } catch {
    return '';
  }
}

const HomePartnerNote: React.FC<{ title?: string }> = ({ title }) => {
  const [note, setNote] = useState<string>(loadNote);
  const [draft, setDraft] = useState<string>(note);
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [savedAt, setSavedAt] = useState<string>(loadNoteDate);

  useEffect(() => {
    const refresh = () => {
      setNote(loadNote());
      setSavedAt(loadNoteDate());
    };
    window.addEventListener('ivf-sync-changed', refresh);
    return () => window.removeEventListener('ivf-sync-changed', refresh);
  }, []);

  const me = getSyncState();
  const stamp = parseStamp(savedAt);
  const fromName = stamp.by ? (stamp.by === me.session?.user.id ? 'you' : stamp.name || '') : '';

  const handleSave = () => {
    const trimmed = draft.trim();
    const changed = trimmed !== note;
    setNote(trimmed);
    setIsEditing(false);
    const sync = getSyncState();
    const by = sync.session ? `|${sync.session.user.id}|${(sync.myName || '').replace(/\|/g, ' ')}` : '';
    const when = changed ? `${new Date().toISOString()}${by}` : savedAt;
    if (changed) setSavedAt(when);
    try {
      localStorage.setItem(PARTNER_NOTE_KEY, trimmed);
      if (changed) localStorage.setItem(PARTNER_NOTE_DATE_KEY, when);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="partner-note-card">
      <div className="partner-note-head">
        <div className="partner-note-icon" aria-hidden="true">
          <svg viewBox="0 0 32 32" width="20" height="20">
            <rect x="3.5" y="8" width="25" height="17" rx="3.5" fill="#fffdf9" stroke="#c98fa0" strokeWidth="1.6" />
            <path d="M4.5 9.5 16 18l11.5-8.5" fill="none" stroke="#c98fa0" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M16 23.2s-3.6-2.2-3.6-4.8a2 2 0 0 1 3.6-1.2 2 2 0 0 1 3.6 1.2c0 2.6-3.6 4.8-3.6 4.8z" fill="#d77b8f" />
          </svg>
        </div>
        <h3 className="partner-note-title">{title ?? 'A note from your support person'}</h3>
        {!isEditing && (
          <button
            type="button"
            className="partner-note-edit"
            onClick={() => { setDraft(note); setIsEditing(true); }}
          >
            {note ? 'Edit' : 'Write one'}
          </button>
        )}
      </div>
      {isEditing ? (
        <>
          <textarea
            className="partner-note-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Leave an encouraging note here…"
            aria-label="Note"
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
        </>
      ) : note ? (
        <>
          <p className="partner-note-text">{note}</p>
          {savedAt && <p className="partner-note-when">{fromName ? `From ${fromName} · ` : ''}{describeWhen(savedAt)}</p>}
        </>
      ) : null}
      <style>{`
        .partner-note-card {
          padding: 14px 16px;
          background: rgba(255, 253, 249, 0.85);
          border: 1px solid rgba(125, 129, 93, 0.16);
          border-radius: 24px;
          box-shadow: 0 8px 24px -18px rgba(51, 41, 31, 0.35);
        }
        .partner-note-head { display: flex; align-items: center; gap: 12px; }
        .partner-note-actions { display: flex; align-items: center; gap: 16px; }
        .partner-note-icon {
          flex: none;
          width: 38px;
          height: 38px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: #fbeff0;
          border: none;
        }
        .partner-note-title {
          flex: 1;
          margin: 0;
          font-family: "DM Serif Text", serif;
          font-weight: 600;
          font-size: 1.05rem;
          color: #33291f;
        }
        .partner-note-text {
          margin: 10px 0 4px;
          font-family: "DM Serif Text", serif;
          font-size: 1rem;
          line-height: 1.6;
          color: #4a3f33;
          font-style: italic;
          white-space: pre-wrap;
        }
        .partner-note-input {
          width: 100%;
          padding: 12px 14px;
          border: 1px solid rgba(125, 129, 93, 0.3);
          border-radius: 14px;
          background: #fffdf9;
          font-family: inherit;
          font-size: 0.95rem;
          color: #33291f;
          resize: vertical;
          box-sizing: border-box;
          margin: 12px 0 10px;
        }
        .partner-note-input:focus {
          outline: none;
          border-color: #7d815d;
          box-shadow: 0 0 0 3px rgba(125, 129, 93, 0.18);
        }
        .partner-note-save {
          padding: 10px 20px;
          border: none;
          border-radius: 999px;
          background: #33291f;
          color: #fbf8f2;
          font-family: inherit;
          font-size: 0.9rem;
          font-weight: 700;
          cursor: pointer;
        }
        .partner-note-when {
          margin: 0;
          font-size: 0.8rem;
          color: #776a5a;
        }
        .partner-note-edit {
          padding: 4px 0;
          border: none;
          background: transparent;
          color: #6c7150;
          font-family: inherit;
          font-size: 0.88rem;
          font-weight: 700;
          cursor: pointer;
        }
      `}</style>
    </div>
  );
};

export default HomePartnerNote;