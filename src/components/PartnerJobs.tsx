import { Icon } from "./Icon";
import { plannedAhead } from "../lib/mealPlan";
import { useEffect, useState, type CSSProperties } from "react";
import { askConfirm } from "./ConfirmSheet";

/**
 * A small shared to-do list for the supporting partner. Either of you can add jobs;
 * either can tick them off. Shared like the partner note (always visible to a linked partner).
 */

export const JOBS_KEY = "ivf-partner-jobs";
const CHANGED = "ivf-partner-jobs-updated";

interface Job {
  id: string;
  text: string;
  done: boolean;
  doneAt: string | null;
  createdAt: string;
}

const IDEAS = [
  "Collect the prescription",
  "Book time off for egg collection",
  "Book time off for transfer day",
  "Help with the evening injection",
  "Set a reminder for the trigger shot",
  "Check the sharps bin isn't full",
  "Stock up on snacks and hot water bottle",
  "Plan something nice for the two-week wait",
];

/** How many things are still to get on the recipes shopping list (read directly to keep the recipes out of this bundle). */
function shoppingLeft(): number {
  try {
    const v = JSON.parse(localStorage.getItem("ivf-shopping-list") || "[]");
    return Array.isArray(v) ? v.filter((i) => i && typeof i.text === "string" && !i.done).length : 0;
  } catch {
    return 0;
  }
}

const linkCard: CSSProperties = {
  flex: "1 1 140px",
  display: "flex",
  alignItems: "center",
  gap: 10,
  padding: "11px 12px",
  borderRadius: 16,
  background: "#f7f3ea",
  border: "1px solid rgba(125,129,93,0.18)",
  color: "#33291f",
  textDecoration: "none",
};

function readJobs(): Job[] {
  try {
    const v = JSON.parse(localStorage.getItem(JOBS_KEY) || "[]");
    return Array.isArray(v) ? v.filter((j) => j && typeof j.id === "string" && typeof j.text === "string") : [];
  } catch {
    return [];
  }
}

function writeJobs(list: Job[]) {
  try {
    localStorage.setItem(JOBS_KEY, JSON.stringify(list));
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(CHANGED));
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const S = {
  card: {
    borderRadius: 24,
    background: "#fffdf9",
    border: "1px solid rgba(125,129,93,0.16)",
    padding: 18,
    boxShadow: "0 10px 24px -22px rgba(51,41,31,0.5)",
  } as CSSProperties,
  input: {
    flex: 1,
    minWidth: 0,
    boxSizing: "border-box",
    padding: "11px 13px",
    borderRadius: 14,
    border: "1px solid rgba(125,129,93,0.3)",
    background: "#fffdf9",
    font: "inherit",
    fontSize: 16,
    color: "#33291f",
  } as CSSProperties,
  add: { minHeight: 44, padding: "0 16px", border: "none", borderRadius: 999, background: "#6c7150", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  link: { border: "none", background: "none", padding: "8px 0", font: "inherit", fontSize: 14, fontWeight: 700, color: "#5f6447", cursor: "pointer" } as CSSProperties,
  chip: {
    border: "1px solid rgba(125,129,93,0.25)",
    borderRadius: 999,
    padding: "8px 12px",
    background: "#f7f3ea",
    color: "#4a3f33",
    font: "inherit",
    fontSize: 13,
    fontWeight: 600,
    cursor: "pointer",
  } as CSSProperties,
};

/**
 * `title` e.g. "Callum's jobs" (on your phone) or "Your jobs" (on his).
 * `forPartner` tweaks the wording when it's the supporting partner looking.
 */
export default function PartnerJobs({ title, forPartner = false, linked = true }: { title: string; forPartner?: boolean; linked?: boolean }) {
  const mealsAhead = plannedAhead();
  const [jobs, setJobs] = useState<Job[]>(readJobs);
  const [draft, setDraft] = useState("");
  const [ideas, setIdeas] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [adding, setAdding] = useState(false);
  const [toBuy, setToBuy] = useState(shoppingLeft);

  useEffect(() => {
    const refresh = () => {
      setJobs(readJobs());
      setToBuy(shoppingLeft());
    };
    window.addEventListener(CHANGED, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(CHANGED, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const save = (next: Job[]) => {
    setJobs(next);
    writeJobs(next);
  };

  const add = (text: string) => {
    const t = text.trim();
    if (!t) return;
    save([...readJobs(), { id: newId(), text: t, done: false, doneAt: null, createdAt: new Date().toISOString() }]);
    setDraft("");
  };

  const toggle = (id: string) =>
    save(readJobs().map((j) => (j.id === id ? { ...j, done: !j.done, doneAt: j.done ? null : new Date().toISOString() } : j)));

  const remove = async (j: Job) => {
    const ok = await askConfirm({ title: "Remove this job?", body: j.text, yes: "Remove", danger: true });
    if (ok) save(readJobs().filter((x) => x.id !== j.id));
  };

  const todo = jobs.filter((j) => !j.done);
  const done = jobs.filter((j) => j.done).sort((a, b) => (b.doneAt || "").localeCompare(a.doneAt || ""));
  const unusedIdeas = IDEAS.filter((i) => !jobs.some((j) => j.text === i));

  const row = (j: Job) => (
    <li key={j.id} style={{ display: "flex", alignItems: "flex-start", gap: 6 }}>
      <button
        type="button"
        role="checkbox"
        aria-checked={j.done}
        onClick={() => toggle(j.id)}
        style={{ flex: 1, display: "flex", gap: 10, alignItems: "flex-start", padding: "8px 2px", border: "none", background: "none", font: "inherit", textAlign: "left", cursor: "pointer" }}
      >
        <span
          aria-hidden="true"
          style={{ flex: "0 0 auto", width: 22, height: 22, marginTop: 1, borderRadius: 7, border: j.done ? "none" : "2px solid #a9b08a", background: j.done ? "#6c7150" : "#fffdf9", color: "#fffdf9", display: "grid", placeItems: "center", fontSize: 14, fontWeight: 800 }}
        >
          {j.done ? "✓" : ""}
        </span>
        <span style={{ fontSize: 15, lineHeight: 1.45, color: j.done ? "#776a5a" : "#33291f", textDecoration: j.done ? "line-through" : "none" }}>{j.text}</span>
      </button>
      <button
        type="button"
        aria-label={`Remove: ${j.text}`}
        onClick={() => void remove(j)}
        style={{ flex: "0 0 auto", border: "none", background: "none", padding: "8px 6px", color: "#776a5a", fontSize: 20, lineHeight: 1, cursor: "pointer" }}
      >
        ×
      </button>
    </li>
  );

  return (
    <section style={S.card} aria-labelledby="partner-jobs-title">
      <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
        <h3 id="partner-jobs-title" style={{ flex: 1, margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.25rem", color: "#33291f" }}>
          {title}
        </h3>
        {jobs.length > 0 && (
          <span style={{ fontSize: 13, fontWeight: 700, color: "#6f6457" }}>
            {done.length} of {jobs.length} done
          </span>
        )}
      </div>
      {jobs.length === 0 && !adding && (
        <p style={{ margin: "4px 0 0", fontSize: 14, lineHeight: 1.5, color: "#6f6457" }}>
          {linked ? "Little jobs to share the load. Either of you can add things and tick them off." : "Little jobs to keep on top of. Add them here and tick them off as you go."}
        </p>
      )}

      {todo.length > 0 && <ul style={{ listStyle: "none", margin: "10px 0 0", padding: 0 }}>{todo.map(row)}</ul>}
      {todo.length === 0 && jobs.length > 0 && <p style={{ margin: "12px 0 0", fontSize: 15, color: "#5f6447", fontWeight: 700 }}>All done. Thank you.</p>}

      {adding && (
        <form onSubmit={(e) => { e.preventDefault(); add(draft); }} style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a job…" aria-label="Add a job" enterKeyHint="done" autoFocus style={S.input} />
          <button type="submit" style={S.add} disabled={!draft.trim()}>Add</button>
        </form>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0 18px", marginTop: 4 }}>
        <button type="button" style={S.link} aria-expanded={adding} onClick={() => { setAdding((v) => !v); if (adding) setIdeas(false); }}>
          {adding ? "Close" : "+ Add a job"}
        </button>
        {adding && unusedIdeas.length > 0 && (
          <button type="button" style={S.link} aria-expanded={ideas} onClick={() => setIdeas((v) => !v)}>
            {ideas ? "Hide ideas" : "Need ideas?"}
          </button>
        )}
        {done.length > 0 && (
          <button type="button" style={S.link} aria-expanded={showDone} onClick={() => setShowDone((v) => !v)}>
            {showDone ? "Hide done" : `Done (${done.length})`}
          </button>
        )}
      </div>

      {adding && ideas && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
          {unusedIdeas.map((i) => (
            <button key={i} type="button" style={S.chip} onClick={() => add(i)}>
              + {i}
            </button>
          ))}
        </div>
      )}

      {showDone && <ul style={{ listStyle: "none", margin: "6px 0 0", padding: 0 }}>{done.map(row)}</ul>}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
        <a href="#/recipes/shopping-list" style={linkCard}>
          <span aria-hidden="true" style={{ color: "#7d815d", display: "inline-flex" }}><Icon name="basket" size={21} /></span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 14.5, fontWeight: 700 }}>Shopping list</span>
            <span style={{ display: "block", fontSize: 12.5, color: "#6f6457" }}>{toBuy ? `${toBuy} ${toBuy === 1 ? "thing" : "things"} to get` : "Add from any recipe"}</span>
          </span>
        </a>
        <a href="#/recipes/meal-plan" style={linkCard}>
          <span aria-hidden="true" style={{ color: "#7d815d", display: "inline-flex" }}><Icon name="calendar" size={21} /></span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 14.5, fontWeight: 700 }}>Meal plan</span>
            <span style={{ display: "block", fontSize: 12.5, color: "#6f6457" }}>{mealsAhead ? `${mealsAhead} ${mealsAhead === 1 ? "meal" : "meals"} planned` : "Plan the week"}</span>
          </span>
        </a>
        <a href="#/appointments/clinic-bag" style={linkCard}>
          <span aria-hidden="true" style={{ color: "#7d815d", display: "inline-flex" }}><Icon name="bag" size={21} /></span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 14.5, fontWeight: 700 }}>Clinic bag</span>
            <span style={{ display: "block", fontSize: 12.5, color: "#6f6457" }}>What to pack</span>
          </span>
        </a>
      </div>
    </section>
  );
}
