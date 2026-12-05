import { useState, type CSSProperties, type ReactNode } from "react";
import { Icon, hasIcon } from "./Icon";

/** Shared bits for Health tab cards that fold down to one line. */

export const cardStyle: CSSProperties = {
  padding: 18,
  borderRadius: 24,
  background: "#fffdf9",
  border: "1px solid rgba(125,129,93,0.16)",
  boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
};

const H2: CSSProperties = { margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.3rem", color: "#33291f" };

/** Remembers whether a card or section is open on this phone (not synced). */
export function useRemembered(key: string, initial: boolean): [boolean, (v: boolean) => void] {
  const [v, setV] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initial : raw === "1";
    } catch {
      return initial;
    }
  });
  const set = (next: boolean) => {
    setV(next);
    try {
      localStorage.setItem(key, next ? "1" : "0");
    } catch {
      /* fine */
    }
  };
  return [v, set];
}

export function CardHeader({ id, title, open, onToggle, summary, icon }: { id: string; title: string; open: boolean; onToggle: () => void; summary?: string; icon?: string }) {
  return (
    <h2 id={id} style={{ margin: 0, fontSize: "inherit", fontWeight: "inherit" }}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: 0, border: "none", background: "none", font: "inherit", textAlign: "left", cursor: "pointer" }}
      >
        {icon && (
          <span aria-hidden="true" style={{ display: "grid", placeItems: "center", width: 38, height: 38, borderRadius: 12, background: "#f3f0e4", color: "#6c7150", fontSize: 19, flex: "none" }}>
            {hasIcon(icon) ? <Icon name={icon} size={21} /> : icon}
          </span>
        )}
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ ...H2, display: "block" }}>{title}</span>
          {!open && summary && (
            <span style={{ display: "block", marginTop: 2, fontSize: 14, fontFamily: '"DM Sans", ui-sans-serif, system-ui, sans-serif', fontWeight: 500, color: "#6f6457" }}>{summary}</span>
          )}
        </span>
        <span aria-hidden="true" style={{ color: "#6c7150", fontSize: 18, transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s ease" }}>⌄</span>
      </button>
    </h2>
  );
}

export function MoreButton({ open, onClick, label }: { open: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      style={{
        width: "100%",
        minHeight: 48,
        marginTop: 14,
        border: open ? "1px solid rgba(125,129,93,0.3)" : "none",
        borderRadius: 999,
        background: open ? "#fffdf9" : "#33291f",
        color: open ? "#5f6544" : "#fbf8f2",
        font: "inherit",
        fontSize: 15,
        fontWeight: 700,
        cursor: "pointer",
      }}
    >
      {open ? "Close ▴" : label}
    </button>
  );
}

/** A card with a tappable header that folds it to a one-line summary. */
export function CollapsibleCard({ id, title, icon, summary, storageKey, defaultOpen = false, children }: { id: string; title: string; icon?: string; summary?: string; storageKey: string; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useRemembered(storageKey, defaultOpen);
  return (
    <section style={cardStyle} aria-labelledby={id}>
      <CardHeader id={id} title={title} icon={icon} open={open} onToggle={() => setOpen(!open)} summary={summary} />
      {open && children}
    </section>
  );
}
