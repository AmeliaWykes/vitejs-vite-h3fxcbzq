import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FB_STYLES } from "./Feedback";
import { LEAVING_LABEL, LEAVING_OPTIONS, deleteLeavingReason, listLeavingReasons, type LeavingId, type LeavingRow } from "../lib/leaving";

const STYLES = `
  .leave-box { margin: 0 0 16px; padding: 14px; border-radius: 18px; background: #f7f4ec; border: 1px solid rgba(125, 129, 93, 0.16); }
  .leave-box h3 { margin: 0 0 4px; font-size: 0.98rem; color: #33291f; }
  .leave-box > p { margin: 0 0 10px; font-size: 0.86rem; line-height: 1.5; color: #776a5a; }
  .leave-list { display: grid; gap: 6px; }
  .leave-opt { display: flex; gap: 10px; align-items: center; min-height: 40px; padding: 6px 10px; border-radius: 12px; background: #fffdf9;
    border: 1px solid rgba(125, 129, 93, 0.14); font-size: 0.9rem; color: #33291f; cursor: pointer; }
  .leave-opt input { width: 18px; height: 18px; accent-color: #6c7150; flex: 0 0 auto; margin: 0; }
  .leave-other { margin-top: 8px; width: 100%; box-sizing: border-box; min-height: 72px; padding: 10px 12px; border-radius: 12px;
    border: 1px solid rgba(125, 129, 93, 0.28); background: #fffdf9; font: inherit; font-size: 0.9rem; color: #33291f; resize: vertical; }
`;

/** The optional tick boxes shown in the "Delete my account" confirmation. */
export function LeavingReasons({
  value,
  onChange,
  other,
  onOther,
}: {
  value: LeavingId[];
  onChange: (v: LeavingId[]) => void;
  other: string;
  onOther: (v: string) => void;
}) {
  const toggle = (id: LeavingId) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  return (
    <fieldset className="leave-box" style={{ minWidth: 0 }}>
      <style>{STYLES}</style>
      <h3>Before you go (optional)</h3>
      <p>Would you tell us why you're leaving? Tick any that apply. Your answers don't include your name or email, and help us make the app better.</p>
      <div className="leave-list">
        {LEAVING_OPTIONS.map((o) => (
          <label key={o.id} className="leave-opt">
            <input type="checkbox" checked={value.includes(o.id)} onChange={() => toggle(o.id)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
      {value.includes("other") && (
        <textarea
          className="leave-other"
          value={other}
          maxLength={500}
          onChange={(e) => onOther(e.target.value)}
          placeholder="Tell us a little more, if you'd like. Please don't include your name or contact details."
          aria-label="Something else"
        />
      )}
    </fieldset>
  );
}

/** Moderators: why people left, with a count for each reason. */
export function LeavingSheet({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<LeavingRow[] | null | "loading">("loading");
  const [confirm, setConfirm] = useState("");

  useEffect(() => {
    void listLeavingReasons().then(setRows);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const all = Array.isArray(rows) ? rows : [];
  const counts = LEAVING_OPTIONS.map((o) => ({ ...o, n: all.filter((r) => r.reasons.includes(o.id)).length }))
    .filter((o) => o.n > 0)
    .sort((a, b) => b.n - a.n);
  const max = Math.max(1, ...counts.map((c) => c.n));

  return createPortal(
    <div className="fb-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <style>{FB_STYLES}</style>
      <div className="fb-sheet fb-sheet--tall" role="dialog" aria-modal="true" aria-labelledby="lv-title">
        <div className="fb-inbox-head">
          <h2 id="lv-title">Why people left</h2>
          <button type="button" className="fb-link" onClick={onClose}>Close</button>
        </div>
        <p className="fb-intro">
          Reasons people chose when deleting their account. Answers are optional and anonymous. Only moderators can see this.
        </p>
        {rows === "loading" && <p className="fb-small">Loading…</p>}
        {rows === null && <p className="fb-error">Couldn't load the answers. Please try again.</p>}
        {Array.isArray(rows) && !all.length && <p className="fb-small">No one has left with a reason yet.</p>}
        {all.length > 0 && (
          <>
            <p className="fb-small" style={{ marginBottom: 10 }}>
              <strong>{all.length}</strong> {all.length === 1 ? "person" : "people"} gave a reason
            </p>
            <ul style={{ listStyle: "none", margin: "0 0 18px", padding: 0, display: "grid", gap: 8 }}>
              {counts.map((c) => (
                <li key={c.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: "0.88rem", color: "#33291f", marginBottom: 4 }}>
                    <span>{c.label}</span>
                    <strong>{c.n}</strong>
                  </div>
                  <div style={{ height: 8, borderRadius: 999, background: "#eee9dc", overflow: "hidden" }}>
                    <div style={{ width: `${(c.n / max) * 100}%`, height: "100%", borderRadius: 999, background: "#6c7150" }} />
                  </div>
                </li>
              ))}
            </ul>
            <h3 style={{ margin: "0 0 8px", fontSize: "0.95rem", color: "#33291f" }}>Each answer</h3>
          </>
        )}
        <ul className="fb-list">
          {all.map((r) => (
            <li key={r.id} className="fb-item">
              <p className="fb-item__meta">
                {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                {r.role === "supporter" ? " · A supporter" : r.role === "owner" ? " · Someone in treatment" : ""}
              </p>
              <p style={{ margin: "2px 0 0", fontSize: "0.9rem", color: "#33291f", lineHeight: 1.5 }}>
                {r.reasons.map((id) => LEAVING_LABEL[id] ?? id).join(" · ") || "No reason ticked"}
              </p>
              {r.other && <p style={{ margin: "6px 0 0", fontSize: "0.9rem", color: "#4a3f33", lineHeight: 1.5, fontStyle: "italic" }}>"{r.other}"</p>}
              <div style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="fb-link"
                  style={{ color: confirm === r.id ? "#9a3d4a" : undefined }}
                  onClick={async () => {
                    if (confirm !== r.id) return setConfirm(r.id);
                    if (await deleteLeavingReason(r.id)) setRows(all.filter((x) => x.id !== r.id));
                    setConfirm("");
                  }}
                >
                  {confirm === r.id ? "Tap again to delete" : "Delete"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
