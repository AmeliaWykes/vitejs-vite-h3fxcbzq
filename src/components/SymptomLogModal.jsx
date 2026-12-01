import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";

const SEVERITY = [
  { id: "MILD", label: "Mild", dot: "#a4a883", bg: "#eef0e3", border: "#7d815d" },
  { id: "MODERATE", label: "Moderate", dot: "#e0b25c", bg: "#fbf1dc", border: "#d39a3e" },
  { id: "SEVERE", label: "Severe", dot: "#d77b8f", bg: "#fbeff0", border: "#c96479" },
];

const DURATION = [
  { id: "LT_1H", label: "< 1 hour" },
  { id: "1_3H", label: "1–3 hours" },
  { id: "3_6H", label: "3–6 hours" },
  { id: "6_24H", label: "6–24 hours" },
  { id: "GT_24H", label: "> 24 hours" },
  { id: "OTHER", label: "Other" },
];

const TRIGGERS = [
  { id: "AFTER_INJECTION", label: "After injection" },
  { id: "AFTER_MEDICATION", label: "After medication" },
  { id: "AFTER_MEALS", label: "After meals" },
  { id: "AFTER_WORKOUT_ACTIVITY", label: "After workout/activity" },
  { id: "DURING_SLEEP_WAKING", label: "During sleep / waking" },
  { id: "STRESS_ANXIETY", label: "Stress / anxiety" },
  { id: "NO_CLEAR_TRIGGER", label: "No clear trigger" },
  { id: "OTHER", label: "Other" },
];

export default function SymptomLogModal({
  open,
  dateLabel = "Today",
  symptomName,
  loggedEntry,
  onCancel,
  onSave,
}) {
  const initial = useMemo(() => {
    if (!loggedEntry) {
      return {
        severity: "",
        durationPreset: "",
        durationOtherText: "",
        triggerPresetIds: [],
        triggerOtherText: "",
      };
    }
    return {
      severity: loggedEntry.severity ?? "",
      durationPreset: loggedEntry.durationPreset ?? "",
      durationOtherText: loggedEntry.durationOtherText ?? "",
      triggerPresetIds: loggedEntry.triggerPresetIds ?? [],
      triggerOtherText: loggedEntry.triggerOtherText ?? "",
    };
  }, [loggedEntry]);

  const [severity, setSeverity] = useState(initial.severity);
  const [durationPreset, setDurationPreset] = useState(initial.durationPreset);
  const [durationOtherText, setDurationOtherText] = useState(initial.durationOtherText);
  const [triggerPresetIds, setTriggerPresetIds] = useState(initial.triggerPresetIds);
  const [triggerOtherText, setTriggerOtherText] = useState(initial.triggerOtherText);
  const [error, setError] = useState("");

  React.useEffect(() => {
    setSeverity(initial.severity);
    setDurationPreset(initial.durationPreset);
    setDurationOtherText(initial.durationOtherText);
    setTriggerPresetIds(initial.triggerPresetIds);
    setTriggerOtherText(initial.triggerOtherText);
    setError("");
  }, [initial]);

  function toggleTrigger(id) {
    setTriggerPresetIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  if (!open) return null;

  function handleSave() {
    if (durationPreset === "OTHER" && !durationOtherText.trim()) {
      setError("Please type the duration text for “Other”.");
      return;
    }
    if (triggerPresetIds.includes("OTHER") && !triggerOtherText.trim()) {
      setError("Please type the trigger text for “Other”.");
      return;
    }

    setError("");

    onSave({
      severity: severity || "",
      durationPreset: durationPreset || "",
      durationOtherText: durationPreset === "OTHER" ? durationOtherText.trim() : "",
      triggerPresetIds: triggerPresetIds || [],
      triggerOtherText: triggerPresetIds.includes("OTHER") ? triggerOtherText.trim() : "",
    });
  }

  const modalContent = (
    <div style={styles.backdrop}>
      <div style={styles.sheet}>
        <div style={styles.handle} />
        <div style={styles.header}>
          <div style={{ minWidth: 0 }}>
            <div style={styles.eyebrow}>Symptom · {dateLabel}</div>
            <div style={styles.title}>{symptomName}</div>
          </div>
          <button type="button" onClick={onCancel} style={styles.closeBtn} aria-label="Close">✕</button>
        </div>

        <div style={styles.body}>
          <div style={styles.section}>
            <div style={styles.label}>Severity</div>
            <div style={styles.pills}>
              {SEVERITY.map((s) => {
                const active = severity === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSeverity(active ? "" : s.id)}
                    aria-pressed={active}
                    style={{
                      ...styles.pill,
                      flex: 1,
                      justifyContent: "center",
                      ...(active ? { background: s.bg, border: `1.5px solid ${s.border}` } : {}),
                    }}
                  >
                    <span style={{ width: 9, height: 9, borderRadius: "50%", background: s.dot }} aria-hidden="true" />
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={styles.section}>
            <div style={styles.label}>Duration</div>
            <div style={styles.pills}>
              {DURATION.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDurationPreset(durationPreset === d.id ? "" : d.id)}
                  aria-pressed={durationPreset === d.id}
                  style={durationPreset === d.id ? styles.pillActive : styles.pill}
                >
                  {d.label}
                </button>
              ))}
            </div>

            {durationPreset === "OTHER" && (
              <div style={{ marginTop: 10 }}>
                <input
                  value={durationOtherText}
                  onChange={(e) => setDurationOtherText(e.target.value)}
                  placeholder="Type duration (required)"
                  style={styles.input}
                />
              </div>
            )}
          </div>

          <div style={styles.section}>
            <div style={styles.label}>
              What might have triggered it? <span style={{ fontWeight: 600, color: "#a09382" }}>Pick any</span>
            </div>
            <div style={styles.pills}>
              {TRIGGERS.map((t) => {
                const active = triggerPresetIds.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTrigger(t.id)}
                    aria-pressed={active}
                    style={active ? styles.pillActive : styles.pill}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {triggerPresetIds.includes("OTHER") && (
              <div style={{ marginTop: 10 }}>
                <input
                  value={triggerOtherText}
                  onChange={(e) => setTriggerOtherText(e.target.value)}
                  placeholder="Type trigger (required)"
                  style={styles.input}
                />
              </div>
            )}
          </div>

          {error && (
            <div style={styles.error}>
              {error}
            </div>
          )}
        </div>

        <div style={styles.footer}>
          <button type="button" onClick={onCancel} style={styles.secondaryBtn}>
            Cancel
          </button>
          <button type="button" onClick={handleSave} style={styles.primaryBtn}>
            Save symptom
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

const SANS = "'DM Sans', ui-sans-serif, system-ui, sans-serif";
const DISPLAY = "'DM Serif Text', Georgia, serif";

const styles = {
  backdrop: {
    position: "fixed",
    inset: 0,
    background: "rgba(51, 41, 31, 0.38)",
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "center",
    zIndex: 9999,
    fontFamily: SANS,
  },
  sheet: {
    width: "100%",
    maxWidth: 560,
    overflow: "hidden",
    maxHeight: "88vh",
    display: "flex",
    flexDirection: "column",
    background: "#fbf8f2",
    borderRadius: "28px 28px 0 0",
    boxShadow: "0 -16px 50px rgba(51, 41, 31, 0.18)",
    paddingBottom: "env(safe-area-inset-bottom)",
  },
  handle: { width: 42, height: 5, margin: "10px auto 2px", borderRadius: 999, background: "#d8cfbf", flexShrink: 0 },
  header: {
    padding: "12px 20px 8px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    flexShrink: 0,
  },
  eyebrow: { fontSize: 11.5, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#9f6d47" },
  title: { fontFamily: DISPLAY, fontWeight: 600, fontSize: 24, color: "#33291f", marginTop: 4, lineHeight: 1.2 },
  closeBtn: {
    flexShrink: 0,
    width: 36,
    height: 36,
    borderRadius: "50%",
    border: "1px solid rgba(125,129,93,0.25)",
    background: "#fffdf9",
    color: "#33291f",
    fontSize: 15,
    cursor: "pointer",
  },
  body: {
    padding: "4px 20px 12px",
    flex: 1,
    minHeight: 0,
    overflow: "auto",
  },
  footer: {
    padding: "12px 20px 18px",
    borderTop: "1px solid rgba(125,129,93,0.14)",
    display: "flex",
    gap: 10,
    flexShrink: 0,
    background: "#fbf8f2",
  },
  section: {
    marginTop: 14,
    padding: 16,
    borderRadius: 20,
    background: "rgba(255,253,249,0.95)",
    border: "1px solid rgba(125,129,93,0.16)",
  },
  label: { color: "#33291f", fontSize: 14, fontWeight: 800, marginBottom: 10 },
  pills: { display: "flex", flexWrap: "wrap", gap: 8 },
  pill: {
    display: "inline-flex",
    alignItems: "center",
    gap: 7,
    padding: "8px 14px",
    borderRadius: 999,
    border: "1px solid rgba(125,129,93,0.25)",
    background: "#fffdf9",
    color: "#33291f",
    cursor: "pointer",
    fontFamily: SANS,
    fontSize: 13.5,
    fontWeight: 700,
  },
  pillActive: {
    display: "inline-flex",
    alignItems: "center",
    gap: 7,
    padding: "8px 14px",
    borderRadius: 999,
    border: "1.5px solid #7d815d",
    background: "#eef0e3",
    color: "#33291f",
    cursor: "pointer",
    fontFamily: SANS,
    fontSize: 13.5,
    fontWeight: 700,
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px 14px",
    borderRadius: 14,
    border: "1px solid rgba(125,129,93,0.3)",
    background: "#fffdf9",
    fontFamily: SANS,
    fontSize: 15,
    color: "#33291f",
  },
  primaryBtn: {
    flex: 2,
    padding: "13px 16px",
    borderRadius: 999,
    border: "none",
    background: "#33291f",
    color: "#fbf8f2",
    cursor: "pointer",
    fontFamily: SANS,
    fontSize: 15,
    fontWeight: 700,
  },
  secondaryBtn: {
    flex: 1,
    padding: "13px 16px",
    borderRadius: 999,
    border: "1px solid rgba(125,129,93,0.3)",
    background: "#fffdf9",
    color: "#33291f",
    cursor: "pointer",
    fontFamily: SANS,
    fontSize: 15,
    fontWeight: 700,
  },
  error: {
    marginTop: 12,
    padding: "10px 14px",
    borderRadius: 14,
    background: "#fbeff0",
    border: "1px solid rgba(201,100,121,0.3)",
    color: "#9a3f52",
    fontSize: 13.5,
  },
};
