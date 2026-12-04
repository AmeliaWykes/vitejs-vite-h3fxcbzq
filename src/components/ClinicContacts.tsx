import { useEffect, useState, type CSSProperties } from "react";
import { askConfirm } from "./ConfirmSheet";

/**
 * Clinic phone numbers, one tap away. Shared with a linked partner (like the partner note),
 * so either of you can call if something isn't right.
 */

export const CONTACTS_KEY = "ivf-clinic-contacts";
const CHANGED = "ivf-clinic-contacts-updated";

interface Contact {
  id: string;
  label: string;
  phone: string;
}

const SUGGESTED = ["Clinic (daytime)", "Out of hours / emergency", "Nurse line", "Embryology lab", "Pharmacy"];

export function readContacts(): Contact[] {
  try {
    const v = JSON.parse(localStorage.getItem(CONTACTS_KEY) || "[]");
    return Array.isArray(v) ? v.filter((c) => c && typeof c.id === "string" && typeof c.phone === "string") : [];
  } catch {
    return [];
  }
}

function writeContacts(list: Contact[]) {
  try {
    localStorage.setItem(CONTACTS_KEY, JSON.stringify(list));
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(CHANGED));
}

export function useContacts() {
  const [list, setList] = useState<Contact[]>(readContacts);
  useEffect(() => {
    const refresh = () => setList(readContacts());
    window.addEventListener(CHANGED, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(CHANGED, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return list;
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

const S = {
  card: { borderRadius: 24, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.16)", padding: 18, boxShadow: "0 10px 24px -22px rgba(51,41,31,0.5)" } as CSSProperties,
  title: { margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.3rem", color: "#33291f" } as CSSProperties,
  sub: { margin: "4px 0 0", fontSize: 14, lineHeight: 1.5, color: "#6f6457" } as CSSProperties,
  call: { display: "flex", alignItems: "center", gap: 12, padding: "11px 14px", borderRadius: 16, background: "#f3f0e4", color: "#33291f", textDecoration: "none" } as CSSProperties,
  btn: { minHeight: 46, padding: "0 18px", border: "none", borderRadius: 999, background: "#6c7150", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  link: { border: "none", background: "none", padding: "8px 0", font: "inherit", fontSize: 14, fontWeight: 700, color: "#5f6447", cursor: "pointer" } as CSSProperties,
  input: { width: "100%", boxSizing: "border-box", minHeight: 44, padding: "9px 12px", borderRadius: 12, border: "1px solid rgba(125,129,93,0.3)", background: "#fffdf9", font: "inherit", fontSize: 16, color: "#33291f" } as CSSProperties,
  chip: { border: "1px solid rgba(125,129,93,0.3)", background: "#fffdf9", borderRadius: 999, padding: "6px 12px", font: "inherit", fontSize: 13, fontWeight: 700, color: "#5f6447", cursor: "pointer" } as CSSProperties,
};

function PhoneIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
    </svg>
  );
}

/** Home screen card. `compact` shows just the call buttons (used inside other cards). */
export default function ClinicContacts({ compact = false, bare = false }: { compact?: boolean; bare?: boolean }) {
  const contacts = useContacts();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Contact[]>([]);

  const startEdit = () => {
    const list = readContacts();
    setDraft(list.length ? list : [{ id: newId(), label: SUGGESTED[0], phone: "" }, { id: newId(), label: SUGGESTED[1], phone: "" }]);
    setEditing(true);
  };

  const save = () => {
    writeContacts(draft.map((c) => ({ ...c, label: c.label.trim() || "Clinic", phone: c.phone.trim() })).filter((c) => c.phone));
    setEditing(false);
  };

  const cancel = async () => {
    const changed = JSON.stringify(draft) !== JSON.stringify(readContacts());
    if (changed && draft.some((c) => c.phone.trim())) {
      const ok = await askConfirm({ title: "Leave without saving?", body: "Your changes to the numbers won't be kept.", yes: "Leave", no: "Keep editing" });
      if (!ok) return;
    }
    setEditing(false);
  };

  const set = (id: string, field: "label" | "phone", value: string) => setDraft((d) => d.map((c) => (c.id === id ? { ...c, [field]: value } : c)));
  const unused = SUGGESTED.filter((s) => !draft.some((c) => c.label === s));

  const calls = (
    <ul style={{ listStyle: "none", margin: compact ? 0 : bare ? "8px 0 0" : "12px 0 0", padding: 0, display: "grid", gap: 8 }}>
      {contacts.map((c) => (
        <li key={c.id}>
          <a href={telHref(c.phone)} style={S.call}>
            <span style={{ display: "grid", placeItems: "center", width: 38, height: 38, borderRadius: 999, background: "#6c7150", color: "#fbf8f2", flex: "none" }}>
              <PhoneIcon />
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ display: "block", fontSize: 15 }}>{c.label}</strong>
              <span style={{ display: "block", fontSize: 14, color: "#6f6457" }}>{c.phone}</span>
            </span>
            <span style={{ fontSize: 14, fontWeight: 700, color: "#5f6447" }}>Call</span>
          </a>
        </li>
      ))}
    </ul>
  );

  if (compact) return contacts.length ? calls : null;

  return (
    <section style={bare ? undefined : S.card} aria-labelledby="clinic-contacts-title">
      {bare ? <h3 id="clinic-contacts-title" style={{ margin: 0, fontSize: 12, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: "#a08a6e" }}>Clinic</h3> : <h2 id="clinic-contacts-title" style={S.title}>Clinic contacts</h2>}

      {editing ? (
        <div style={{ marginTop: 10, display: "grid", gap: 14 }}>
          {draft.map((c, i) => (
            <div key={c.id} style={{ display: "grid", gap: 6, padding: 12, borderRadius: 16, background: "#f7f3ea" }}>
              <input aria-label={`Name for number ${i + 1}`} value={c.label} onChange={(e) => set(c.id, "label", e.target.value)} placeholder="e.g. Nurse line" style={{ ...S.input, fontWeight: 700 }} />
              <input aria-label={`Phone number for ${c.label || `number ${i + 1}`}`} type="tel" inputMode="tel" autoComplete="off" value={c.phone} onChange={(e) => set(c.id, "phone", e.target.value)} placeholder="Phone number" style={S.input} />
              <button type="button" style={{ ...S.link, justifySelf: "start", padding: "2px 0", color: "#a65d68" }} onClick={() => setDraft((d) => d.filter((x) => x.id !== c.id))}>
                Remove
              </button>
            </div>
          ))}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {unused.map((s) => (
              <button key={s} type="button" style={S.chip} onClick={() => setDraft((d) => [...d, { id: newId(), label: s, phone: "" }])}>
                + {s}
              </button>
            ))}
            <button type="button" style={S.chip} onClick={() => setDraft((d) => [...d, { id: newId(), label: "", phone: "" }])}>
              + Something else
            </button>
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <button type="button" style={S.btn} onClick={save}>Save numbers</button>
            <button type="button" style={S.link} onClick={() => void cancel()}>Cancel</button>
          </div>
        </div>
      ) : (
        <>
          {contacts.length ? (
            calls
          ) : (
            <p style={S.sub}>Save your clinic's numbers here, especially the out-of-hours one, so you're never hunting for it when you need it.</p>
          )}
          <p style={{ ...S.sub, marginTop: 10, fontSize: 13 }}>
            If you can't reach your clinic, call NHS 111. In an emergency, call 999.
          </p>
          <button type="button" style={contacts.length ? S.link : { ...S.btn, marginTop: 12, width: "100%" }} onClick={startEdit}>
            {contacts.length ? "Edit numbers" : "Add your clinic's numbers"}
          </button>
        </>
      )}
    </section>
  );
}
