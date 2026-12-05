import { Icon } from "./Icon";
import { useEffect, useState, type CSSProperties } from "react";
import { askConfirm, showMessage } from "./ConfirmSheet";
import { DateField } from "./Pickers";
import { niceDate, todayKey } from "../lib/treatmentDates";

/**
 * Check a home medication delivery against the prescription the day it arrives,
 * so anything missing is sorted out before it's needed. Shared with Medication.
 */

export const DELIVERY_KEY = "ivf-med-delivery";
const CHANGED = "ivf-med-delivery-updated";

interface Item {
  id: string;
  name: string;
  amount: string;
  got: boolean;
  fridge: boolean;
  expiry: string; // YYYY-MM-DD or ""
}

interface Delivery {
  arrivedOn: string;
  items: Item[];
  extras: Record<string, boolean>;
  pharmacy: string;
}

const EXTRAS = ["Sharps bin", "Needles", "Alcohol swabs", "Cotton wool or plasters", "Instructions or leaflet"];

const empty = (): Delivery => ({ arrivedOn: "", items: [], extras: {}, pharmacy: "" });

function readDelivery(): Delivery {
  try {
    const v = JSON.parse(localStorage.getItem(DELIVERY_KEY) || "null");
    return v && Array.isArray(v.items) ? { ...empty(), ...v } : empty();
  } catch {
    return empty();
  }
}

function writeDelivery(d: Delivery) {
  try {
    localStorage.setItem(DELIVERY_KEY, JSON.stringify(d));
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(CHANGED));
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** Medicines already on the Medication page, to fill the list. */
function medicinesFromTracker(): { name: string; amount: string }[] {
  try {
    const raw = JSON.parse(localStorage.getItem("ivf-medications") || "[]");
    const list = Array.isArray(raw) ? raw : raw?.medications ?? [];
    const seen = new Set<string>();
    const out: { name: string; amount: string }[] = [];
    for (const m of list) {
      const name = typeof m?.name === "string" ? m.name.trim() : "";
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      const qty = Number(m.stockQuantity);
      const unit = m.stockUnit === "Other" ? m.customStockUnit : m.stockUnit;
      out.push({ name, amount: m.stockTrackingEnabled && qty > 0 ? `${qty} ${unit || ""}`.trim() : "" });
    }
    return out;
  } catch {
    return [];
  }
}

const S = {
  card: { borderRadius: 24, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.16)", padding: 18, boxShadow: "0 10px 24px -22px rgba(51,41,31,0.5)" } as CSSProperties,
  title: { margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.25rem", color: "#33291f" } as CSSProperties,
  sub: { margin: "4px 0 0", fontSize: 14, lineHeight: 1.5, color: "#6f6457" } as CSSProperties,
  h3: { margin: "16px 0 6px", fontSize: 14, fontWeight: 800, color: "#4a3f33" } as CSSProperties,
  btn: { minHeight: 46, padding: "0 18px", border: "none", borderRadius: 999, background: "#6c7150", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  link: { border: "none", background: "none", padding: "8px 0", font: "inherit", fontSize: 14, fontWeight: 700, color: "#5f6447", cursor: "pointer" } as CSSProperties,
  input: { width: "100%", boxSizing: "border-box", minHeight: 44, padding: "9px 12px", borderRadius: 12, border: "1px solid rgba(125,129,93,0.3)", background: "#fffdf9", font: "inherit", fontSize: 16, color: "#33291f" } as CSSProperties,
  pill: (on: boolean) =>
    ({ border: `1px solid ${on ? "#4f7aa0" : "rgba(125,129,93,0.3)"}`, background: on ? "#e8f0f7" : "#fffdf9", color: on ? "#2f5677" : "#6f6457", borderRadius: 999, padding: "5px 10px", font: "inherit", fontSize: 13, fontWeight: 700, cursor: "pointer" }) as CSSProperties,
};

function Tick({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      style={{ flex: "none", width: 24, height: 24, borderRadius: 7, border: on ? "none" : "2px solid #a9b08a", background: on ? "#6c7150" : "#fffdf9", color: "#fffdf9", display: "grid", placeItems: "center", fontSize: 14, fontWeight: 800 }}
    >
      {on ? "✓" : ""}
    </span>
  );
}

export default function DeliveryChecker({ bare = false }: { bare?: boolean }) {
  const [d, setD] = useState<Delivery>(readDelivery);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [expiryFor, setExpiryFor] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => setD(readDelivery());
    window.addEventListener(CHANGED, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(CHANGED, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const [pharmacyDraft, setPharmacyDraft] = useState<string | null>(null);
  const [pharmacySaved, setPharmacySaved] = useState(false);
  const save = (next: Delivery) => {
    setD(next);
    writeDelivery(next);
  };
  const setItem = (id: string, patch: Partial<Item>) => save({ ...readDelivery(), items: readDelivery().items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });

  const start = () => {
    const meds = medicinesFromTracker();
    save({
      arrivedOn: todayKey(),
      items: meds.map((m) => ({ id: newId(), name: m.name, amount: m.amount, got: false, fridge: false, expiry: "" })),
      extras: {},
      pharmacy: "",
    });
    setOpen(true);
  };

  const add = () => {
    const name = draft.trim();
    if (!name) return;
    const cur = readDelivery();
    save({ ...cur, items: [...cur.items, { id: newId(), name, amount: "", got: false, fridge: false, expiry: "" }] });
    setDraft("");
  };

  const clearAll = async () => {
    const ok = await askConfirm({ title: "Start a new delivery check?", body: "This clears the current list.", yes: "Clear it", danger: true });
    if (ok) {
      save(empty());
      setOpen(false);
    }
  };

  const started = d.items.length > 0 || !!d.arrivedOn;
  const got = d.items.filter((i) => i.got).length;
  const missing = d.items.filter((i) => !i.got);
  const fridge = d.items.filter((i) => i.fridge);
  const today = todayKey();
  const expired = d.items.filter((i) => i.expiry && i.expiry < today);

  return (
    <section style={bare ? { padding: "14px 0" } : S.card} aria-labelledby="delivery-title">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => (started ? setOpen((v) => !v) : start())}
        className={bare ? "med-more__row" : undefined}
        style={bare ? undefined : { display: "flex", alignItems: "center", gap: 10, width: "100%", padding: 0, border: "none", background: "none", font: "inherit", textAlign: "left", cursor: "pointer" }}
      >
        {bare && <span className="med-more__icon" aria-hidden="true"><Icon name="box" size={20} /></span>}
        <span style={{ flex: 1, minWidth: 0 }} className={bare ? "med-more__text" : undefined}>
          {bare ? <strong id="delivery-title">Check your delivery</strong> : <h2 id="delivery-title" style={S.title}>Check your delivery</h2>}
          <span style={bare ? undefined : { ...S.sub, display: "block" }}>
            {!started
              ? bare ? "Tick it off when it arrives" : "When your medication arrives, tick it off against your prescription."
              : d.items.length
                ? `${got} of ${d.items.length} items ticked off${d.arrivedOn ? ` · arrived ${niceDate(d.arrivedOn)}` : ""}`
                : "Add the items from your prescription"}
          </span>
        </span>
        <span aria-hidden="true" style={{ color: "#776a5a", fontSize: 20, transform: open ? "rotate(90deg)" : "none" }}>›</span>
      </button>

      {open && (
        <div style={{ marginTop: 10 }}>
          <DateField label="Arrived on" value={d.arrivedOn} onChange={(v) => save({ ...readDelivery(), arrivedOn: v })} max={today} />

          <h3 style={S.h3}>Medicines</h3>
          {d.items.length === 0 && <p style={S.sub}>Add each item on your prescription below.</p>}
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
            {d.items.map((i) => (
              <li key={i.id} style={{ padding: "8px 10px", borderRadius: 14, background: i.got ? "#eef0e3" : "#f7f3ea" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={i.got}
                    onClick={() => setItem(i.id, { got: !i.got })}
                    style={{ flex: 1, display: "flex", alignItems: "center", gap: 10, padding: "4px 0", border: "none", background: "none", font: "inherit", textAlign: "left", cursor: "pointer" }}
                  >
                    <Tick on={i.got} />
                    <span>
                      <strong style={{ display: "block", fontSize: 15, color: "#33291f" }}>{i.name}</strong>
                      {i.amount && <span style={{ fontSize: 13, color: "#6f6457" }}>{i.amount}</span>}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${i.name}`}
                    onClick={() => save({ ...readDelivery(), items: readDelivery().items.filter((x) => x.id !== i.id) })}
                    style={{ border: "none", background: "none", color: "#776a5a", fontSize: 20, padding: "4px 6px", cursor: "pointer" }}
                  >
                    ×
                  </button>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 4, paddingLeft: 34 }}>
                  <button type="button" style={S.pill(i.fridge)} aria-pressed={i.fridge} onClick={() => setItem(i.id, { fridge: !i.fridge })}>
                    <Icon name="snow" size={14} /> Fridge
                  </button>
                  {expiryFor === i.id ? (
                    <div style={{ flex: "1 1 100%" }}>
                      <DateField label={`Use by for ${i.name}`} value={i.expiry} onChange={(v) => { setItem(i.id, { expiry: v }); setExpiryFor(null); }} quick={[]} />
                    </div>
                  ) : (
                    <button type="button" style={S.pill(false)} onClick={() => setExpiryFor(i.id)}>
                      {i.expiry ? `Use by ${niceDate(i.expiry, false)}` : "+ Use-by date"}
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <form onSubmit={(e) => { e.preventDefault(); add(); }} style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add an item…" aria-label="Add an item" style={S.input} />
            <button type="submit" style={S.btn} disabled={!draft.trim()}>Add</button>
          </form>

          <h3 style={S.h3}>Also check for</h3>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 2 }}>
            {EXTRAS.map((x) => (
              <li key={x}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={!!d.extras[x]}
                  onClick={() => save({ ...readDelivery(), extras: { ...readDelivery().extras, [x]: !readDelivery().extras[x] } })}
                  style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "7px 0", border: "none", background: "none", font: "inherit", fontSize: 15, color: "#33291f", textAlign: "left", cursor: "pointer" }}
                >
                  <Tick on={!!d.extras[x]} />
                  {x}
                </button>
              </li>
            ))}
          </ul>

          {fridge.length > 0 && (
            <div style={{ marginTop: 14, padding: "10px 12px", borderRadius: 14, background: "#e8f0f7", color: "#2f5677", fontSize: 14, lineHeight: 1.5 }}>
              <strong>Into the fridge (2–8°C):</strong> {fridge.map((i) => i.name).join(", ")}. Keep them away from the back wall and the freezer box so they can't freeze.
            </div>
          )}
          <p style={{ ...S.sub, fontSize: 13 }}>
            Not sure what needs the fridge? The box or leaflet will say "Store in a refrigerator".
          </p>

          {expired.length > 0 && (
            <p style={{ margin: "12px 0 0", fontSize: 14, fontWeight: 700, color: "#8a4a55" }}>
              Past its use-by date: {expired.map((i) => i.name).join(", ")}. Call the pharmacy for a replacement.
            </p>
          )}
          {d.items.length > 0 && missing.length > 0 && got > 0 && (
            <p style={{ margin: "12px 0 0", fontSize: 14, lineHeight: 1.5, color: "#4a3f33" }}>
              Still to find: {missing.map((i) => i.name).join(", ")}. If anything's missing or wrong, call the pharmacy today, not on the day you need it.
            </p>
          )}
          {d.items.length > 0 && missing.length === 0 && (
            <p style={{ margin: "12px 0 0", fontSize: 15, fontWeight: 700, color: "#5f6447" }}>Everything's here.</p>
          )}

          <label style={{ display: "grid", gap: 6, marginTop: 14, fontSize: 14, fontWeight: 700, color: "#4a3f33" }}>
            Pharmacy or delivery company phone (optional)
            <input
              type="tel"
              inputMode="tel"
              value={pharmacyDraft ?? d.pharmacy}
              onChange={(e) => {
                setPharmacyDraft(e.target.value);
                setPharmacySaved(false);
              }}
              placeholder="e.g. 0800 …"
              style={S.input}
            />
          </label>
          {pharmacyDraft !== null && pharmacyDraft !== d.pharmacy && (
            <button
              type="button"
              style={{ ...S.btn, marginTop: 8 }}
              onClick={() => {
                save({ ...readDelivery(), pharmacy: pharmacyDraft.trim() });
                setPharmacyDraft(null);
                setPharmacySaved(true);
              }}
            >
              Save number
            </button>
          )}
          {pharmacySaved && pharmacyDraft === null && (
            <p role="status" style={{ margin: "8px 0 0", fontSize: 14, fontWeight: 700, color: "#5f6447" }}>Saved ✓</p>
          )}
          {d.pharmacy.trim() && (
            <a href={`tel:${d.pharmacy.replace(/[^\d+]/g, "")}`} style={{ display: "inline-block", marginTop: 8, fontWeight: 700, color: "#5f6447" }}>
              Call the pharmacy
            </a>
          )}

          <div style={{ display: "flex", gap: 16, marginTop: 10 }}>
            <button type="button" style={S.link} onClick={() => { setOpen(false); showMessage("Saved"); }}>Done</button>
            <button type="button" style={{ ...S.link, color: "#a65d68" }} onClick={() => void clearAll()}>New delivery</button>
          </div>
        </div>
      )}
    </section>
  );
}
