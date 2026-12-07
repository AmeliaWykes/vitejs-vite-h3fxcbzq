import { Icon } from "./Icon";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { IUI_MATCH, upcomingAppointments, procedureKind } from "../lib/treatmentDates";
import { useJourney } from "../lib/journey";

/**
 * A reusable "what to pack" list for clinic visits. Shared on both phones (like the partner jobs),
 * so either of you can tick things off.
 */

export const CLINIC_BAG_KEY = "ivf-clinic-bag";
const CHANGED = "ivf-clinic-bag-updated";

type Kind = "scan" | "collection" | "transfer" | "iui";
interface BagState {
  kind?: Kind;
  ticked: Record<Kind, string[]>;
  own: { id: string; text: string }[];
}

const KINDS: { id: Kind; label: string }[] = [
  { id: "scan", label: "Scans & bloods" },
  { id: "collection", label: "Egg collection" },
  { id: "transfer", label: "Transfer" },
  { id: "iui", label: "IUI" },
];

const EVERY_VISIT = [
  "Phone and charger",
  "Photo ID",
  "Bank card, for any payments or medication",
  "Appointment letter or clinic details",
  "A bottle of water and a snack",
  "Your questions for the clinic",
  "Headphones or a book for the waiting room",
];

const LISTS: Record<Kind, { you: string[]; partner: string[] }> = {
  scan: {
    you: [
      "A skirt or dress (easier for internal scans)",
      "A panty liner for afterwards",
      "A note of when you took your last injection",
      "Your medication, if you're due a dose while you're out",
    ],
    partner: ["Parking money or the parking app"],
  },
  collection: {
    you: [
      "Your RI Witness ID card (the white card from your clinic), if you've been given one",
      "Loose, comfy clothes and warm socks",
      "Dressing gown and slippers, if your clinic asks",
      "Sanitary pads (not tampons)",
      "Glasses instead of contact lenses",
      "Lip balm",
      "A light snack and drink for after the sedation",
      "Hot water bottle ready at home",
    ],
    partner: [
      "Your photo ID",
      "Sample pot and instructions, if bringing it from home",
      "Snacks and a charger for the wait",
      "Arrange transport home (you can't drive after sedation)",
    ],
  },
  transfer: {
    you: [
      "Your RI Witness ID card (the white card from your clinic)",
      "Comfy clothes and warm socks",
      "A water bottle, for a comfortably full bladder if asked",
      "Your progesterone and other medication",
      "Sanitary pads (not tampons)",
      "Music and headphones to help you relax",
    ],
    partner: ["Your photo ID", "Arrange transport, so you can head straight home to rest"],
  },
  iui: {
    you: ["Comfy clothes and warm socks", "A panty liner for afterwards", "Your medication"],
    partner: ["Your photo ID", "Sample pot and instructions, if bringing it from home", "Parking money or the parking app"],
  },
};

/** Things only the second person needs: their own ID, the sperm sample, and snacks for waiting. */
const SECOND_PERSON_ONLY = /photo ID|sample pot|for the wait/i;

const empty = (): BagState => ({ ticked: { scan: [], collection: [], transfer: [], iui: [] }, own: [] });

function readBag(): BagState {
  try {
    const v = JSON.parse(localStorage.getItem(CLINIC_BAG_KEY) || "null");
    if (!v || typeof v !== "object") return empty();
    const base = empty();
    return {
      kind: KINDS.some((k) => k.id === v.kind) ? v.kind : undefined,
      ticked: { ...base.ticked, ...(v.ticked && typeof v.ticked === "object" ? v.ticked : {}) },
      own: Array.isArray(v.own) ? v.own.filter((o: { text?: unknown }) => o && typeof o.text === "string") : [],
    };
  } catch {
    return empty();
  }
}

function writeBag(b: BagState) {
  try {
    localStorage.setItem(CLINIC_BAG_KEY, JSON.stringify(b));
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** Guess which list to show from the next appointment. */
function guessKind(): Kind {
  const next = upcomingAppointments()[0];
  if (!next) return "scan";
  if (IUI_MATCH.test(next.type)) return "iui";
  return procedureKind(next.type) ?? "scan";
}

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const S = {
  card: {
    borderRadius: 24,
    background: "#fffdf9",
    border: "1px solid rgba(125,129,93,0.16)",
    padding: 18,
    boxShadow: "0 10px 24px -22px rgba(51,41,31,0.5)",
    scrollMarginTop: 16,
  } as CSSProperties,
  chip: (on: boolean): CSSProperties => ({
    border: `1px solid ${on ? "#6c7150" : "rgba(125,129,93,0.25)"}`,
    borderRadius: 999,
    padding: "9px 14px",
    minHeight: 40,
    background: on ? "#6c7150" : "#f7f3ea",
    color: on ? "#fbf8f2" : "#4a3f33",
    font: "inherit",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
  }),
  groupTitle: { margin: "16px 0 2px", fontSize: 12, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: "#8a6a4d" } as CSSProperties,
  link: { border: "none", background: "none", padding: "8px 0", font: "inherit", fontSize: 14, fontWeight: 700, color: "#5f6447", cursor: "pointer" } as CSSProperties,
};

/** `otherName` is the other person: the partner on your phone, or you on the partner's phone. */
export default function ClinicBag({ otherName, forPartner = false, collapsible = false }: { otherName?: string; forPartner?: boolean; collapsible?: boolean }) {
  const [bag, setBag] = useState<BagState>(readBag);
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState(() => !collapsible || window.location.hash.endsWith('clinic-bag'));
  const ref = useRef<HTMLElement>(null);
  const kind: Kind = bag.kind ?? guessKind();
  const journey = useJourney();

  useEffect(() => {
    const refresh = () => setBag(readBag());
    window.addEventListener(CHANGED, refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener("ivf-sync-changed", refresh);
    if (window.location.hash.endsWith('clinic-bag')) window.setTimeout(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 200);
    return () => {
      window.removeEventListener(CHANGED, refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener("ivf-sync-changed", refresh);
    };
  }, []);

  const save = (next: BagState) => {
    setBag(next);
    writeBag(next);
  };

  const ticked = new Set(bag.ticked[kind] ?? []);
  const toggle = (key: string) => {
    const list = ticked.has(key) ? [...ticked].filter((k) => k !== key) : [...ticked, key];
    save({ ...bag, kind, ticked: { ...bag.ticked, [kind]: list } });
  };

  // The second person's list (their ID, a sperm sample) only makes sense when someone is linked.
  // On your own, the practical bits (getting home, parking) move into your list instead.
  const linked = forPartner || Boolean(otherName);
  const partnerItems = LISTS[kind].partner
    .filter((t) => !(journey.donorSperm && /sample pot/i.test(t)))
    .map((t) => ({ key: `p:${t}`, text: t }));
  const youItems = LISTS[kind].you.map((t) => ({ key: `y:${t}`, text: t }));
  const groups: { title: string; items: { key: string; text: string; ownId?: string }[] }[] = [
    { title: "Every visit", items: EVERY_VISIT.map((t) => ({ key: `e:${t}`, text: t })) },
    linked
      ? { title: forPartner ? `For ${otherName || "your supporter"}` : "For you", items: youItems }
      : { title: "For you", items: [...youItems, ...partnerItems.filter((i) => !SECOND_PERSON_ONLY.test(i.text))] },
  ];
  if (linked && partnerItems.length) groups.push({ title: forPartner ? "For you" : `For ${otherName}`, items: partnerItems });
  if (bag.own.length) groups.push({ title: "Your own", items: bag.own.map((o) => ({ key: `o:${o.id}`, text: o.text, ownId: o.id })) });

  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const done = groups.reduce((n, g) => n + g.items.filter((i) => ticked.has(i.key)).length, 0);

  const addOwn = () => {
    const text = draft.trim();
    if (!text) return;
    save({ ...bag, own: [...bag.own, { id: newId(), text }] });
    setDraft("");
  };

  const status = done === total ? "All packed" : `${done} of ${total} packed`;

  if (collapsible && !open) {
    return (
      <section ref={ref} id="clinic-bag" style={{ ...S.card, padding: 0 }} aria-labelledby="clinic-bag-title">
        <button
          type="button"
          aria-expanded={false}
          onClick={() => setOpen(true)}
          style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "14px 16px", border: "none", background: "none", font: "inherit", textAlign: "left", cursor: "pointer" }}
        >
          <span aria-hidden="true" style={{ color: "#7d815d", display: "inline-flex" }}><Icon name="bag" size={22} /></span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span id="clinic-bag-title" style={{ display: "block", fontWeight: 800, fontSize: "1rem", color: "#33291f" }}>Clinic bag</span>
            <span style={{ display: "block", fontSize: "0.85rem", color: "#71675c" }}>
              {KINDS.find((k) => k.id === kind)?.label} · {status}
            </span>
          </span>
          <span aria-hidden="true" style={{ fontWeight: 800, color: "#5f6447" }}>+</span>
        </button>
      </section>
    );
  }

  return (
    <section ref={ref} id="clinic-bag" style={S.card} aria-labelledby="clinic-bag-title">
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <h2 id="clinic-bag-title" style={{ flex: 1, margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.3rem", color: "#33291f" }}>
          Clinic bag
        </h2>
        <span style={{ fontSize: 13, fontWeight: 700, color: done === total ? "#5f6447" : "#6f6457" }}>{status}</span>
      </div>
      <p style={{ margin: "4px 0 12px", fontSize: 14, lineHeight: 1.5, color: "#6f6457" }}>What to take with you. Always follow anything your clinic tells you.</p>

      <div role="group" aria-label="Which visit are you packing for?" style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {KINDS.map((k) => (
          <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => save({ ...bag, kind: k.id })} style={S.chip(kind === k.id)}>
            {k.label}
          </button>
        ))}
      </div>

      {groups.map((g) => (
        <div key={g.title}>
          <p style={S.groupTitle}>{g.title}</p>
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {g.items.map((item) => {
              const on = ticked.has(item.key);
              return (
                <li key={item.key} style={{ display: "flex", alignItems: "flex-start", gap: 6 }}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggle(item.key)}
                    style={{ flex: 1, display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 2px", border: "none", background: "none", font: "inherit", textAlign: "left", cursor: "pointer" }}
                  >
                    <span
                      aria-hidden="true"
                      style={{ flex: "0 0 auto", width: 22, height: 22, marginTop: 1, borderRadius: 7, border: on ? "none" : "2px solid #a9b08a", background: on ? "#6c7150" : "#fffdf9", color: "#fffdf9", display: "grid", placeItems: "center", fontSize: 14, fontWeight: 800 }}
                    >
                      {on ? "✓" : ""}
                    </span>
                    <span style={{ fontSize: 15, lineHeight: 1.45, color: on ? "#776a5a" : "#33291f", textDecoration: on ? "line-through" : "none" }}>{item.text}</span>
                  </button>
                  {item.ownId && (
                    <button
                      type="button"
                      aria-label={`Remove: ${item.text}`}
                      onClick={() => save({ ...bag, own: bag.own.filter((o) => o.id !== item.ownId) })}
                      style={{ flex: "0 0 auto", border: "none", background: "none", padding: "8px 6px", color: "#776a5a", fontSize: 20, lineHeight: 1, cursor: "pointer" }}
                    >
                      ×
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      {adding && (
        <form onSubmit={(e) => { e.preventDefault(); addOwn(); }} style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="e.g. Hair bobble"
            aria-label="Add your own item"
            autoFocus
            style={{ flex: 1, minWidth: 0, padding: "11px 13px", borderRadius: 14, border: "1px solid rgba(125,129,93,0.3)", background: "#fffdf9", font: "inherit", fontSize: 16, color: "#33291f" }}
          />
          <button type="submit" disabled={!draft.trim()} style={{ minHeight: 44, padding: "0 16px", border: "none", borderRadius: 999, background: "#6c7150", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" }}>
            Add
          </button>
        </form>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0 18px", marginTop: 6 }}>
        <button type="button" style={S.link} aria-expanded={adding} onClick={() => setAdding((v) => !v)}>
          {adding ? "Close" : "+ Add your own"}
        </button>
        {done > 0 && (
          <button type="button" style={S.link} onClick={() => save({ ...bag, kind, ticked: { ...bag.ticked, [kind]: [] } })}>
            Untick all, ready for next time
          </button>
        )}
        {collapsible && (
          <button type="button" style={S.link} aria-expanded onClick={() => setOpen(false)}>
            Close the list
          </button>
        )}
      </div>
    </section>
  );
}
