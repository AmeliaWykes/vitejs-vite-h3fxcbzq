import { useEffect, useState } from 'react';
import { format } from 'date-fns';

const CYCLE_LOGS_STORAGE_KEY = 'ivf-cycle-logs';

type DailyLogMoodFields = {
  mood?: string;
  moodNote?: string;
  [key: string]: unknown;
};

function getTodayKey(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

function readLogs(): Record<string, DailyLogMoodFields> {
  try {
    const saved = localStorage.getItem(CYCLE_LOGS_STORAGE_KEY);
    if (!saved) return {};

    const parsed = JSON.parse(saved);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function writeLogs(logs: Record<string, DailyLogMoodFields>) {
  try {
    localStorage.setItem(CYCLE_LOGS_STORAGE_KEY, JSON.stringify(logs));
  } catch {
    // Ignore storage errors
  }
}

const MOODS = [
  { label: 'Good', emoji: '😊' },
  { label: 'Calm', emoji: '😌' },
  { label: 'Okay', emoji: '😐' },
  { label: 'Low', emoji: '😔' },
  { label: 'Struggling', emoji: '😣' },
];

export default function HomeMoodCheckin() {
  const todayKey = getTodayKey();

  const [mood, setMood] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [showWriteBox, setShowWriteBox] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string>('');

  useEffect(() => {
    const logs = readLogs();
    const today = logs[todayKey];

    if (today?.mood) setMood(today.mood);
    if (today?.moodNote) setNote(today.moodNote);

    setShowWriteBox(false);
  }, [todayKey]);

  function handleMoodClick(selected: string) {
    setMood(selected);
    setShowWriteBox(true);
  
    const logs = readLogs();
    const existing = logs[todayKey] || {};
  
    logs[todayKey] = {
      ...existing,
      mood: selected,
    };
  
    writeLogs(logs);
    setSaveStatus('Mood saved to your daily log');
  
    setTimeout(() => {
      setSaveStatus('');
    }, 2500);
  }

  function handleSave() {
    const logs = readLogs();
    const existing = logs[todayKey] || {};
  
    logs[todayKey] = {
      ...existing,
      mood,
      moodNote: note.trim() ? note.trim() : undefined,
    };
  
    writeLogs(logs);
    setSaveStatus('Saved to your daily log 🌿');
    setShowWriteBox(false);
  
    setTimeout(() => {
      setSaveStatus('');
    }, 2500);
  }

  function handleCancel() {
    setShowWriteBox(false);
    setSaveStatus('');
  }

  return (
    <div className="mood-checkin-card">
      <h4 className="mood-checkin-title">How are you feeling today?</h4>

      <div className="mood-options">
        {MOODS.map((item) => (
          <button
            key={item.label}
            type="button"
            className={`mood-option ${
              mood === item.label ? 'mood-option--active' : ''
            }`}
            onClick={() => handleMoodClick(item.label)}
            aria-pressed={mood === item.label}
          >
            <span className="mood-option__emoji">{item.emoji}</span>
            <span className="mood-option__label">{item.label}</span>
          </button>
        ))}
      </div>

      {showWriteBox && (
        <div className="mood-write-box">
          <label className="mood-write-box__label" htmlFor="mood-private-note">
            Want to add a private note?
          </label>

          <textarea
            id="mood-private-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={3}
            placeholder="This is just for you..."
          />

          <div className="mood-write-box__actions">
            <button
              type="button"
              className="mood-write-box__cancel"
              onClick={handleCancel}
            >
              Cancel
            </button>

            <button
              type="button"
              className="mood-write-box__save"
              onClick={handleSave}
            >
              Save to daily log
            </button>
          </div>

          {saveStatus && (
            <p className="mood-write-box__status" role="status">
              {saveStatus}
            </p>
          )}
        </div>
      )}
    </div>
  );
}