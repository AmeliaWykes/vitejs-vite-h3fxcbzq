import { otherPersonName } from "../lib/sync";
import { Icon } from "./Icon";
import { useState, type CSSProperties } from "react";
import { askConfirm } from "./ConfirmSheet";
import { CollapsibleCard } from "./CollapsibleCard";

/**
 * Other medical issues (conditions, operations, allergies), listed on the Health tab
 * and shown on the treatment summary.
 */

export const MEDICAL_KEY = "ivf-medical-history";

const KINDS = [
  { id: "condition", label: "Condition", icon: "🩺" },
  { id: "operation", label: "Operation", icon: "🏥" },
  { id: "allergy", label: "Allergy", icon: "⚠️" },
  { id: "other", label: "Other", icon: "📝" },
] as const;
type KindId = (typeof KINDS)[number]["id"];

export interface MedicalItem {
  id: string;
  kind: KindId;
  name: string;
  when?: string;
  notes?: string;
  past?: boolean;
}

function readLegacy(): string {
  try {
    const p = JSON.parse(localStorage.getItem("ivf-profile") || "{}");
    return typeof p.healthConditions === "string" ? p.healthConditions.trim() : "";
  } catch {
    return "";
  }
}

/** The saved list. Before anything is saved here, falls back to the old free-text box from About me. */
export function readMedical(): MedicalItem[] {
  try {
    const raw = localStorage.getItem(MEDICAL_KEY);
    if (raw === null) {
      const legacy = readLegacy();
      return legacy ? [{ id: "legacy", kind: "condition", name: legacy }] : [];
    }
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x) => x && typeof x.name === "string" && x.name.trim()) : [];
  } catch {
    return [];
  }
}

export const kindLabel = (k: string) => KINDS.find((x) => x.id === k)?.label ?? "Other";

/** One line for the summary, e.g. "Asthma (since 2010, inhaler as needed)". */
export function describeMedical(m: MedicalItem): string {
  const extra = [m.when, m.past ? "no longer an issue" : "", m.notes].filter(Boolean).join(", ");
  return `${m.name}${extra ? ` (${extra})` : ""}`;
}

const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

const S = {
  card: { padding: 18, borderRadius: 24, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.16)", boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)" } as CSSProperties,
  h2: { margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.3rem", color: "#33291f" } as CSSProperties,
  small: { margin: "8px 0 0", fontSize: 13, lineHeight: 1.5, color: "#6f6457" } as CSSProperties,
  label: { display: "grid", gap: 6, fontSize: 14, fontWeight: 700, color: "#4a3f33" } as CSSProperties,
  input: { width: "100%", boxSizing: "border-box", minHeight: 46, padding: "10px 12px", borderRadius: 14, border: "1px solid #d8cebf", background: "#fffdf9", font: "inherit", fontSize: 16, color: "#33291f" } as CSSProperties,
  save: { minHeight: 46, padding: "0 22px", border: "none", borderRadius: 999, background: "#33291f", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  ghost: { minHeight: 46, padding: "0 18px", border: "1px solid rgba(125,129,93,0.3)", borderRadius: 999, background: "#fffdf9", color: "#5f6544", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  link: { border: "none", background: "none", padding: "6px 0", font: "inherit", fontSize: 14, fontWeight: 700, color: "#6c7150", cursor: "pointer" } as CSSProperties,
  chip: { minHeight: 40, padding: "0 14px", borderRadius: 999, border: "1px solid rgba(125,129,93,0.3)", background: "#fffdf9", font: "inherit", fontSize: 14, fontWeight: 700, color: "#4a3f33", cursor: "pointer" } as CSSProperties,
};

export default function MedicalHistory() {
  const [items, setItems] = useState<MedicalItem[]>(readMedical);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kind, setKind] = useState<KindId>("condition");
  const [name, setName] = useState("");
  const [when, setWhen] = useState("");
  const [notes, setNotes] = useState("");
  const [past, setPast] = useState(false);

  const save = (list: MedicalItem[]) => {
    setItems(list);
    try {
      localStorage.setItem(MEDICAL_KEY, JSON.stringify(list));
    } catch {
      /* storage blocked */
    }
  };
  const start = (m?: MedicalItem) => {
    setEditingId(m?.id ?? null);
    setKind(m?.kind ?? "condition");
    setName(m?.name ?? "");
    setWhen(m?.when ?? "");
    setNotes(m?.notes ?? "");
    setPast(Boolean(m?.past));
    setOpen(true);
  };
  const submit = () => {
    if (!name.trim()) return;
    const entry: MedicalItem = {
      id: editingId && editingId !== "legacy" ? editingId : newId(),
      kind,
      name: name.trim(),
      ...(when.trim() ? { when: when.trim() } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
      ...(past ? { past: true } : {}),
    };
    save(editingId ? items.map((x) => (x.id === editingId ? entry : x)) : [...items, entry]);
    setOpen(false);
  };
  const remove = async (m: MedicalItem) => {
    const ok = await askConfirm({ title: `Remove ${m.name}?`, body: "It will be taken off your health list and treatment summary.", yes: "Remove", danger: true });
    if (ok) save(items.filter((x) => x.id !== m.id));
  };

  const groups = KINDS.map((k) => ({ ...k, list: items.filter((m) => m.kind === k.id) })).filter((g) => g.list.length);

  return (
    <CollapsibleCard
      id="medical-title"
      title="Other medical issues"
      icon="🩺"
      storageKey="ui-health-medical-open"
      defaultOpen
      summary={items.length ? items.map((m) => m.name).slice(0, 3).join(", ") + (items.length > 3 ? ` and ${items.length - 3} more` : "") : "None added"}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
        <p style={S.small}>Conditions, operations and allergies a doctor should know about. These show on your treatment summary.</p>
        {!open && items.length > 0 && (
          <button type="button" style={{ ...S.link, whiteSpace: "nowrap", marginTop: 2 }} onClick={() => start()}>
            + Add
          </button>
        )}
      </div>

      {open && (
        <div style={{ display: "grid", gap: 12, marginTop: 14 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }} role="group" aria-label="Type">
            {KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                aria-pressed={kind === k.id}
                onClick={() => setKind(k.id)}
                style={{ ...S.chip, ...(kind === k.id ? { background: "#33291f", color: "#fbf8f2", borderColor: "#33291f" } : {}) }}
              >
                <Icon name={k.icon} size={16} style={{ marginRight: 5 }} color={kind === k.id ? "inherit" : undefined} />
                {k.label}
              </button>
            ))}
          </div>
          <label style={S.label}>
            {kind === "allergy" ? "Allergic to" : kind === "operation" ? "Operation" : "What is it?"}
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={kind === "allergy" ? "e.g. Penicillin" : kind === "operation" ? "e.g. Appendix removed" : "e.g. Underactive thyroid"}
              style={S.input}
            />
          </label>
          <label style={S.label}>
            {kind === "allergy" ? "What happens (optional)" : "When (optional)"}
            <input value={when} onChange={(e) => setWhen(e.target.value)} placeholder={kind === "allergy" ? "e.g. Rash" : "e.g. Since 2019"} style={S.input} />
          </label>
          <label style={S.label}>
            Notes or treatment (optional)
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Levothyroxine 50mcg daily" style={S.input} />
          </label>
          {kind !== "allergy" && (
            <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 15, color: "#33291f" }}>
              <input type="checkbox" checked={past} onChange={(e) => setPast(e.target.checked)} style={{ width: 20, height: 20 }} />
              This is in the past, not an issue now
            </label>
          )}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" style={{ ...S.save, opacity: name.trim() ? 1 : 0.5 }} disabled={!name.trim()} onClick={submit}>
              {editingId ? "Save changes" : "Save"}
            </button>
            <button type="button" style={S.ghost} onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {!open &&
        groups.map((g) => (
          <div key={g.id} style={{ marginTop: 14 }}>
            <p style={{ margin: 0, fontSize: 12, fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "#7d815d" }}>
              {g.label === "Allergy" ? "Allergies" : `${g.label}s`}
            </p>
            <ul style={{ listStyle: "none", margin: "4px 0 0", padding: 0 }}>
              {g.list.map((m, i) => (
                <li key={m.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderTop: i ? "1px solid rgba(125,129,93,0.14)" : "none" }}>
                  <span aria-hidden="true" style={{ color: "#7d815d", display: "inline-flex" }}><Icon name={g.icon} size={19} /></span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ display: "block", fontSize: 15, color: m.past ? "#776a5a" : "#33291f", whiteSpace: "pre-wrap" }}>{m.name}</strong>
                    {(m.when || m.notes || m.past) && (
                      <span style={{ display: "block", fontSize: 13.5, color: "#6f6457" }}>
                        {[m.when, m.notes, m.past ? "In the past" : ""].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </span>
                  <button type="button" style={S.link} onClick={() => start(m)}>
                    Edit
                  </button>
                  <button type="button" style={{ ...S.link, color: "#9a4a55" }} onClick={() => void remove(m)} aria-label={`Remove ${m.name}`}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}

      {!open && !items.length && (
        <button type="button" style={{ ...S.ghost, marginTop: 12, width: "100%" }} onClick={() => start()}>
          Add a medical issue
        </button>
      )}

      <p style={S.small}>Only you can see these. They aren't shared with {otherPersonName() || "anyone you link with"}.</p>
    </CollapsibleCard>
  );
}
