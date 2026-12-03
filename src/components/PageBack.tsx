/** A "← Back" link shown at the top of pages that aren't on the bottom menu. */
export default function PageBack({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <button
      type="button"
      onClick={onBack}
      className="page-back no-print"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        minHeight: 40,
        margin: "0 0 8px",
        padding: "6px 14px 6px 10px",
        border: "1px solid rgba(125,129,93,0.22)",
        borderRadius: 999,
        background: "rgba(255,253,249,0.85)",
        font: "inherit",
        fontSize: "0.92rem",
        fontWeight: 700,
        color: "#5f6447",
        cursor: "pointer",
      }}
    >
      <span aria-hidden="true">←</span> {label}
    </button>
  );
}
