import React, { useEffect, useState } from 'react';
import { stagesFor } from './JourneyMap';

interface Props {
  cycleStage: string;
  onAdvanceStage: (nextStage: string) => void;
  /** Partner's view: show progress but allow no changes. */
  readOnly?: boolean;
  /** "IVF" (default) or "IUI": decides which stage comes next. */
  treatmentType?: string;
}

interface ChecklistItem {
  text: string;
  checked: boolean;
}

const STORAGE_KEY = 'ivf-stage-checklist';


// Standard starting checklist — fully editable, removable, and reorderable per stage.
// These are general examples of common appointments/tasks, not medical advice —
// edit them to match your own clinic's plan.
const DEFAULT_ITEMS: Record<string, string[]> = {
  // Surrogacy (intended parents). UK law points are kept to plain facts.
  'Surrogacy planning': [
    'First consultation with a fertility clinic',
    'Talked to a surrogacy organisation or a solicitor about how UK surrogacy works',
    'Found our surrogate, or started looking',
    'Got to know each other and talked through what everyone expects',
    'Written surrogacy agreement (not legally binding in the UK, but it helps everyone)',
    'Agreed how the surrogate\'s expenses will be covered',
    'Implications counselling for everyone involved',
    'Screening bloods for both of us',
    'Semen analysis done',
    'Signed consent forms',
  ],
  'Surrogacy eggs': [
    'Decided where the eggs will come from (a donor or our surrogate)',
    'Egg donor chosen and matched, if using one',
    'Donor screening and information received',
    'Decided whose sperm will be used',
    'Egg collection date confirmed',
  ],
  'Surrogacy embryos': [
    'Sperm sample given on the day',
    'Fertilisation update from the embryology team',
    'Embryo updates written down',
    'Talked to the clinic about freezing any extra embryos',
  ],
  'Surrogacy transfer': [
    'Our surrogate has started preparation medication',
    'Lining scan done',
    'Transfer date and time confirmed',
    'Decided who\'s going to be there on the day',
    'Transfer day',
  ],
  'Surrogacy wait': [
    'Test date confirmed',
    'Agreed with our surrogate how and when we\'ll hear the result',
    'Planned something to take our minds off the wait',
  ],
  'Surrogacy pregnancy': [
    'First pregnancy scan',
    'Agreed which antenatal appointments we\'ll go to',
    'Hospital told about the surrogacy arrangement',
    'Talked through the birth plan with our surrogate',
    'Checked our leave and pay at work',
  ],
  'Parental order': [
    'Birth registered (our surrogate is named on the first birth certificate)',
    'Applied for a parental order (must be within 6 months of the birth)',
    'Court hearing attended, if needed',
    'Parental order granted',
    'New birth certificate received',
  ],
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
  'IUI preparing': [
    'Initial consultation with the clinic',
    'Checked the tubes are open (HyCoSy or HSG scan), if asked',
    'Semen analysis done, or donor sperm chosen',
    'Screening bloods done',
    'Signed consent forms',
    'Funding confirmed (NHS or self-funded) and costs agreed',
    'Received our treatment plan',
    'Medication ordered, if it\'s a medicated cycle',
    'Called the clinic on day 1 of my period',
  ],
  Monitoring: [
    'Started medication, if prescribed (e.g. letrozole, clomifene or injections)',
    'First monitoring scan',
    'Follicle tracking scans attended',
    'Ovulation tests or blood tests done, if asked',
    'Got trigger injection instructions and time, if needed',
    'Trigger injection taken at the exact time',
  ],
  Insemination: [
    'IUI time confirmed',
    'Partner\'s sample produced on the day, or donor sperm confirmed',
    'Attended the IUI appointment',
    'Started progesterone, if prescribed',
    'Pregnancy test date given',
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

/** Fresh or frozen transfer, chosen on the embryo card, so the right transfer card comes next. */
const TRANSFER_PLAN_KEY = 'ivf-transfer-plan';
type TransferPlan = 'fresh' | 'frozen' | '';
function readTransferPlan(): TransferPlan {
  try {
    const v = localStorage.getItem(TRANSFER_PLAN_KEY);
    return v === 'fresh' || v === 'frozen' ? v : '';
  } catch {
    return '';
  }
}

function getNextStage(stage: string, treatmentType?: string): string | null {
  const order = stagesFor(treatmentType);
  const index = order.indexOf(stage);
  if (index === -1 || index === order.length - 1) return null;
  // After a fresh transfer, the wait comes next (frozen transfer is a separate path).
  if (stage === 'Fresh embryo transfer') return 'Two-week wait';
  if (stage === 'Fertilisation' && readTransferPlan() === 'frozen') return 'Frozen embryo transfer';
  return order[index + 1];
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

export default function HomeStageTracker({ cycleStage, onAdvanceStage, readOnly = false, treatmentType }: Props) {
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
  const [transferPlan, setTransferPlanState] = useState<TransferPlan>(readTransferPlan);
  const setTransferPlan = (plan: TransferPlan) => {
    const next = transferPlan === plan ? '' : plan;
    setTransferPlanState(next);
    try {
      if (next) localStorage.setItem(TRANSFER_PLAN_KEY, next);
      else localStorage.removeItem(TRANSFER_PLAN_KEY);
    } catch {
      // ignore storage errors
    }
  };
  const asksTransferPlan = !readOnly && treatmentType !== 'IUI' && cycleStage === 'Fertilisation';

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
      const nextStage = getNextStage(cycleStage, treatmentType);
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
  const NEXT_COUNT = 1;
  const nextSteps = new Set(
    items
      .map((item, i) => ({ item, i }))
      .filter(({ item }) => !item.checked)
      .slice(0, NEXT_COUNT)
      .map(({ i }) => i),
  );
  const collapsed = !showAll && !manage && items.length > NEXT_COUNT;
  const rowButton: React.CSSProperties = {
    flex: '0 0 auto',
    minWidth: 40,
    minHeight: 40,
    padding: '0 12px',
    border: '1px solid rgba(125,129,93,0.25)',
    borderRadius: 999,
    background: '#fffdf9',
    cursor: 'pointer',
    lineHeight: 1,
    fontFamily: 'inherit',
    fontSize: 15,
    fontWeight: 700,
    color: '#6c7150',
  };
  /** Full-size pill buttons for the actions under the list. */
  const stepLink: React.CSSProperties = {
    minHeight: 40,
    padding: 0,
    border: 'none',
    background: 'none',
    font: 'inherit',
    fontSize: 14,
    fontWeight: 700,
    color: '#5f6544',
    cursor: 'pointer',
  };
  const pillButton: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    padding: '0 18px',
    border: '1px solid rgba(125,129,93,0.3)',
    borderRadius: 999,
    background: '#fffdf9',
    cursor: 'pointer',
    fontFamily: 'inherit',
    fontSize: 15,
    fontWeight: 700,
    color: '#5f6544',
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
            <span style={{ fontSize: 14, fontWeight: 700, color: '#5f6544', whiteSpace: 'nowrap' }}>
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
                          padding: '9px 12px',
                          borderRadius: 10,
                          border: '1px solid rgba(125,129,93,0.35)',
                          fontSize: 16,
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
            <p style={{ margin: '6px 0 0', fontSize: 14, color: '#5f6544', fontWeight: 600 }}>All steps done for this stage.</p>
          )}
          {/* Small links rather than big buttons, so the card stays short. */}
          {!manage && (items.length > NEXT_COUNT || !readOnly) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 8 }}>
            {items.length > NEXT_COUNT ? (
              <button type="button" onClick={() => setShowAll((v) => !v)} style={stepLink}>
                {showAll ? 'Show fewer' : `See all ${items.length} steps`}
              </button>
            ) : <span />}
            {!readOnly && (
              <button
                type="button"
                onClick={() => {
                  setManage(true);
                  setEditingIndex(null);
                  setIsAdding(false);
                }}
                style={{ ...stepLink, color: '#8a7d68' }}
              >
                Edit steps
              </button>
            )}
          </div>
          )}

          {!readOnly && manage && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
            <button
              type="button"
              onClick={() => {
                setManage(false);
                setEditingIndex(null);
                setIsAdding(false);
              }}
              style={{ ...pillButton, flex: 1, background: '#33291f', color: '#fbf8f2', border: 'none' }}
            >
              Done editing
            </button>
            {manage && !isAdding && (
              <button type="button" onClick={openAddForm} style={{ ...pillButton, flex: 1 }}>
                + Add a step
              </button>
            )}
          </div>
          )}
          {manage && (
            <p style={{ margin: '8px 0 0', fontSize: 13, color: '#8a7d68', lineHeight: 1.45 }}>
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
            minHeight: 44,
            padding: '0 18px',
            color: '#4f5a2f',
            fontSize: 15,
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
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid #d8cdb8',
                fontSize: 16,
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
            <label style={{ fontSize: 15, color: '#6f6457' }}>
              Insert at position:
            </label>
            <select
              value={newItemPosition}
              onChange={(e) => setNewItemPosition(Number(e.target.value))}
              style={{
                minHeight: 40,
                padding: '6px 10px',
                borderRadius: 10,
                border: '1px solid #d8cdb8',
                fontSize: 16,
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
                background: '#33291f',
                color: '#fbf8f2',
                border: 'none',
                borderRadius: 999,
                minHeight: 44,
                padding: '0 22px',
                fontSize: 15,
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
                minHeight: 44,
                padding: '0 8px',
                color: '#6f6457',
                fontSize: 15,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {asksTransferPlan && (
        <div
          role="group"
          aria-labelledby="transfer-plan-q"
          style={{ marginTop: 16, padding: '14px 14px 12px', borderRadius: 18, background: '#f6f3ea', border: '1px solid rgba(125,129,93,0.18)' }}
        >
          <p id="transfer-plan-q" style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#33291f' }}>
            Are you having a fresh or frozen transfer?
          </p>
          {readOnly ? (
            <p style={{ margin: '6px 0 0', fontSize: 14, color: '#6f6457' }}>
              {transferPlan === 'fresh' ? 'Fresh transfer' : transferPlan === 'frozen' ? 'Frozen transfer' : 'Not decided yet'}
            </p>
          ) : (
            <>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                {(['fresh', 'frozen'] as const).map((plan) => {
                  const on = transferPlan === plan;
                  return (
                    <button
                      key={plan}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setTransferPlan(plan)}
                      style={{
                        flex: 1,
                        minHeight: 44,
                        borderRadius: 999,
                        border: on ? '1.5px solid #5f6544' : '1px solid rgba(125,129,93,0.35)',
                        background: on ? '#5f6544' : '#fffdf9',
                        color: on ? '#fffdf9' : '#5f6544',
                        font: 'inherit',
                        fontSize: 15,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {on ? '✓ ' : ''}
                      {plan === 'fresh' ? 'Fresh' : 'Frozen'}
                    </button>
                  );
                })}
              </div>
              <p style={{ margin: '8px 0 0', fontSize: 13, lineHeight: 1.5, color: '#6f6457' }}>
                {transferPlan === 'fresh'
                  ? "When you've finished these steps, your next card will be Transfer (fresh)."
                  : transferPlan === 'frozen'
                    ? "When you've finished these steps, your next card will be Transfer (frozen), with its own prep steps."
                    : "Not sure yet? That's fine. Your clinic will usually let you know, and you can choose here any time."}
              </p>
            </>
          )}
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
            minHeight: 44,
            color: '#5f6544',
            fontSize: 15,
            fontWeight: 700,
            textDecoration: 'underline',
            cursor: 'pointer',
          }}
        >
          Not doing a fresh transfer? Skip to Transfer (frozen) →
        </button>
      )}
    </div>
  );
}
