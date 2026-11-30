import React, { useEffect, useState } from 'react';

interface Props {
  cycleStage: string;
  onAdvanceStage: (nextStage: string) => void;
}

interface ChecklistItem {
  text: string;
  checked: boolean;
}

const STORAGE_KEY = 'ivf-stage-checklist';

const STAGE_ORDER = [
  'Preparing',
  'Stimulation',
  'Egg collection',
  'Fertilisation',
  'Fresh embryo transfer',
  'Frozen embryo transfer',
  'Two-week wait',
  'Recovery',
];

// Standard starting checklist — fully editable, removable, and reorderable per stage.
// These are general examples of common appointments/tasks, not medical advice —
// edit them to match your own clinic's plan.
const DEFAULT_ITEMS: Record<string, string[]> = {
  Preparing: [
    'Baseline scan and bloodwork completed',
    'Sign consent forms',
    'Started any prescribed pre-treatment medication',
    'Confirmed cycle start date with clinic',
  ],
  Stimulation: [
    'Taken stimulation medication as prescribed',
    'Attended monitoring scans',
    'Reported any side effects to clinic',
  ],
  'Egg collection': [
    'Trigger injection taken at scheduled time',
    'Followed pre-procedure instructions (e.g. fasting)',
    'Attended egg collection appointment',
  ],
  Fertilisation: [
    'Received fertilisation update from clinic',
    'Recieve Day 3 update',
    'Recieve Day 5 update'
,   'Discussed next steps with clinic',
  ],
  'Fresh embryo transfer': [
    'Taken any prescribed pre-transfer medication',
    'Attended embryo transfer appointment',
    'Started luteal support medication',
  ],
  'Frozen embryo transfer': [
    'Completed endometrial preparation medication',
    'Attended lining-check scan(s)',
    'Attended embryo transfer appointment',
  ],
  'Two-week wait': [
    'Continued prescribed medication',
    'Scheduled pregnancy test date',
  ],
  Recovery: [
    'Attended follow-up appointment with clinic',
    'Allowed time to rest and recover',
  ],
};

function getNextStage(stage: string): string | null {
  const index = STAGE_ORDER.indexOf(stage);
  if (index === -1 || index === STAGE_ORDER.length - 1) return null;
  return STAGE_ORDER[index + 1];
}

function loadAllStages(): Record<string, ChecklistItem[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') return parsed;
    return {};
  } catch {
    return {};
  }
}

function saveAllStages(data: Record<string, ChecklistItem[]>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

function getItemsForStage(
  stage: string,
  all: Record<string, ChecklistItem[]>
): ChecklistItem[] {
  if (all[stage]) return all[stage];
  const defaults = DEFAULT_ITEMS[stage] ?? [];
  return defaults.map((text) => ({ text, checked: false }));
}

export default function HomeStageTracker({ cycleStage, onAdvanceStage }: Props) {
  const [allStages, setAllStages] = useState<Record<string, ChecklistItem[]>>(() =>
    loadAllStages()
  );
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [newItemText, setNewItemText] = useState('');
  const [newItemPosition, setNewItemPosition] = useState(0);

  const items = getItemsForStage(cycleStage, allStages);

  useEffect(() => {
    setOpenIndex(null);
    setEditingIndex(null);
    setIsAdding(false);
    setNewItemText('');
  }, [cycleStage]);

  const updateItems = (nextItems: ChecklistItem[]) => {
    const nextAll = { ...allStages, [cycleStage]: nextItems };
    setAllStages(nextAll);
    saveAllStages(nextAll);
  };

  const toggleChecked = (index: number) => {
    const nextItems = items.map((item, i) =>
      i === index ? { ...item, checked: !item.checked } : item
    );
    updateItems(nextItems);

    if (nextItems.length > 0 && nextItems.every((item) => item.checked)) {
      const nextStage = getNextStage(cycleStage);
      window.setTimeout(() => {
        const resetItems = nextItems.map((item) => ({ ...item, checked: false }));
        const nextAll = { ...allStages, [cycleStage]: resetItems };
        setAllStages(nextAll);
        saveAllStages(nextAll);
        setOpenIndex(null);
        if (nextStage) onAdvanceStage(nextStage);
      }, 350);
    }
  };

  const removeItem = (index: number) => {
    updateItems(items.filter((_, i) => i !== index));
    setOpenIndex(null);
    setEditingIndex(null);
  };

  const startEditing = (index: number) => {
    setEditingIndex(index);
    setEditingText(items[index].text);
  };

  const saveEdit = (index: number) => {
    const text = editingText.trim();
    if (!text) {
      setEditingIndex(null);
      return;
    }
    const nextItems = items.map((item, i) => (i === index ? { ...item, text } : item));
    updateItems(nextItems);
    setEditingIndex(null);
  };

  const addItem = () => {
    const text = newItemText.trim();
    if (!text) return;
    const nextItems = [...items];
    const position = Math.max(0, Math.min(newItemPosition, nextItems.length));
    nextItems.splice(position, 0, { text, checked: false });
    updateItems(nextItems);
    setNewItemText('');
    setIsAdding(false);
  };

  const handleCircleClick = (index: number) => {
    setIsAdding(false);
    setEditingIndex(null);
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  const openAddForm = () => {
    setOpenIndex(null);
    setEditingIndex(null);
    setNewItemPosition(items.length);
    setIsAdding(true);
  };

  const openItem = openIndex !== null ? items[openIndex] : null;
  const isEditingOpenItem = openIndex !== null && editingIndex === openIndex;

  return (
    <div style={{ marginTop: 16 }}>
      {items.length > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            marginBottom: 10,
            flexWrap: 'wrap',
            rowGap: 8,
          }}
        >
          {items.map((item, index) => {
            const isDone = item.checked;
            const isOpenCircle = openIndex === index;
            return (
              <React.Fragment key={index}>
                <button
                  type="button"
                  onClick={() => handleCircleClick(index)}
                  title={item.text}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    border: isOpenCircle
                      ? '2px solid #7f9a6b'
                      : isDone
                      ? 'none'
                      : '2px solid #cbbfa9',
                    background: isDone ? '#7f9a6b' : '#fff',
                    color: isDone ? '#fff' : '#7f6a52',
                    fontWeight: 700,
                    fontSize: 14,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  {isDone ? '✓' : index + 1}
                </button>
                {index < items.length - 1 && (
                  <div
                    style={{
                      flex: 1,
                      height: 2,
                      background: isDone ? '#7f9a6b' : '#e4dccb',
                      minWidth: 12,
                    }}
                  />
                )}
              </React.Fragment>
            );
          })}
          <button
            type="button"
            onClick={openAddForm}
            title="Add a checkpoint"
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: '2px dashed #cbbfa9',
              background: '#fff',
              color: '#7f9a6b',
              fontWeight: 700,
              fontSize: 16,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
              marginLeft: 10,
            }}
          >
            +
          </button>
        </div>
      )}

      {items.length === 0 && !isAdding && (
        <button
          type="button"
          onClick={openAddForm}
          style={{
            background: 'none',
            border: '1px dashed #cbbfa9',
            borderRadius: 8,
            padding: '6px 12px',
            color: '#7f9a6b',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Set up checkpoints for this stage
        </button>
      )}

      {/* Only the single clicked checkpoint shows here */}
      {openItem && !isEditingOpenItem && (
        <div
          style={{
            background: '#fff',
            borderRadius: 14,
            padding: '14px 16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                fontSize: 14,
                color: '#4a4030',
                cursor: 'pointer',
                flex: 1,
              }}
            >
              <input
                type="checkbox"
                checked={openItem.checked}
                onChange={() => toggleChecked(openIndex as number)}
                style={{ marginTop: 3 }}
              />
              <span>{openItem.text}</span>
            </label>
            <button
              type="button"
              onClick={() => startEditing(openIndex as number)}
              title="Edit this checkpoint"
              style={{
                background: 'none',
                border: 'none',
                color: '#8a7d68',
                cursor: 'pointer',
                fontSize: 14,
                lineHeight: 1,
                padding: 2,
              }}
            >
              ✏️
            </button>
            <button
              type="button"
              onClick={() => removeItem(openIndex as number)}
              title="Remove this checkpoint"
              style={{
                background: 'none',
                border: 'none',
                color: '#b59c86',
                cursor: 'pointer',
                fontSize: 14,
                lineHeight: 1,
                padding: 2,
              }}
            >
              ✕
            </button>
          </div>
          <p
            style={{
              marginTop: 10,
              marginBottom: 0,
              fontSize: 12,
              color: '#a99c89',
              lineHeight: 1.4,
            }}
          >
            For your own tracking only — not medical advice.
          </p>
        </div>
      )}

      {/* Edit mode for the currently open checkpoint */}
      {openItem && isEditingOpenItem && (
        <div
          style={{
            background: '#fff',
            borderRadius: 14,
            padding: '14px 16px',
          }}
        >
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              type="text"
              value={editingText}
              onChange={(e) => setEditingText(e.target.value)}
              autoFocus
              style={{
                flex: 1,
                minWidth: 160,
                padding: '6px 10px',
                borderRadius: 8,
                border: '1px solid #d8cdb8',
                fontSize: 13,
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveEdit(openIndex as number);
                if (e.key === 'Escape') setEditingIndex(null);
              }}
            />
            <button
              type="button"
              onClick={() => saveEdit(openIndex as number)}
              style={{
                background: '#7f9a6b',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '6px 12px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditingIndex(null)}
              style={{
                background: 'none',
                border: 'none',
                color: '#8a7d68',
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Add-checkpoint form with position picker */}
      {isAdding && (
        <div
          style={{
            background: '#fff',
            borderRadius: 14,
            padding: '14px 16px',
          }}
        >
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            <input
              type="text"
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              placeholder="e.g. Go to your monitoring scan"
              autoFocus
              style={{
                flex: 1,
                minWidth: 160,
                padding: '6px 10px',
                borderRadius: 8,
                border: '1px solid #d8cdb8',
                fontSize: 13,
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addItem();
                if (e.key === 'Escape') {
                  setIsAdding(false);
                  setNewItemText('');
                }
              }}
            />
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ fontSize: 13, color: '#8a7d68' }}>
              Insert at position:
            </label>
            <select
              value={newItemPosition}
              onChange={(e) => setNewItemPosition(Number(e.target.value))}
              style={{
                padding: '5px 8px',
                borderRadius: 8,
                border: '1px solid #d8cdb8',
                fontSize: 13,
              }}
            >
              {Array.from({ length: items.length + 1 }, (_, i) => i).map((pos) => (
                <option key={pos} value={pos}>
                  {pos + 1}
                  {pos === items.length ? ' (end)' : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addItem}
              style={{
                background: '#7f9a6b',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                padding: '6px 12px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAdding(false);
                setNewItemText('');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#8a7d68',
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {cycleStage === 'Fresh embryo transfer' && (
        <button
          type="button"
          onClick={() => onAdvanceStage('Frozen embryo transfer')}
          style={{
            display: 'block',
            marginTop: 12,
            background: 'none',
            border: 'none',
            padding: 0,
            color: '#7f9a6b',
            fontSize: 13,
            fontWeight: 600,
            textDecoration: 'underline',
            cursor: 'pointer',
          }}
        >
          Not doing a fresh transfer? Skip to Frozen embryo transfer →
        </button>
      )}
    </div>
  );
}