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
      <div className="partner-note-icon">🫶ᩚ</div>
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
          padding: 22px 20px;
          margin-bottom: 20px;
          background:  #8f9b5d;  /* 👈 replace with your exact green if different */
          border: none;
          border-radius: 20px;
          box-shadow: 0 4px 14px rgba(90, 100, 70, 0.25);
          text-align: center;
        }
        .partner-note-icon {
          font-size: 24px;
          margin-bottom: 6px;
          background: none;
          border: none;
          box-shadow: none;
          display: inline-block;
          line-height: 1;
        }
        }
        .partner-note-title {
          margin: 0 0 14px;
          font-family: "Lora", serif;
          font-weight: 500;
          font-size: 17px;
          color: #fdfaf3;         /* cream, readable on green */
        }
        .partner-note-text {
          margin: 0 0 14px;
          font-size: 14.5px;
          line-height: 1.6;
          color: #fdfaf3;         /* cream */
          font-style: italic;
          white-space: pre-wrap;
        }
        .partner-note-input {
          width: 100%;
          padding: 12px 14px;
          border: 1px solid #c9d2b8;
          border-radius: 14px;
          background: #fffdf8;
          font-family: inherit;
          font-size: 14px;
          color: #3f3a30;
          resize: vertical;
          box-sizing: border-box;
          margin-bottom: 12px;
          text-align: left;
        }
        .partner-note-input:focus {
          outline: none;
          border-color: #fdfaf3;
          box-shadow: 0 0 0 3px rgba(253, 250, 243, 0.35);
        }
        .partner-note-save {
          padding: 9px 22px;
          border: none;
          border-radius: 999px;
          background: #fdfaf3;    /* cream button on green card */
          color: #4a5c43;
          font-family: inherit;
          font-size: 13.5px;
          font-weight: 500;
          cursor: pointer;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .partner-note-save:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.18);
        }
        .partner-note-edit {
          padding: 6px 4px;
          border: none;
          background: transparent;
          color: #fdfaf3;          /* cream so it's visible on green */
          font-family: inherit;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          text-decoration: underline;
          text-underline-offset: 3px;
          opacity: 0.85;
        }
        .partner-note-edit:hover {
          opacity: 1;
        }
      `}</style>
    </div>
  );
};

export default HomePartnerNote;