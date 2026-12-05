import type { CSSProperties } from "react";

/** The plain back arrow used at the top of every page that isn't on the bottom menu. */
export function BackIcon({ label }: { label: string }) {
  return (
    <>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 12H5M11 6l-6 6 6 6" />
      </svg>
      <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>Back to {label}</span>
    </>
  );
}

/** Round button shape for the back arrow. */
export const backCircle: CSSProperties = {
  display: "inline-grid",
  placeItems: "center",
  width: 42,
  height: 42,
  padding: 0,
  borderRadius: 999,
  border: "1px solid rgba(125,129,93,0.22)",
  background: "rgba(255,253,249,0.85)",
  color: "#5f6447",
  cursor: "pointer",
  position: "relative",
};

export default function PageBack({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <button type="button" onClick={onBack} className="page-back no-print" style={{ ...backCircle, margin: "0 0 8px" }}>
      <BackIcon label={label} />
    </button>
  );
}
