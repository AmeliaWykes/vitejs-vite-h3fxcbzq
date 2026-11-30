import React, { useState } from 'react';

const PARTNER_NOTE_KEY = 'ivf-partner-note';

function loadNote(): string {
  try {
    return localStorage.getItem(PARTNER_NOTE_KEY) || '';
  } catch {
    return '';
  }
}

const HomePartnerNote: React.FC = () => {
  const [note, setNote] = useState<string>(loadNote);
  const [draft, setDraft] = useState<string>(note);
  const [isEditing, setIsEditing] = useState<boolean>(!note);

  const handleSave = () => {
    const trimmed = draft.trim();
    setNote(trimmed);
    setIsEditing(false);
    try {
      localStorage.setItem(PARTNER_NOTE_KEY, trimmed);
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div className="partner-note-card">
      <div className="partner-note-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="20" height="20">
          <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="#c98fa0" />
        </svg>
      </div>
      <h3 className="partner-note-title">A note from your support person</h3>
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
          background: linear-gradient(155deg, #f8e6e8 0%, #fffdf9 70%);
          border: 1px solid rgba(154, 85, 96, 0.16);
          border-radius: 24px;
          box-shadow: 0 8px 24px -18px rgba(51, 41, 31, 0.35);
          text-align: left;
        }
        .partner-note-icon {
          width: 36px;
          height: 36px;
          display: grid;
          place-items: center;
          margin-bottom: 10px;
          border-radius: 50%;
          background: #fffdf9;
          border: 1px solid rgba(154, 85, 96, 0.16);
        }
        .partner-note-title {
          margin: 0 0 12px;
          font-family: "Lora", serif;
          font-weight: 600;
          font-size: 1.05rem;
          color: #33291f;
        }
        .partner-note-text {
          margin: 0 0 10px;
          font-family: "Lora", serif;
          font-size: 1rem;
          line-height: 1.6;
          color: #4a3f33;
          font-style: italic;
          white-space: pre-wrap;
        }
        .partner-note-input {
          width: 100%;
          padding: 12px 14px;
          border: 1px solid rgba(154, 85, 96, 0.22);
          border-radius: 14px;
          background: #fffdf9;
          font-family: inherit;
          font-size: 0.95rem;
          color: #33291f;
          resize: vertical;
          box-sizing: border-box;
          margin-bottom: 12px;
        }
        .partner-note-input:focus {
          outline: none;
          border-color: #c98fa0;
          box-shadow: 0 0 0 3px rgba(201, 143, 160, 0.2);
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
        .partner-note-edit {
          padding: 4px 0;
          border: none;
          background: transparent;
          color: #9a5560;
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