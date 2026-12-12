import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";
import { DateField } from "./Pickers";
import { TIMELINE_EVENT, deleteMoment, milestoneIdeas, saveMoment, sortedMoments, type Moment } from "../lib/timeline";
import { myTogetherId, todayKey } from "../lib/together";

/**
 * "Our milestones": the big steps and little moments, oldest first so it reads
 * like a story. Either linked person can add, edit or delete them.
 */
export default function TimelinePage({
  treatmentType,
  linked,
  otherName,
  solo,
}: {
  treatmentType?: string;
  linked: boolean;
  otherName?: string;
  solo?: boolean;
}) {
  const [, setTick] = useState(0);
  const [editing, setEditing] = useState<Moment | { preset: string } | null>(null);
  useEffect(() => {
    const refresh = () => setTick((n) => n + 1);
    window.addEventListener(TIMELINE_EVENT, refresh);
    window.addEventListener("ivf-sync-changed", refresh);
    return () => {
      window.removeEventListener(TIMELINE_EVENT, refresh);
      window.removeEventListener("ivf-sync-changed", refresh);
    };
  }, []);

  const moments = sortedMoments();
  const groups = new Map<string, Moment[]>();
  for (const m of moments) {
    const label = new Date(`${m.date}T12:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    groups.set(label, [...(groups.get(label) ?? []), m]);
  }
  const ideas = milestoneIdeas(treatmentType);
  const added = new Set(moments.map((m) => m.title.trim().toLowerCase()));
  // Suggest what usually comes after the latest step you've added.
  const steps = [...ideas[0].items, ...ideas[1].items];
  const reached = Math.max(-1, ...steps.map((st, i) => (added.has(st.toLowerCase()) ? i : -1)));
  // Clinics do the early steps in different orders, so any getting-started step
  // that's been skipped comes first (e.g. "First consultation" after "Tests done").
  const missed = reached < ideas[0].items.length ? ideas[0].items.slice(0, reached).filter((i) => !added.has(i.toLowerCase())) : [];
  const nextUp = [...missed, ...steps.slice(reached + 1).filter((i) => !added.has(i.toLowerCase()))].slice(0, 2);
  const me = myTogetherId();
  const our = solo ? "My" : "Our";

  return (
    <section className="tl" aria-labelledby="tl-title">
      <header className="tl-head">
        <h1 id="tl-title">{our} milestones</h1>
        <p>
          The big steps and little moments, from your first referral to now.
          {linked ? ` You and ${otherName || "your partner"} can both add to it.` : ""}
        </p>
        <button type="button" className="tl-add" onClick={() => setEditing({ preset: "" })}>
          <Icon name="sprout" size={17} color="inherit" /> Add a milestone
        </button>
      </header>

      {moments.length === 0 ? (
        <div className="tl-start">
          <p className="tl-start__title">Where did it all start?</p>
          <p className="tl-start__text">Add your first milestone. You can always go back and fill in dates later.</p>
          <div className="tl-ideas">
            {ideas[0].items.slice(0, 3).map((idea) => (
              <button key={idea} type="button" className="tl-idea" onClick={() => setEditing({ preset: idea })}>+ {idea}</button>
            ))}
          </div>
        </div>
      ) : (
        <>
          {[...groups].map(([label, items]) => (
            <div key={label} className="tl-group">
              <p className="tl-month">{label}</p>
              <ol className="tl-list">
                {items.map((m) => (
                  <Row key={m.id} moment={m} by={m.by === me ? (linked ? "You" : undefined) : m.name || otherName} onEdit={() => setEditing(m)} />
                ))}
              </ol>
            </div>
          ))}
          {nextUp.length > 0 && (
            <div className="tl-next">
              <span className="tl-dot tl-dot--next" aria-hidden="true"><Icon name="sprout" size={16} color="inherit" /></span>
              <div>
                <p className="tl-date">What's next?</p>
                <div className="tl-ideas" style={{ marginTop: 6 }}>
                  {nextUp.map((idea) => (
                    <button key={idea} type="button" className="tl-idea" onClick={() => setEditing({ preset: idea })}>+ {idea}</button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {editing &&
        createPortal(
          <MomentSheet
            moment={"id" in editing ? editing : null}
            preset={"preset" in editing ? editing.preset : ""}
            ideas={ideas}
            added={added}
            onClose={() => setEditing(null)}
          />,
          document.body,
        )}
      <style>{STYLES}</style>
    </section>
  );
}

function Row({ moment, by, onEdit }: { moment: Moment; by?: string; onEdit: () => void }) {
  const day = new Date(`${moment.date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  return (
    <li className="tl-row">
      <span className="tl-dot" aria-hidden="true"><Icon name="sprout" size={16} color="inherit" /></span>
      <div className="tl-body">
        <p className="tl-date">{day}{by ? ` · Added by ${by}` : ""}</p>
        <p className="tl-title">{moment.title}</p>
        {moment.note && <p className="tl-note">“{moment.note}”</p>}
      </div>
      <button type="button" className="tl-edit" onClick={onEdit} aria-label={`Edit “${moment.title}”`}>
        <Icon name="pencil" size={16} color="inherit" />
      </button>
    </li>
  );
}

function MomentSheet({
  moment,
  preset,
  ideas,
  added,
  onClose,
}: {
  moment: Moment | null;
  preset: string;
  ideas: { group: string; items: string[] }[];
  added: Set<string>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(moment?.title ?? preset);
  const [date, setDate] = useState(moment?.date ?? todayKey());
  const [note, setNote] = useState(moment?.note ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("[data-picker-open]") && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const canSave = title.trim().length > 0 && !!date;
  return (
    <div className="tl-sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tl-sheet" role="dialog" aria-modal="true" aria-labelledby="tl-sheet-title">
        <h2 id="tl-sheet-title">{moment ? "Edit milestone" : "Add a milestone"}</h2>
        {!moment && !preset &&
          ideas.map(({ group, items }) => (
            <div key={group} className="tl-idea-group">
              <p className="tl-idea-group__label">{group}</p>
              <div className="tl-ideas" role="group" aria-label={group}>
                {items.map((idea) => (
                  <button key={idea} type="button" className="tl-idea" aria-pressed={title === idea} onClick={() => setTitle(idea)}>
                    {added.has(idea.toLowerCase()) && <Icon name="check" size={13} color="inherit" />} {idea}
                  </button>
                ))}
              </div>
            </div>
          ))}
        <label className="tl-field">
          <span>What happened</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="Pick one above, or write your own" />
        </label>
        <div className="tl-field">
          <DateField value={date} onChange={setDate} label="When" max={todayKey()} required quick={["today", "yesterday"]} />
        </div>
        <label className="tl-field">
          <span>A few words (optional)</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={280} rows={3} placeholder="How it felt, what you want to remember" />
        </label>
        <div className="tl-actions">
          <button
            type="button"
            className="tl-save"
            disabled={!canSave}
            onClick={() => {
              saveMoment({ id: moment?.id, title, date, note });
              onClose();
            }}
          >
            Save
          </button>
          <button type="button" className="tl-link" onClick={onClose}>Cancel</button>
          {moment && (
            <button
              type="button"
              className="tl-link tl-link--danger"
              onClick={() => {
                if (!confirmDelete) return setConfirmDelete(true);
                deleteMoment(moment.id);
                onClose();
              }}
            >
              {confirmDelete ? "Tap again to delete" : "Delete"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const STYLES = `
  .tl { max-width: 640px; margin: 0 auto; padding-bottom: 40px; }
  .tl-head h1 { margin: 0; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 2rem; color: #33291f; }
  .tl-head p { margin: 8px 0 0; font-size: 0.95rem; line-height: 1.5; color: #6a5e50; }
  .tl-add { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; margin-top: 14px; padding: 0 18px; border: none; border-radius: 999px; background: #6c7150; color: #fbf8f2; font: inherit; font-size: 0.92rem; font-weight: 700; cursor: pointer; }
  .tl-month { margin: 26px 0 8px; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #a08a6e; }
  .tl-list { margin: 0; padding: 0; list-style: none; }
  .tl-row { position: relative; display: flex; align-items: flex-start; gap: 12px; padding: 0 0 18px; }
  .tl-row::before { content: ""; position: absolute; left: 17px; top: 36px; bottom: 0; width: 2px; background: #ece3d3; }
  .tl-group:last-of-type .tl-list .tl-row:last-child::before { display: none; }
  .tl-dot { flex: none; position: relative; z-index: 1; width: 36px; height: 36px; display: grid; place-items: center; border-radius: 50%; background: #f1ebe0; color: #7a6c5c; }
  .tl-row .tl-dot { background: #e9eddc; color: #5a5f40; }
  .tl-dot--next { background: transparent; border: 1.5px dashed #c9cfb0; color: #8a8f6c; box-sizing: border-box; }
  .tl-next { display: flex; align-items: flex-start; gap: 12px; margin-top: 4px; }
  .tl-start { margin-top: 22px; padding: 16px; border-radius: 20px; background: #fffdf9; border: 1px solid rgba(160, 138, 110, 0.2); }
  .tl-start__title { margin: 0; font-family: "DM Serif Text", Georgia, serif; font-size: 1.2rem; color: #33291f; }
  .tl-start__text { margin: 4px 0 12px; font-size: 0.9rem; line-height: 1.45; color: #6a5e50; }
  .tl-idea-group { margin-bottom: 10px; }
  .tl-idea-group__label { margin: 0 0 6px; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: #a08a6e; }
  .tl-idea { display: inline-flex; align-items: center; gap: 4px; }
  .tl-body { flex: 1; min-width: 0; padding-top: 2px; }
  .tl-date { margin: 0; font-size: 0.78rem; color: #8a7a68; }
  .tl-title { margin: 2px 0 0; font-size: 1rem; font-weight: 700; color: #33291f; }
  .tl-detail { margin: 2px 0 0; font-size: 0.88rem; color: #6a5e50; }
  .tl-note { margin: 4px 0 0; font-family: "DM Serif Text", Georgia, serif; font-style: italic; font-size: 0.95rem; line-height: 1.4; color: #4a3f33; }
  .tl-edit { flex: none; width: 40px; height: 40px; display: grid; place-items: center; border: none; border-radius: 50%; background: none; color: #a08a6e; cursor: pointer; }
  .tl-empty { margin: 26px 0 0; font-size: 0.95rem; line-height: 1.5; color: #7a6c5c; }
  .tl-sheet-backdrop { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: flex-end; justify-content: center; background: rgba(40, 30, 20, 0.35); }
  .tl-sheet { width: 100%; max-width: 560px; max-height: 92vh; overflow-y: auto; box-sizing: border-box; padding: 20px 16px 28px; border-radius: 24px 24px 0 0; background: #fbf8f2; }
  .tl-sheet h2 { margin: 0 0 12px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.4rem; color: #33291f; }
  .tl-ideas { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; }
  .tl-idea { min-height: 36px; padding: 0 12px; border-radius: 999px; border: 1px solid rgba(160, 138, 110, 0.3); background: #fffdf9; color: #4a3f33; font: inherit; font-size: 0.85rem; font-weight: 700; cursor: pointer; }
  .tl-idea[aria-pressed="true"] { background: #6c7150; border-color: #6c7150; color: #fbf8f2; }
  .tl-field { display: grid; gap: 6px; margin-top: 12px; }
  .tl-field > span { font-size: 0.85rem; font-weight: 700; color: #4a3f33; }
  .tl-field input, .tl-field textarea { width: 100%; box-sizing: border-box; padding: 10px 14px; min-height: 46px; border-radius: 14px; border: 1px solid rgba(160, 138, 110, 0.3); background: #fffdf9; font: inherit; font-size: 1rem; color: #33291f; resize: none; }
  .tl-actions { display: flex; align-items: center; gap: 18px; margin-top: 16px; flex-wrap: wrap; }
  .tl-save { min-height: 44px; padding: 0 22px; border: none; border-radius: 999px; background: #33291f; color: #fbf8f2; font: inherit; font-size: 0.92rem; font-weight: 700; cursor: pointer; }
  .tl-save:disabled { opacity: 0.4; cursor: default; }
  .tl-link { min-height: 40px; padding: 0; border: none; background: transparent; color: #9a6a2c; font: inherit; font-size: 0.9rem; font-weight: 700; cursor: pointer; }
  .tl-link--danger { margin-left: auto; color: #a24a4a; }
`;
