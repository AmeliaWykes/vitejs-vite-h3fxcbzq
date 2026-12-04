import { useState, type CSSProperties } from "react";

/** Your GP surgery's details, shown next to the clinic contacts and on the treatment summary. */

export const GP_KEY = "ivf-gp";

export interface Gp {
  surgery: string;
  doctor: string;
  phone: string;
  address: string;
  nhsNumber: string;
}

const EMPTY: Gp = { surgery: "", doctor: "", phone: "", address: "", nhsNumber: "" };

export function readGp(): Gp {
  try {
    const v = JSON.parse(localStorage.getItem(GP_KEY) || "{}");
    if (!v || typeof v !== "object") return EMPTY;
    const out = { ...EMPTY };
    (Object.keys(EMPTY) as (keyof Gp)[]).forEach((k) => {
      if (typeof v[k] === "string") out[k] = v[k];
    });
    return out;
  } catch {
    return EMPTY;
  }
}

export const hasGp = (g: Gp) => Object.values(g).some((v) => v.trim());

const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

const S = {
  card: { borderRadius: 24, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.16)", padding: 18, boxShadow: "0 10px 24px -22px rgba(51,41,31,0.5)" } as CSSProperties,
  title: { margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.3rem", color: "#33291f" } as CSSProperties,
  sub: { margin: "4px 0 0", fontSize: 14, lineHeight: 1.5, color: "#6f6457" } as CSSProperties,
  label: { display: "grid", gap: 5, fontSize: 14, fontWeight: 700, color: "#4a3f33" } as CSSProperties,
  input: { width: "100%", boxSizing: "border-box", minHeight: 44, padding: "9px 12px", borderRadius: 12, border: "1px solid rgba(125,129,93,0.3)", background: "#fffdf9", font: "inherit", fontSize: 16, color: "#33291f" } as CSSProperties,
  btn: { minHeight: 46, padding: "0 18px", border: "none", borderRadius: 999, background: "#6c7150", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  link: { border: "none", background: "none", padding: "8px 0", font: "inherit", fontSize: 14, fontWeight: 700, color: "#5f6447", cursor: "pointer" } as CSSProperties,
  call: { display: "flex", alignItems: "center", gap: 12, padding: "11px 14px", borderRadius: 16, background: "#f3f0e4", color: "#33291f", textDecoration: "none" } as CSSProperties,
};

const FIELDS: { key: keyof Gp; label: string; placeholder: string; type?: string; multiline?: boolean }[] = [
  { key: "surgery", label: "GP surgery", placeholder: "e.g. Riverside Medical Centre" },
  { key: "doctor", label: "Your doctor (optional)", placeholder: "e.g. Dr Patel" },
  { key: "phone", label: "Phone number", placeholder: "Surgery phone number", type: "tel" },
  { key: "address", label: "Address (optional)", placeholder: "Surgery address", multiline: true },
  { key: "nhsNumber", label: "NHS number (optional)", placeholder: "e.g. 485 777 3456" },
];

export default function GpDetails({ bare = false }: { bare?: boolean }) {
  const [gp, setGp] = useState<Gp>(readGp);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Gp>(EMPTY);

  const save = () => {
    const clean = Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, v.trim()])) as unknown as Gp;
    try {
      localStorage.setItem(GP_KEY, JSON.stringify(clean));
    } catch {
      /* storage blocked */
    }
    setGp(clean);
    setEditing(false);
  };

  const filled = hasGp(gp);

  return (
    <section style={bare ? undefined : S.card} aria-labelledby="gp-title">
      {bare ? <h3 id="gp-title" style={{ margin: 0, fontSize: 12, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: "#a08a6e" }}>GP</h3> : <h2 id="gp-title" style={S.title}>My GP</h2>}

      {editing ? (
        <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
          {FIELDS.map((f) => (
            <label key={f.key} style={S.label}>
              {f.label}
              {f.multiline ? (
                <textarea value={draft[f.key]} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })} placeholder={f.placeholder} rows={2} style={{ ...S.input, resize: "vertical" }} />
              ) : (
                <input
                  value={draft[f.key]}
                  onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                  placeholder={f.placeholder}
                  type={f.type ?? "text"}
                  inputMode={f.type === "tel" ? "tel" : f.key === "nhsNumber" ? "numeric" : undefined}
                  autoComplete="off"
                  style={S.input}
                />
              )}
            </label>
          ))}
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <button type="button" style={S.btn} onClick={save}>Save GP details</button>
            <button type="button" style={S.link} onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </div>
      ) : filled ? (
        <>
          <div style={{ marginTop: 10, display: "grid", gap: 4 }}>
            {gp.surgery && <strong style={{ fontSize: 15.5, color: "#33291f" }}>{gp.surgery}</strong>}
            {gp.doctor && <span style={{ fontSize: 14, color: "#4a3f33" }}>{gp.doctor}</span>}
            {gp.address && <span style={{ fontSize: 14, color: "#6f6457", whiteSpace: "pre-wrap" }}>{gp.address}</span>}
            {gp.nhsNumber && <span style={{ fontSize: 14, color: "#6f6457" }}>NHS number: {gp.nhsNumber}</span>}
          </div>
          {gp.phone && (
            <a href={telHref(gp.phone)} style={{ ...S.call, marginTop: 12 }}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ display: "block", fontSize: 15 }}>Call the surgery</strong>
                <span style={{ display: "block", fontSize: 14, color: "#6f6457" }}>{gp.phone}</span>
              </span>
              <span style={{ fontSize: 14, fontWeight: 700, color: "#5f6447" }}>Call</span>
            </a>
          )}
          <button type="button" style={S.link} onClick={() => { setDraft(gp); setEditing(true); }}>
            Edit GP details
          </button>
        </>
      ) : (
        <>
          <p style={S.sub}>Add your GP surgery, so it's to hand and shows on your treatment summary.</p>
          <button type="button" style={{ ...S.btn, marginTop: 12, width: "100%", background: "#fffdf9", color: "#5f6447", border: "1px solid rgba(125,129,93,0.3)" }} onClick={() => { setDraft(EMPTY); setEditing(true); }}>
            Add your GP
          </button>
        </>
      )}
    </section>
  );
}
