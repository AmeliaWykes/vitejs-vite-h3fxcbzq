import React, { useEffect, useState } from 'react';

interface Props {
  cycleStage: string;
  onAdvanceStage: (nextStage: string) => void;
  /** Partner's view: show progress but allow no changes. */
  readOnly?: boolean;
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
    'Initial consultation with the clinic',
    'Baseline scan and hormone bloods (e.g. AMH)',
    'Semen analysis done',
    'Screening bloods for both of us',
    'Signed consent forms',
    'Funding confirmed (NHS or self-funded) and costs agreed',
    'Received our treatment plan and calendar',
    'Medication ordered and delivered',
    'Injection teaching session with a nurse',
    'Started any prescribed pre-treatment medication',
    'Confirmed cycle start date with clinic',
  ],
  Stimulation: [
    'First stimulation injection done',
    'Taken stimulation medication as prescribed',
    'Started any extra medication the clinic asked for (e.g. to stop early ovulation)',
    'First monitoring scan',
    'Follicle tracking scans attended',
    'Blood tests done, if asked',
    'Reported any side effects to clinic',
    'Got trigger injection instructions and time',
  ],
  'Egg collection': [
    'Trigger injection taken at the exact time',
    'Collection time confirmed',
    'Followed pre-procedure instructions (e.g. fasting)',
    'Arranged a lift home',
    'Partner\'s sample ready on the day, if needed',
    'Attended egg collection appointment',
    'Found out how many eggs were collected',
    'Started any medication after collection (e.g. progesterone)',
    'Rested and watched for signs of OHSS',
  ],
  Fertilisation: [
    'Received fertilisation update from clinic',
    'Received Day 3 update',
    'Received Day 5 update',
    'Decided on fresh transfer or freezing',
    'Found out how many embryos were frozen',
    'Discussed next steps with clinic',
  ],
  'Fresh embryo transfer': [
    'Taken any prescribed pre-transfer medication',
    'Started luteal support medication',
    'Transfer time confirmed',
    'Followed bladder instructions for the day',
    'Attended embryo transfer appointment',
    'Got a photo of our embryo, if offered',
    'Pregnancy test date given',
  ],
  'Frozen embryo transfer': [
    'Planned the cycle with the clinic (natural or medicated)',
    'Started oestrogen, if prescribed',
    'Completed endometrial preparation medication',
    'Attended lining-check scan(s)',
    'Lining confirmed ready',
    'Started progesterone on the date given',
    'Thaw update on transfer day',
    'Followed bladder instructions for the day',
    'Attended embryo transfer appointment',
    'Pregnancy test date given',
  ],
  'Two-week wait': [
    'Continued prescribed medication',
    'Planned some nice things for the wait',
    'Scheduled pregnancy test date',
    'Took the pregnancy test on test day',
    'Told the clinic our result',
    'Blood test (hCG), if the clinic offers one',
  ],
  Recovery: [
    'Know when to stop medication (only when the clinic says)',
    'Early pregnancy scan booked, if positive',
    'Attended follow-up appointment with clinic',
    'Talked to someone if we needed support',
    'Allowed time to rest and recover',
  ],
};

/** Steps added in an update: given to people who already saved a stage, once. */
const ADDED_V2: Record<string, string[]> = {
  Preparing: [
    'Initial consultation with the clinic',
    'Baseline scan and hormone bloods (e.g. AMH)',
    'Semen analysis done',
    'Screening bloods for both of us',
    'Funding confirmed (NHS or self-funded) and costs agreed',
    'Received our treatment plan and calendar',
    'Medication ordered and delivered',
    'Injection teaching session with a nurse',
  ],
  Stimulation: [
    'First stimulation injection done',
    'Started any extra medication the clinic asked for (e.g. to stop early ovulation)',
    'First monitoring scan',
    'Blood tests done, if asked',
    'Got trigger injection instructions and time',
  ],
  'Egg collection': [
    'Collection time confirmed',
    'Arranged a lift home',
    'Partner\'s sample ready on the day, if needed',
    'Found out how many eggs were collected',
    'Started any medication after collection (e.g. progesterone)',
    'Rested and watched for signs of OHSS',
  ],
  Fertilisation: ['Decided on fresh transfer or freezing', 'Found out how many embryos were frozen'],
  'Fresh embryo transfer': [
    'Transfer time confirmed',
    'Followed bladder instructions for the day',
    'Got a photo of our embryo, if offered',
    'Pregnancy test date given',
  ],
  'Frozen embryo transfer': [
    'Planned the cycle with the clinic (natural or medicated)',
    'Started oestrogen, if prescribed',
    'Lining confirmed ready',
    'Started progesterone on the date given',
    'Thaw update on transfer day',
    'Followed bladder instructions for the day',
    'Pregnancy test date given',
  ],
  'Two-week wait': [
    'Planned some nice things for the wait',
    'Took the pregnancy test on test day',
    'Told the clinic our result',
    'Blood test (hCG), if the clinic offers one',
  ],
  Recovery: [
    'Know when to stop medication (only when the clinic says)',
    'Early pregnancy scan booked, if positive',
    'Talked to someone if we needed support',
  ],
};
const ADDED_KEY = 'ivf-stage-checklist-v2';

/** Put the new steps into stages someone already saved, in the default order. */
function addNewSteps(all: Record<string, ChecklistItem[]>): Record<string, ChecklistItem[]> {
  try {
    if (localStorage.getItem(ADDED_KEY) === '1') return all;
  } catch {
    return all;
  }
  const next = { ...all };
  for (const stage of Object.keys(next)) {
    const add = ADDED_V2[stage];
    const order = DEFAULT_ITEMS[stage];
    if (!add || !order || !Array.isArray(next[stage])) continue;
    const items = [...next[stage]];
    for (const text of add) {
      if (items.some((i) => i.text === text)) continue;
      // Place it after the nearest earlier default step they still have.
      let at = 0;
      for (let k = order.indexOf(text) - 1; k >= 0; k--) {
        const found = items.findIndex((i) => i.text === order[k]);
        if (found !== -1) {
          at = found + 1;
          break;
        }
      }
      items.splice(at, 0, { text, checked: false });
    }
    next[stage] = items;
  }
  try {
    localStorage.setItem(ADDED_KEY, '1');
  } catch {
    /* ignore */
  }
  return next;
}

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

export default function HomeStageTracker({ cycleStage, onAdvanceStage, readOnly = false }: Props) {
  const [allStages, setAllStages] = useState<Record<string, ChecklistItem[]>>(() => {
    const loaded = loadAllStages();
    if (readOnly) return loaded;
    const withNew = addNewSteps(loaded);
    if (withNew !== loaded) saveAllStages(withNew);
    return withNew;
  });
  const [showAll, setShowAll] = useState(false);
  const [, setOpenIndex] = useState<number | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [manage, setManage] = useState(false);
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

  const openAddForm = () => {
    setOpenIndex(null);
    setEditingIndex(null);
    setNewItemPosition(items.length);
    setIsAdding(true);
  };


  const doneCount = items.filter((item) => item.checked).length;
  // Collapsed: just the next few steps still to do.
  const NEXT_COUNT = 2;
  const nextSteps = new Set(
    items
      .map((item, i) => ({ item, i }))
      .filter(({ item }) => !item.checked)
      .slice(0, NEXT_COUNT)
      .map(({ i }) => i),
  );
  const collapsed = !showAll && !manage && items.length > NEXT_COUNT;
  const rowButton: React.CSSProperties = {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: 4,
    lineHeight: 1,
    fontSize: 13,
    color: '#8a7d68',
  };

  return (
    <div style={{ marginTop: 16, position: 'relative', zIndex: 1 }}>
      {items.length > 0 && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <div
              aria-hidden="true"
              style={{ flex: 1, height: 6, borderRadius: 999, background: 'rgba(125,129,93,0.15)', overflow: 'hidden' }}
            >
              <div
                style={{
                  width: `${(doneCount / items.length) * 100}%`,
                  height: '100%',
                  borderRadius: 999,
                  background: '#7d815d',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#5f6544', whiteSpace: 'nowrap' }}>
              {doneCount} of {items.length} done
            </span>
          </div>

          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {items.map((item, index) => {
              if (collapsed && !nextSteps.has(index)) return null;
              const isEditingThis = editingIndex === index;
              return (
                <li
                  key={index}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 0',
                    borderTop:
                      index === (collapsed ? Math.min(...nextSteps) : 0) ? 'none' : '1px solid rgba(125,129,93,0.12)',
                  }}
                >
                  {isEditingThis ? (
                    <>
                      <input
                        type="text"
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        autoFocus
                        aria-label="Step text"
                        style={{
                          flex: 1,
                          minWidth: 0,
                          padding: '7px 10px',
                          borderRadius: 10,
                          border: '1px solid rgba(125,129,93,0.35)',
                          fontSize: 14,
                          fontFamily: 'inherit',
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveEdit(index);
                          if (e.key === 'Escape') setEditingIndex(null);
                        }}
                      />
                      <button type="button" onClick={() => saveEdit(index)} style={{ ...rowButton, color: '#5f6544', fontWeight: 700 }}>
                        Save
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          if (!readOnly) toggleChecked(index);
                        }}
                        aria-pressed={item.checked}
                        aria-disabled={readOnly || undefined}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          flex: 1,
                          minWidth: 0,
                          padding: 0,
                          border: 'none',
                          background: 'none',
                          textAlign: 'left',
                          cursor: readOnly ? 'default' : 'pointer',
                          fontFamily: 'inherit',
                          fontSize: 14.5,
                          lineHeight: 1.4,
                          color: item.checked ? '#a09382' : '#33291f',
                          textDecoration: item.checked ? 'line-through' : 'none',
                        }}
                      >
                        <span
                          aria-hidden="true"
                          style={{
                            flex: '0 0 22px',
                            height: 22,
                            borderRadius: '50%',
                            border: item.checked ? 'none' : '2px solid #b8bd97',
                            background: item.checked ? '#7d815d' : '#fffdf9',
                            color: '#fff',
                            display: 'grid',
                            placeItems: 'center',
                            fontSize: 12,
                          }}
                        >
                          {item.checked ? '✓' : ''}
                        </span>
                        <span>{item.text}</span>
                      </button>
                      {manage && (
                        <>
                          <button type="button" onClick={() => startEditing(index)} aria-label={`Edit "${item.text}"`} style={rowButton}>
                            Edit
                          </button>
                          <button type="button" onClick={() => removeItem(index)} aria-label={`Remove "${item.text}"`} style={rowButton}>
                            ✕
                          </button>
                        </>
                      )}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
          {collapsed && nextSteps.size === 0 && (
            <p style={{ margin: '6px 0 0', fontSize: 14, color: '#5f6544', fontWeight: 600 }}>All steps done for this stage. 🌿</p>
          )}
          {items.length > NEXT_COUNT && !manage && (
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              style={{ ...rowButton, padding: '2px 0', marginTop: 4, color: '#6c7150', fontWeight: 700 }}
            >
              {showAll ? 'Show fewer' : `Show all ${items.length} steps`}
            </button>
          )}

          {!readOnly && (
          <div style={{ display: 'flex', gap: 16, marginTop: 6 }}>
            <button
              type="button"
              onClick={() => {
                setManage((m) => !m);
                setEditingIndex(null);
                setIsAdding(false);
              }}
              style={{ ...rowButton, padding: 0, color: '#6c7150', fontWeight: 700 }}
            >
              {manage ? 'Done editing' : 'Edit steps'}
            </button>
            {manage && !isAdding && (
              <button type="button" onClick={openAddForm} style={{ ...rowButton, padding: 0, color: '#6c7150', fontWeight: 700 }}>
                + Add a step
              </button>
            )}
          </div>
          )}
          {manage && (
            <p style={{ margin: '6px 0 0', fontSize: 12, color: '#a99c89', lineHeight: 1.4 }}>
              These steps are for your own tracking, not medical advice. Edit them to match your clinic's plan.
            </p>
          )}
        </>
      )}

      {!readOnly && cycleStage && items.length === 0 && !isAdding && (
        <button
          type="button"
          onClick={openAddForm}
          style={{
            background: '#fffdf9',
            border: '1px dashed #a4a883',
            borderRadius: 999,
            padding: '7px 14px',
            color: '#4f5a2f',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Add steps for this stage
        </button>
      )}

      {/* Add-checkpoint form with position picker */}
      {isAdding && (
        <div
          style={{
            background: '#fffdf9',
            border: '1px solid rgba(125,129,93,0.18)',
            borderRadius: 14,
            padding: '12px 14px',
            marginTop: 10,
          }}
        >
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            <input
              type="text"
              value={newItemText}
              onChange={(e) => setNewItemText(e.target.value)}
              placeholder="For example, lining scan at the clinic"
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

      {!readOnly && cycleStage === 'Fresh embryo transfer' && (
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