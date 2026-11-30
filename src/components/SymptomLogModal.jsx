import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";

const SEVERITY = [
  { id: "MILD", label: "Mild" },
  { id: "MODERATE", label: "Moderate" },
  { id: "SEVERE", label: "Severe" },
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
        <div style={styles.header}>
          <div>
            <div style={styles.title}>Symptoms</div>
            <div style={styles.subtitle}>Logging for: Today</div>
          </div>
          <button onClick={onCancel} style={styles.closeBtn}>✕</button>
        </div>

        <div style={styles.body}>
          <div style={styles.section}>
            <div style={styles.label}>Symptom</div>
            <div style={styles.value}>{symptomName}</div>
          </div>

          <div style={styles.section}>
            <div style={styles.label}>Severity</div>
            <div style={styles.pills}>
              {SEVERITY.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSeverity(s.id)}
                  style={severity === s.id ? styles.pillActive : styles.pill}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div style={styles.section}>
            <div style={styles.label}>Duration</div>
            <div style={styles.pills}>
              {DURATION.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setDurationPreset(d.id)}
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
            <div style={styles.label}>Triggers (multi-select)</div>
            <div style={styles.pills}>
              {TRIGGERS.map((t) => {
                const active = triggerPresetIds.includes(t.id);
                return (
                  <button
                    key={t.id}
                    onClick={() => toggleTrigger(t.id)}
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
          <button onClick={onCancel} style={styles.secondaryBtn}>
            Cancel
          </button>
          <button onClick={handleSave} style={styles.primaryBtn}>
            Save
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

const styles = {
  backdrop: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.35)",
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "center",
    padding: 12,
    zIndex: 9999,
  },
  sheet: {
    width: "100%",
    maxWidth: 520,
    overflow: "hidden",
    maxHeight: "90vh",
    display: "flex",
    flexDirection: "column",
    background: "white",
    borderRadius: 16,
    boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
  },
  header: {
    padding: 14,
    borderBottom: "1px solid #eee",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexShrink: 0,
  },
  title: { fontWeight: 700, fontSize: 16 },
  subtitle: { color: "#666", fontSize: 12, marginTop: 2 },
  closeBtn: { border: "none", background: "transparent", fontSize: 20, cursor: "pointer" },
  body: {
    padding: 14,
    flex: 1,
    minHeight: 0,
    overflow: "auto",
  },
  footer: {
    padding: 14,
    borderTop: "1px solid #eee",
    display: "flex",
    gap: 10,
    justifyContent: "flex-end",
    flexShrink: 0,
  },
  section: { marginTop: 14 },
  label: { color: "#444", fontSize: 12, marginBottom: 8 },
  value: { fontWeight: 600 },
  pills: { display: "flex", flexWrap: "wrap", gap: 8 },
  pill: {
    padding: "8px 10px",
    borderRadius: 999,
    border: "1px solid #ddd",
    background: "white",
    cursor: "pointer",
    fontSize: 13,
  },
  pillActive: {
    padding: "8px 10px",
    borderRadius: 999,
    border: "1px solid #2f7df6",
    background: "#e8f2ff",
    cursor: "pointer",
    fontSize: 13,
  },
  input: {
    width: "100%",
    padding: 10,
    borderRadius: 10,
    border: "1px solid #ddd",
  },
  primaryBtn: {
    padding: "10px 16px",
    borderRadius: 10,
    border: "none",
    background: "#2f7df6",
    color: "white",
    cursor: "pointer",
    fontWeight: 600,
  },
  secondaryBtn: {
    padding: "10px 16px",
    borderRadius: 10,
    border: "1px solid #ddd",
    background: "white",
    cursor: "pointer",
    fontWeight: 600,
  },
  error: {
    marginTop: 12,
    padding: 10,
    borderRadius: 10,
    background: "#fff3f3",
    border: "1px solid #ffd0d0",
    color: "#b00000",
    fontSize: 13,
  },
};