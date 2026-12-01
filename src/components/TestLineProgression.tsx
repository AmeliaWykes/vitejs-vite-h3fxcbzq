import { useEffect } from "react";
import { createPortal } from "react-dom";
import { STRIP_RATIO } from "./TestPhotoCropper";

const SANS = "'DM Sans', ui-sans-serif, system-ui, sans-serif";
const DISPLAY = "'DM Serif Text', Georgia, serif";

export interface StripEntry {
  date: string; // YYYY-MM-DD
  photo: string;
  result?: string;
}

interface TestLineProgressionProps {
  title: string;
  accent: string;
  soft: string;
  entries: StripEntry[];
  onClose: () => void;
}

function formatDate(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

/** Shows every saved test strip, oldest first, so lines can be compared over time. */
export default function TestLineProgression({ title, accent, soft, entries, onClose }: TestLineProgressionProps) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} line progression`}
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        background: "rgba(51,41,31,0.45)",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        fontFamily: SANS,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 560,
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#fbf8f2",
          borderRadius: "28px 28px 0 0",
          padding: "14px 20px calc(20px + env(safe-area-inset-bottom))",
          boxSizing: "border-box",
        }}
      >
        <div style={{ width: 42, height: 5, margin: "0 auto 12px", borderRadius: 999, background: "#d8cfbf" }} />
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <div>
            <p style={{ margin: 0, fontSize: 11.5, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: accent }}>
              Line progression
            </p>
            <h2 style={{ margin: "4px 0 4px", fontFamily: DISPLAY, fontSize: 22, fontWeight: 600, color: "#33291f" }}>{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              flexShrink: 0,
              width: 36,
              height: 36,
              borderRadius: "50%",
              border: "1px solid rgba(125,129,93,0.25)",
              background: "#fffdf9",
              color: "#33291f",
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>

        {sorted.length === 0 ? (
          <p style={{ margin: "14px 0 6px", fontSize: 14.5, lineHeight: 1.6, color: "#766858" }}>
            No photos yet. Add a photo when you log a test, and each one will line up here so you can see the lines change.
          </p>
        ) : (
          <>
            <p style={{ margin: "0 0 14px", fontSize: 13.5, lineHeight: 1.5, color: "#766858" }}>
              Oldest at the top. Compare how dark the test line is next to the control line each day.
            </p>
            <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 12 }}>
              {sorted.map((e) => (
                <li key={e.date} style={{ padding: 10, borderRadius: 18, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.16)" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "0 4px 8px" }}>
                    <span style={{ fontSize: 13.5, fontWeight: 700, color: "#33291f" }}>{formatDate(e.date)}</span>
                    {e.result && (
                      <span style={{ padding: "3px 10px", borderRadius: 999, background: soft, color: accent, fontSize: 12, fontWeight: 700 }}>
                        {e.result}
                      </span>
                    )}
                  </div>
                  <img
                    src={e.photo}
                    alt={`${title} on ${formatDate(e.date)}`}
                    style={{ display: "block", width: "100%", aspectRatio: `${STRIP_RATIO} / 1`, objectFit: "cover", borderRadius: 12, background: "#eee" }}
                  />
                </li>
              ))}
            </ol>
          </>
        )}
        <p style={{ margin: "14px 0 0", fontSize: 12, lineHeight: 1.5, color: "#a09382", textAlign: "center" }}>
          Photos can look different in different light, so use your clinic's blood test as the final answer.
        </p>
      </div>
    </div>,
    document.body,
  );
}
