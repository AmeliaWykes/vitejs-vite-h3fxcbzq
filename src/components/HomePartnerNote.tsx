import React, { useState } from 'react';

const PARTNER_NOTE_KEY = 'ivf-partner-note';
const PARTNER_NOTE_DATE_KEY = 'ivf-partner-note-date';

function loadNoteDate(): string {
  try {
    return localStorage.getItem(PARTNER_NOTE_DATE_KEY) || '';
  } catch {
    return '';
  }
}

function describeWhen(iso: string): string {
  const date = new Date(iso);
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
  const [isEditing, setIsEditing] = useState<boolean>(!note);
  const [savedAt, setSavedAt] = useState<string>(loadNoteDate);

  const handleSave = () => {
    const trimmed = draft.trim();
    const changed = trimmed !== note;
    setNote(trimmed);
    setIsEditing(!trimmed);
    const when = changed ? new Date().toISOString() : savedAt;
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
      <div className="partner-note-icon" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="26" height="26">
          <rect x="3.5" y="8" width="25" height="17" rx="3.5" fill="#fffdf9" stroke="#c98fa0" strokeWidth="1.6" />
          <path d="M4.5 9.5 16 18l11.5-8.5" fill="none" stroke="#c98fa0" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M16 23.2s-3.6-2.2-3.6-4.8a2 2 0 0 1 3.6-1.2 2 2 0 0 1 3.6 1.2c0 2.6-3.6 4.8-3.6 4.8z" fill="#d77b8f" />
        </svg>
      </div>
      <h3 className="partner-note-title">{title ?? 'A note from your support person'}</h3>
      {isEditing ? (
        <>
          <textarea
            className="partner-note-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Leave an encouraging note here..."
            rows={3}
          />
          <button type="button" className="partner-note-save" onClick={handleSave}>
            Save note
          </button>
        </>
      ) : (
        <>
          <p className="partner-note-text">{note}</p>
          {savedAt && <p className="partner-note-when">{describeWhen(savedAt)}</p>}
          <button
            type="button"
            className="partner-note-edit"
            onClick={() => { setDraft(note); setIsEditing(true); }}
          >
            Edit note
          </button>
        </>
      )}
      <style>{`
        .partner-note-card {
          padding: 18px 18px 16px;
          background: rgba(255, 253, 249, 0.85);
          border: 1px solid rgba(125, 129, 93, 0.16);
          border-radius: 24px;
          box-shadow: 0 8px 24px -18px rgba(51, 41, 31, 0.35);
          text-align: center;
        }
        .partner-note-icon {
          width: 48px;
          height: 48px;
          display: grid;
          place-items: center;
          margin: 0 auto 10px;
          border-radius: 50%;
          background: #fbeff0;
          border: none;
        }
        .partner-note-title {
          margin: 0 0 12px;
          font-family: "DM Serif Text", serif;
          font-weight: 600;
          font-size: 1.05rem;
          color: #33291f;
        }
        .partner-note-text {
          margin: 0 0 10px;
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
          margin-bottom: 12px;
          text-align: left;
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
          margin: -4px 0 8px;
          font-size: 0.8rem;
          color: #a09382;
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