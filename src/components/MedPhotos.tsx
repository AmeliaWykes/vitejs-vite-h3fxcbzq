import { otherPersonName } from "../lib/sync";
import { Icon } from "./Icon";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { askConfirm, showMessage } from "./ConfirmSheet";

/**
 * Photos of medication boxes, pens and labels: handy for reordering, checking a batch number,
 * or showing the clinic. Saved to your own account only (a private key), never to a partner.
 */

export const MED_PHOTOS_KEY = "ivf-med-photos";
const CHANGED = "ivf-med-photos-updated";
const MAX_PHOTOS = 20;

interface MedPhoto {
  id: string;
  src: string; // small JPEG data URL
  medicine: string;
  note: string;
  takenOn: string; // YYYY-MM-DD
}

function readPhotos(): MedPhoto[] {
  try {
    const v = JSON.parse(localStorage.getItem(MED_PHOTOS_KEY) || "[]");
    return Array.isArray(v) ? v.filter((p) => p && typeof p.src === "string" && typeof p.id === "string") : [];
  } catch {
    return [];
  }
}

function writePhotos(list: MedPhoto[]): boolean {
  try {
    localStorage.setItem(MED_PHOTOS_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(CHANGED));
    return true;
  } catch {
    return false;
  }
}

function medicineNames(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem("ivf-medications") || "[]");
    if (!Array.isArray(v)) return [];
    return [...new Set(v.map((m) => (m && typeof m.name === "string" ? m.name.trim() : "")).filter(Boolean))] as string[];
  } catch {
    return [];
  }
}

/** Shrinks a photo so it's small enough to keep lots of them. */
function shrink(file: File, maxSide = 800, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("no canvas"));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("couldn't read photo"));
    };
    img.src = url;
  });
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const nice = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const S = {
  card: { borderRadius: 24, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.16)", padding: 18, boxShadow: "0 10px 24px -22px rgba(51,41,31,0.5)", margin: "24px 0 0" } as CSSProperties,
  primary: { minHeight: 46, padding: "0 18px", border: "none", borderRadius: 999, background: "#6c7150", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  ghost: { minHeight: 44, padding: "0 16px", border: "1px solid rgba(125,129,93,0.3)", borderRadius: 999, background: "#fffdf9", color: "#33291f", font: "inherit", fontSize: 14, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  input: { width: "100%", boxSizing: "border-box", minHeight: 44, padding: "10px 13px", borderRadius: 14, border: "1px solid rgba(125,129,93,0.3)", background: "#fffdf9", font: "inherit", fontSize: 16, color: "#33291f" } as CSSProperties,
  label: { display: "block", margin: "12px 0 6px", fontSize: 14, fontWeight: 700, color: "#33291f" } as CSSProperties,
};

export default function MedPhotos({ bare = false }: { bare?: boolean }) {
  const [open, setOpen] = useState(!bare);
  const [photos, setPhotos] = useState<MedPhoto[]>(readPhotos);
  const [pending, setPending] = useState<string | null>(null);
  const [medicine, setMedicine] = useState("");
  const [note, setNote] = useState("");
  const [viewing, setViewing] = useState<MedPhoto | null>(null);
  const [filter, setFilter] = useState("All");
  const fileRef = useRef<HTMLInputElement>(null);
  const names = medicineNames();

  useEffect(() => {
    const refresh = () => setPhotos(readPhotos());
    window.addEventListener(CHANGED, refresh);
    window.addEventListener("ivf-sync-changed", refresh);
    return () => {
      window.removeEventListener(CHANGED, refresh);
      window.removeEventListener("ivf-sync-changed", refresh);
    };
  }, []);

  const pick = async (file?: File) => {
    if (!file) return;
    try {
      setPending(await shrink(file));
      setMedicine(names.length === 1 ? names[0] : "");
      setNote("");
    } catch {
      showMessage("Sorry, that photo couldn't be opened. Try another one.");
    }
  };

  const save = () => {
    if (!pending) return;
    const next = [{ id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, src: pending, medicine: medicine.trim(), note: note.trim(), takenOn: today() }, ...photos];
    if (!writePhotos(next)) {
      showMessage("Your phone is out of space for photos in the app. Remove a few older ones and try again.");
      return;
    }
    setPhotos(next);
    setPending(null);
  };

  const remove = async (p: MedPhoto) => {
    const ok = await askConfirm({ title: "Delete this photo?", body: p.medicine || "This photo will be removed.", yes: "Delete", danger: true });
    if (!ok) return;
    const next = photos.filter((x) => x.id !== p.id);
    writePhotos(next);
    setPhotos(next);
    setViewing(null);
  };

  const medsWithPhotos = [...new Set(photos.map((p) => p.medicine).filter(Boolean))];
  const shown = filter === "All" ? photos : photos.filter((p) => p.medicine === filter);
  const full = photos.length >= MAX_PHOTOS;

  return (
    <section style={bare ? { padding: "14px 0" } : S.card} aria-labelledby="med-photos-title">
      {bare ? (
        <h2 id="med-photos-title" style={{ margin: 0, fontSize: "inherit", fontWeight: "inherit" }}>
          <button type="button" className="med-more__row" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span className="med-more__icon" aria-hidden="true"><Icon name="camera" size={20} /></span>
            <span className="med-more__text">
              <strong>Photos of my medication</strong>
              <span>{photos.length ? `${photos.length} photo${photos.length === 1 ? "" : "s"}` : "Boxes, pens and labels"}</span>
            </span>
            <span className="med-more__go" aria-hidden="true" style={{ transform: open ? "rotate(90deg)" : "none" }}>›</span>
          </button>
        </h2>
      ) : (
      <h2 id="med-photos-title" style={{ margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.35rem", color: "#33291f" }}>
        Photos of my medication
      </h2>
      )}
      {open && <>
      <p style={{ margin: bare ? "12px 0 14px" : "4px 0 14px", fontSize: 14, lineHeight: 1.5, color: "#6f6457" }}>
        Snap the box, pen or label. Handy for reordering, checking a batch number or expiry date, or showing your clinic.
      </p>

      <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />

      {pending ? (
        <div style={{ padding: 14, borderRadius: 18, background: "#f7f3ea" }}>
          <img src={pending} alt="The photo you just took" style={{ display: "block", width: "100%", maxHeight: 260, objectFit: "contain", borderRadius: 12, background: "#fff" }} />
          <label style={S.label} htmlFor="med-photo-medicine">Which medicine is it?</label>
          {names.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
              {names.map((n) => (
                <button key={n} type="button" aria-pressed={medicine === n} onClick={() => setMedicine(n)}
                  style={{ ...S.ghost, minHeight: 38, padding: "0 12px", fontSize: 13.5, background: medicine === n ? "#6c7150" : "#fffdf9", color: medicine === n ? "#fbf8f2" : "#33291f" }}>
                  {n}
                </button>
              ))}
            </div>
          )}
          <input id="med-photo-medicine" value={medicine} onChange={(e) => setMedicine(e.target.value)} placeholder="e.g. Gonal-f pen" style={S.input} />
          <label style={S.label} htmlFor="med-photo-note">Note (optional)</label>
          <input id="med-photo-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Batch 12345, use by March" style={S.input} />
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <button type="button" style={S.primary} onClick={save}>Save photo</button>
            <button type="button" style={S.ghost} onClick={() => setPending(null)}>Cancel</button>
          </div>
        </div>
      ) : (
        <button type="button" style={{ ...S.primary, opacity: full ? 0.5 : 1 }} disabled={full} onClick={() => fileRef.current?.click()}>
          <Icon name="camera" size={18} color="inherit" /> Add a photo
        </button>
      )}
      {full && !pending && <p style={{ margin: "8px 0 0", fontSize: 13, color: "#6f6457" }}>You've reached {MAX_PHOTOS} photos. Delete an old one to add another.</p>}

      {medsWithPhotos.length > 1 && (
        <div role="group" aria-label="Show photos for" style={{ display: "flex", gap: 6, overflowX: "auto", margin: "16px 0 0", paddingBottom: 2 }}>
          {["All", ...medsWithPhotos].map((m) => (
            <button key={m} type="button" aria-pressed={filter === m} onClick={() => setFilter(m)}
              style={{ ...S.ghost, flex: "0 0 auto", minHeight: 36, padding: "0 12px", fontSize: 13, background: filter === m ? "#6c7150" : "#fffdf9", color: filter === m ? "#fbf8f2" : "#33291f" }}>
              {m}
            </button>
          ))}
        </div>
      )}

      {shown.length > 0 && (
        <ul style={{ listStyle: "none", padding: 0, margin: "14px 0 0", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))", gap: 10 }}>
          {shown.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => setViewing(p)} aria-label={`Open photo: ${p.medicine || "medication"}, ${nice(p.takenOn)}`}
                style={{ display: "block", width: "100%", padding: 0, border: "none", background: "none", textAlign: "left", cursor: "pointer", font: "inherit" }}>
                <img src={p.src} alt="" style={{ display: "block", width: "100%", aspectRatio: "1", objectFit: "cover", borderRadius: 14, border: "1px solid rgba(125,129,93,0.18)" }} />
                <span style={{ display: "block", marginTop: 4, fontSize: 12.5, fontWeight: 700, color: "#33291f", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.medicine || "Medication"}</span>
                <span style={{ display: "block", fontSize: 11.5, color: "#6f6457" }}>{nice(p.takenOn)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p style={{ margin: "12px 0 0", fontSize: 12.5, color: "#6f6457" }}><Icon name="lock" size={14} /> Only you can see these. They aren't shared with {otherPersonName() || "anyone you link with"}.</p>
      </>}

      {viewing && (
        <div role="dialog" aria-modal="true" aria-label={viewing.medicine || "Medication photo"} onClick={() => setViewing(null)}
          style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(30,24,18,0.85)", display: "flex", flexDirection: "column", justifyContent: "center", padding: 16 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560, width: "100%", margin: "0 auto", background: "#fffdf9", borderRadius: 22, padding: 14 }}>
            <img src={viewing.src} alt={viewing.medicine || "Medication"} style={{ display: "block", width: "100%", maxHeight: "60vh", objectFit: "contain", borderRadius: 14, background: "#f7f3ea" }} />
            <p style={{ margin: "10px 2px 0", fontWeight: 700, color: "#33291f" }}>{viewing.medicine || "Medication"}</p>
            <p style={{ margin: "2px 2px 0", fontSize: 13.5, color: "#6f6457" }}>{nice(viewing.takenOn)}{viewing.note ? ` · ${viewing.note}` : ""}</p>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button type="button" style={S.primary} onClick={() => setViewing(null)} autoFocus>Close</button>
              <button type="button" style={{ ...S.ghost, color: "#9a3f4f" }} onClick={() => void remove(viewing)}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
