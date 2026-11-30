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

/** Soft drawn faces that match the app's illustrations (instead of phone emojis). */
function MoodFace({ mood, fill }: { mood: string; fill: string }) {
  const ink = '#5a4a3a';
  const eyes =
    mood === 'Calm' ? (
      <>
        <path d="M8.5 11.5 q2 1.6 4 0" />
        <path d="M15.5 11.5 q2 1.6 4 0" />
      </>
    ) : (
      <>
        <circle cx="10.5" cy="11.5" r="1.3" fill={ink} stroke="none" />
        <circle cx="17.5" cy="11.5" r="1.3" fill={ink} stroke="none" />
      </>
    );
  const mouth: Record<string, string> = {
    Good: 'M9 16.5 q5 5 10 0',
    Calm: 'M10.5 17 q3.5 2.6 7 0',
    Okay: 'M10.5 17.5 h7',
    Low: 'M10.5 19 q3.5 -2.6 7 0',
    Struggling: 'M9.5 19 q1.5 -2 3 0 t3 0 t3 0',
  };
  return (
    <svg viewBox="0 0 28 28" width="28" height="28" fill="none" stroke={ink} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="14" cy="14" r="12" fill={fill} stroke="none" />
      {mood === 'Good' && (
        <>
          <circle cx="7.5" cy="15.5" r="1.8" fill="#f0a98f" stroke="none" opacity="0.6" />
          <circle cx="20.5" cy="15.5" r="1.8" fill="#f0a98f" stroke="none" opacity="0.6" />
        </>
      )}
      {mood === 'Low' && (
        <>
          <path d="M8.5 9 l3 -1" />
          <path d="M19.5 9 l-3 -1" />
        </>
      )}
      {mood === 'Struggling' && (
        <>
          <path d="M8.5 8.5 l3 1.2" />
          <path d="M19.5 8.5 l-3 1.2" />
        </>
      )}
      {eyes}
      <path d={mouth[mood]} />
    </svg>
  );
}

const MOODS = [
  { label: 'Good', fill: '#f5d98f' },
  { label: 'Calm', fill: '#d3dfb9' },
  { label: 'Okay', fill: '#ece2cf' },
  { label: 'Low', fill: '#dcd3e8' },
  { label: 'Struggling', fill: '#efc9cb' },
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
            <span className="mood-option__emoji" aria-hidden="true">
              <MoodFace mood={item.label} fill={item.fill} />
            </span>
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