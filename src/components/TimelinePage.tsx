import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";
import { DateField } from "./Pickers";
import { MOMENT_IDEAS, TIMELINE_EVENT, buildTimeline, deleteMoment, saveMoment, type Moment, type TimelineItem } from "../lib/timeline";
import { myTogetherId, todayKey } from "../lib/together";

/**
 * "Our journey": everything so far on one timeline, newest first, with a few
 * things coming up at the top. Either linked person can add their own moments.
 */
export default function TimelinePage({
  show,
  linked,
  otherName,
  solo,
}: {
  show: { appointments: boolean; medication: boolean; embryos: boolean; countdown: boolean };
  linked: boolean;
  otherName?: string;
  solo?: boolean;
}) {
  const [, setTick] = useState(0);
  const [editing, setEditing] = useState<Moment | "new" | null>(null);
  useEffect(() => {
    const refresh = () => setTick((n) => n + 1);
    window.addEventListener(TIMELINE_EVENT, refresh);
    window.addEventListener("ivf-sync-changed", refresh);
    return () => {
      window.removeEventListener(TIMELINE_EVENT, refresh);
      window.removeEventListener("ivf-sync-changed", refresh);
    };
  }, []);

  const { past, coming } = buildTimeline(show);
  const months = new Map<string, TimelineItem[]>();
  for (const item of past) {
    const label = new Date(`${item.date}T12:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    months.set(label, [...(months.get(label) ?? []), item]);
  }
  const me = myTogetherId();
  const title = solo ? "My journey" : "Our journey";

  return (
    <section className="tl" aria-labelledby="tl-title">
      <header className="tl-head">
        <h1 id="tl-title">{title}</h1>
        <p>
          Every step so far, in one place. Appointments, medication and embryos appear on their own.
          {linked ? ` You and ${otherName || "your partner"} can both add your own moments.` : " Add your own moments too."}
        </p>
        <button type="button" className="tl-add" onClick={() => setEditing("new")}>
          <Icon name="sprout" size={17} color="inherit" /> Add a moment
        </button>
      </header>

      {coming.length > 0 && (
        <div className="tl-group">
          <p className="tl-month">Coming up</p>
          <ol className="tl-list">
            {coming.map((item) => (
              <Row key={item.key} item={item} faded />
            ))}
          </ol>
        </div>
      )}

      {past.length === 0 ? (
        <p className="tl-empty">Nothing here yet. As you add appointments and medication, or your own moments, they'll appear here.</p>
      ) : (
        [...months].map(([label, items]) => (
          <div key={label} className="tl-group">
            <p className="tl-month">{label}</p>
            <ol className="tl-list">
              {items.map((item) => (
                <Row
                  key={item.key}
                  item={item}
                  by={item.moment ? (item.moment.by === me ? (linked ? "You" : undefined) : item.moment.name || otherName) : undefined}
                  onEdit={item.moment ? () => setEditing(item.moment!) : undefined}
                />
              ))}
            </ol>
          </div>
        ))
      )}

      {editing && createPortal(<MomentSheet moment={editing === "new" ? null : editing} onClose={() => setEditing(null)} />, document.body)}
      <style>{STYLES}</style>
    </section>
  );
}

function Row({ item, faded, by, onEdit }: { item: TimelineItem; faded?: boolean; by?: string; onEdit?: () => void }) {
  const day = new Date(`${item.date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  return (
    <li className={`tl-row tl-row--${item.kind}${faded ? " tl-row--faded" : ""}`}>
      <span className="tl-dot" aria-hidden="true"><Icon name={item.icon} size={16} color="inherit" /></span>
      <div className="tl-body">
        <p className="tl-date">{day}{by ? ` · Added by ${by}` : ""}</p>
        <p className="tl-title">{item.title}</p>
        {item.detail && <p className={item.kind === "moment" ? "tl-note" : "tl-detail"}>{item.kind === "moment" ? `“${item.detail}”` : item.detail}</p>}
      </div>
      {onEdit && (
        <button type="button" className="tl-edit" onClick={onEdit} aria-label={`Edit “${item.title}”`}>
          <Icon name="pencil" size={16} color="inherit" />
        </button>
      )}
    </li>
  );
}

function MomentSheet({ moment, onClose }: { moment: Moment | null; onClose: () => void }) {
  const [title, setTitle] = useState(moment?.title ?? "");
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
        <h2 id="tl-sheet-title">{moment ? "Edit moment" : "Add a moment"}</h2>
        {!moment && (
          <div className="tl-ideas" role="group" aria-label="Ideas">
            {MOMENT_IDEAS.map((idea) => (
              <button key={idea} type="button" className="tl-idea" aria-pressed={title === idea} onClick={() => setTitle(idea)}>{idea}</button>
            ))}
          </div>
        )}
        <label className="tl-field">
          <span>What happened</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="e.g. First scan" />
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
  .tl-list .tl-row:last-child::before { display: none; }
  .tl-dot { flex: none; position: relative; z-index: 1; width: 36px; height: 36px; display: grid; place-items: center; border-radius: 50%; background: #f1ebe0; color: #7a6c5c; }
  .tl-row--moment .tl-dot { background: #e9eddc; color: #5a5f40; }
  .tl-row--embryos .tl-dot { background: #e6eef4; color: #4c6a80; }
  .tl-row--test .tl-dot { background: #fbe6e9; color: #9a5560; }
  .tl-row--faded { opacity: 0.7; }
  .tl-row--faded .tl-dot { background: transparent; border: 1.5px dashed #d8cfbf; }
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
