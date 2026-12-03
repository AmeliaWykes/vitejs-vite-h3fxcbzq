import type { ReactNode } from "react";
import { MiniTest } from "./LogIcons";
import { STRIP_RATIO } from "./TestPhotoCropper";

type Result = "Negative" | "Positive";

/** One test (ovulation or pregnancy) in the daily log: result, photo and line comparison. */
export function TestCard({
  title,
  accent,
  soft,
  ink,
  value,
  onValue,
  photo,
  onPickPhoto,
  onAdjustPhoto,
  onRemovePhoto,
  onCompare,
  children,
}: {
  title: string;
  /** Line colour, e.g. the blue of ovulation tests. */
  accent: string;
  /** Pale background tint. */
  soft: string;
  /** Darker text colour in the same family. */
  ink: string;
  value: string;
  onValue: (v: string) => void;
  photo: string | null;
  onPickPhoto: (src: string) => void;
  onAdjustPhoto: () => void;
  onRemovePhoto: () => void;
  onCompare: () => void;
  children?: ReactNode;
}) {
  const pick = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const src = (ev.target?.result as string) || "";
      if (src) onPickPhoto(src);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      style={{
        borderRadius: 22,
        background: "#fffdf9",
        border: "1px solid rgba(125,129,93,0.16)",
        padding: 16,
        boxShadow: "0 10px 24px -22px rgba(51,41,31,0.5)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
        <span
          aria-hidden="true"
          style={{ width: 34, height: 34, borderRadius: 12, background: soft, display: "grid", placeItems: "center", flex: "0 0 auto" }}
        >
          <MiniTest result="Positive" color={accent} size={16} />
        </span>
        <strong style={{ flex: 1, fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: 17, color: "#33291f" }}>
          {title}
        </strong>
        <button
          type="button"
          onClick={onCompare}
          style={{ border: "none", background: "none", padding: "6px 0", font: "inherit", fontSize: 13, fontWeight: 700, color: ink, cursor: "pointer" }}
        >
          Compare lines →
        </button>
      </div>

      <div role="group" aria-label={`${title} result`} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {(["Negative", "Positive"] as Result[]).map((val) => {
          const on = value === val;
          return (
            <button
              key={val}
              type="button"
              aria-pressed={on}
              onClick={() => onValue(on ? "" : val)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                minHeight: 46,
                borderRadius: 14,
                border: on ? `1.5px solid ${accent}` : "1px solid rgba(125,129,93,0.22)",
                background: on ? soft : "#fffdf9",
                color: on ? ink : "#4a3f33",
                font: "inherit",
                fontSize: 14,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <MiniTest result={val} color={on ? accent : "#b9ae9c"} size={13} />
              {val}
            </button>
          );
        })}
      </div>

      {photo ? (
        <div style={{ marginTop: 12 }}>
          <img
            src={photo}
            alt={`${title} result lines`}
            style={{
              width: "100%",
              aspectRatio: `${STRIP_RATIO} / 1`,
              objectFit: "cover",
              borderRadius: 14,
              display: "block",
              border: "1px solid rgba(125,129,93,0.16)",
            }}
          />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 18, marginTop: 6 }}>
            <button
              type="button"
              onClick={onAdjustPhoto}
              style={{ border: "none", background: "none", padding: "6px 0", font: "inherit", fontSize: 13, fontWeight: 700, color: "#6c7150", cursor: "pointer" }}
            >
              Adjust
            </button>
            <button
              type="button"
              onClick={onRemovePhoto}
              style={{ border: "none", background: "none", padding: "6px 0", font: "inherit", fontSize: 13, fontWeight: 700, color: "#a65d68", cursor: "pointer" }}
            >
              Remove photo
            </button>
          </div>
        </div>
      ) : (
        <label
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            marginTop: 10,
            minHeight: 46,
            borderRadius: 14,
            background: "#f7f3ea",
            color: "#5f6447",
            fontSize: 14,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.4-2h5l1.4 2h1.6A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z" />
            <circle cx="12" cy="12.5" r="3.5" />
          </svg>
          Add a photo
          <input
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      )}

      {children}
    </div>
  );
}
