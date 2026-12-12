import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

/**
 * Remembers which home sections are minimised, on this phone only
 * (the key doesn't start with "ivf-", so it isn't synced).
 */
const KEY = "ui-minimised";

function readAll(): Record<string, boolean> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

const OPEN_EVENT = "ui-minimised-open";

/** Opens a minimised home section from elsewhere (e.g. a "tap to see" banner). */
export function openSection(id: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [id]: false }));
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: id }));
}

export function useMinimised(id: string): [boolean, () => void] {
  const [min, setMin] = useState(() => Boolean(readAll()[id]));
  useEffect(() => {
    const onOpen = (e: Event) => {
      if ((e as CustomEvent).detail === id) setMin(false);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [id]);
  const toggle = () => {
    const next = !min;
    setMin(next);
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [id]: next }));
    } catch {
      /* storage blocked */
    }
  };
  return [min, toggle];
}

const toggleStyle: CSSProperties = {
  flex: "0 0 auto",
  display: "inline-grid",
  placeItems: "center",
  width: 36,
  height: 36,
  padding: 0,
  border: "1px solid rgba(125,129,93,0.22)",
  borderRadius: 999,
  background: "rgba(255,253,249,0.85)",
  font: "inherit",
  fontSize: 13,
  fontWeight: 700,
  color: "#5f6447",
  cursor: "pointer",
};

/** A small round chevron button: points up to minimise, down to show again. */
export function MinimiseToggle({ minimised, onToggle, label }: { minimised: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={!minimised}
      aria-label={`${minimised ? "Show" : "Minimise"} ${label}`}
      style={toggleStyle}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ transform: minimised ? "rotate(180deg)" : "none", transition: "transform 0.2s ease" }}
      >
        <path d="M6 15l6-6 6 6" />
      </svg>
    </button>
  );
}

/** A home section with a heading that can be minimised to just the heading. */
export default function MinimiseSection({
  id,
  title,
  children,
}: {
  id: string;
  title: ReactNode;
  children: ReactNode;
}) {
  const [minimised, toggle] = useMinimised(id);
  return (
    <section id={`section-${id}`} aria-label={typeof title === "string" ? title : undefined} style={{ scrollMarginTop: 12 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          margin: minimised ? "14px 2px 0" : "14px 2px 12px",
        }}
      >
        <h2 className="home-section-title" style={{ margin: 0 }}>
          {title}
        </h2>
        <MinimiseToggle minimised={minimised} onToggle={toggle} label={typeof title === "string" ? title : "section"} />
      </div>
      {!minimised && children}
    </section>
  );
}
