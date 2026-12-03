import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { askConfirm, showMessage } from "./ConfirmSheet";
import { readAppointments } from "./HomeAppointmentSummary";
import { niceDate, niceTime, todayKey, upcomingAppointments } from "../lib/treatmentDates";

export const QUESTIONS_KEY = "ivf-clinic-questions";
const CHANGED = "ivf-clinic-questions-updated";

export interface ClinicQuestion {
  id: string;
  text: string;
  answer: string;
  /** Date it was asked (YYYY-MM-DD), or null while still to ask. */
  askedOn: string | null;
  /** The appointment it was asked at, if we could tell. */
  appointmentId: string | null;
  createdAt: string;
}

export function readQuestions(): ClinicQuestion[] {
  try {
    const v = JSON.parse(localStorage.getItem(QUESTIONS_KEY) || "[]");
    return Array.isArray(v) ? v.filter((q) => q && typeof q.id === "string" && typeof q.text === "string") : [];
  } catch {
    return [];
  }
}

function writeQuestions(list: ClinicQuestion[]) {
  try {
    localStorage.setItem(QUESTIONS_KEY, JSON.stringify(list));
  } catch {
    /* storage full or blocked */
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** Live list of questions, updated when any screen changes them. */
export function useQuestions(): [ClinicQuestion[], (next: ClinicQuestion[]) => void] {
  const [list, setList] = useState(readQuestions);
  useEffect(() => {
    const refresh = () => setList(readQuestions());
    window.addEventListener(CHANGED, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(CHANGED, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return [list, (next) => { setList(next); writeQuestions(next); }];
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const IDEAS = [
  "How many follicles are growing, and what size are they?",
  "When should I take my trigger injection?",
  "What should I do if I miss or mix up a dose?",
  "How many embryos would you suggest transferring?",
  "What grade is our embryo, and what does that mean?",
  "How many embryos might we be able to freeze?",
  "Should I keep taking progesterone, and until when?",
  "Is there anything I should avoid until test day?",
  "Who do I call out of hours if I'm worried?",
  "What happens next if this round doesn't work?",
];

const S = {
  card: {
    borderRadius: 24,
    background: "#fffdf9",
    border: "1px solid rgba(125,129,93,0.16)",
    padding: 18,
    boxShadow: "0 10px 24px -22px rgba(51,41,31,0.5)",
  } as CSSProperties,
  title: { margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.3rem", color: "#33291f" } as CSSProperties,
  sub: { margin: "4px 0 0", fontSize: 14, lineHeight: 1.5, color: "#6f6457" } as CSSProperties,
  input: {
    flex: 1,
    minWidth: 0,
    boxSizing: "border-box",
    padding: "12px 14px",
    borderRadius: 14,
    border: "1px solid rgba(125,129,93,0.3)",
    background: "#fffdf9",
    font: "inherit",
    fontSize: 16,
    color: "#33291f",
  } as CSSProperties,
  primary: {
    minHeight: 46,
    padding: "0 18px",
    border: "none",
    borderRadius: 999,
    background: "#6c7150",
    color: "#fbf8f2",
    font: "inherit",
    fontSize: 15,
    fontWeight: 700,
    cursor: "pointer",
  } as CSSProperties,
  link: { border: "none", background: "none", padding: "8px 0", font: "inherit", fontSize: 14, fontWeight: 700, color: "#5f6447", cursor: "pointer" } as CSSProperties,
  chip: {
    border: "1px solid rgba(125,129,93,0.25)",
    borderRadius: 14,
    padding: "9px 12px",
    background: "#f7f3ea",
    color: "#4a3f33",
    font: "inherit",
    fontSize: 14,
    lineHeight: 1.35,
    textAlign: "left",
    cursor: "pointer",
  } as CSSProperties,
};

/** "Questions for my clinic": a running list that goes with you to your next appointment. */
export default function ClinicQuestions({ readOnly = false }: { readOnly?: boolean }) {
  const [list, save] = useQuestions();
  const [draft, setDraft] = useState("");
  const [showIdeas, setShowIdeas] = useState(false);
  const [showAsked, setShowAsked] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editAnswer, setEditAnswer] = useState("");

  const today = todayKey();
  const next = useMemo(() => upcomingAppointments(today)[0] ?? null, [today, list]);
  const open = list.filter((q) => !q.askedOn);
  const asked = list.filter((q) => q.askedOn).sort((a, b) => (b.askedOn! + b.createdAt).localeCompare(a.askedOn! + a.createdAt));
  const ideas = IDEAS.filter((idea) => !list.some((q) => q.text === idea));

  const add = (text: string) => {
    const t = text.trim();
    if (!t) return;
    save([...list, { id: newId(), text: t, answer: "", askedOn: null, appointmentId: null, createdAt: new Date().toISOString() }]);
    setDraft("");
  };

  const toggleAsked = (q: ClinicQuestion) => {
    if (q.askedOn) {
      save(list.map((x) => (x.id === q.id ? { ...x, askedOn: null, appointmentId: null } : x)));
      return;
    }
    // Link it to today's appointment, if there is one.
    const at = readAppointments().find((a) => a.date === today) ?? null;
    save(list.map((x) => (x.id === q.id ? { ...x, askedOn: today, appointmentId: at?.id ?? null } : x)));
    showMessage("Ticked off. You can add the answer whenever you like.");
  };

  const startEdit = (q: ClinicQuestion) => {
    setEditing(q.id);
    setEditText(q.text);
    setEditAnswer(q.answer || "");
  };

  const saveEdit = () => {
    const t = editText.trim();
    if (!t || !editing) return;
    save(list.map((x) => (x.id === editing ? { ...x, text: t, answer: editAnswer.trim() } : x)));
    setEditing(null);
  };

  const remove = async (q: ClinicQuestion) => {
    const ok = await askConfirm({ title: "Remove this question?", body: q.text, yes: "Remove", danger: true });
    if (ok) {
      save(list.filter((x) => x.id !== q.id));
      setEditing(null);
    }
  };

  const apptName = (id: string | null) => {
    if (!id) return "";
    const a = readAppointments().find((x) => x.id === id);
    return a ? a.type : "";
  };

  const item = (q: ClinicQuestion) => {
    const isAsked = !!q.askedOn;
    if (editing === q.id) {
      return (
        <li key={q.id} style={{ borderRadius: 16, background: "#f7f3ea", padding: 12, display: "grid", gap: 10 }}>
          <label style={{ fontSize: 13, fontWeight: 700, color: "#6f6457" }}>
            Question
            <textarea value={editText} onChange={(e) => setEditText(e.target.value)} rows={2} style={{ ...S.input, display: "block", width: "100%", marginTop: 6, resize: "vertical" }} />
          </label>
          <label style={{ fontSize: 13, fontWeight: 700, color: "#6f6457" }}>
            Answer <span style={{ fontWeight: 500 }}>(add or change it any time)</span>
            <textarea
              value={editAnswer}
              onChange={(e) => setEditAnswer(e.target.value)}
              rows={3}
              placeholder="What did they say?"
              style={{ ...S.input, display: "block", width: "100%", marginTop: 6, resize: "vertical" }}
            />
          </label>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <button type="button" style={S.primary} onClick={saveEdit} disabled={!editText.trim()}>Save</button>
            <button type="button" style={S.link} onClick={() => setEditing(null)}>Cancel</button>
            <button type="button" style={{ ...S.link, marginLeft: "auto", color: "#a65d68" }} onClick={() => void remove(q)}>Remove</button>
          </div>
        </li>
      );
    }
    return (
      <li key={q.id} style={{ borderRadius: 16, background: isAsked ? "#fffdf9" : "#f7f3ea", border: isAsked ? "1px solid rgba(125,129,93,0.16)" : "1px solid transparent", padding: "10px 12px" }}>
        <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
          <button
            type="button"
            role="checkbox"
            aria-checked={isAsked}
            aria-label={`Asked: ${q.text}`}
            disabled={readOnly}
            onClick={() => toggleAsked(q)}
            style={{
              flex: "0 0 auto",
              width: 26,
              height: 26,
              marginTop: 1,
              borderRadius: 999,
              border: isAsked ? "none" : "2px solid #8f9b5d",
              background: isAsked ? "#6c7150" : "#fffdf9",
              color: "#fffdf9",
              fontSize: 14,
              fontWeight: 800,
              display: "grid",
              placeItems: "center",
              cursor: readOnly ? "default" : "pointer",
            }}
          >
            {isAsked ? "✓" : ""}
          </button>
          <div style={{ flex: 1, minWidth: 0 }}>
            {isAsked && (
              <p style={{ margin: "0 0 2px", fontSize: 12, fontWeight: 700, letterSpacing: "0.04em", color: "#6c7150" }}>
                Asked {niceDate(q.askedOn!)}{apptName(q.appointmentId) ? ` · ${apptName(q.appointmentId)}` : ""}
              </p>
            )}
            <p style={{ margin: isAsked ? 0 : "3px 0 0", fontSize: 15, lineHeight: 1.45, color: "#33291f", fontWeight: isAsked ? 600 : 400 }}>{q.text}</p>
            {q.answer && (
              <p style={{ margin: "6px 0 0", padding: "8px 10px", borderRadius: 12, background: "#eef0e3", fontSize: 14, lineHeight: 1.5, color: "#4a3f33", whiteSpace: "pre-line" }}>
                {q.answer}
              </p>
            )}
            {!readOnly && (
              <button type="button" style={{ ...S.link, padding: "6px 0 0", fontSize: 13 }} onClick={() => startEdit(q)}>
                {q.answer ? "Edit" : "Add answer"}
              </button>
            )}
          </div>
        </div>
      </li>
    );
  };

  return (
    <section style={S.card} aria-labelledby="clinic-questions-title">
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <span aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 14, background: "#eef0e3", display: "grid", placeItems: "center", flex: "0 0 auto" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6c7150" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-7l-4.5 3.5v-3.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z" />
            <path d="M10 9.4a2 2 0 1 1 2.6 1.9c-.4.2-.6.5-.6.9v.4M12 14.4v.1" />
          </svg>
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 id="clinic-questions-title" style={S.title}>Questions for my clinic</h2>
          <p style={S.sub}>
            {next
              ? <>For your next appointment: <strong style={{ color: "#4a3f33" }}>{next.type}</strong>, {niceDate(next.date)}{next.time ? ` at ${niceTime(next.time)}` : ""}</>
              : "Jot them down as they come to you, so nothing gets forgotten on the day."}
          </p>
        </div>
      </div>

      {open.length > 0 && (
        <ul style={{ listStyle: "none", margin: "16px 0 0", padding: 0, display: "grid", gap: 8 }}>
          {open.map(item)}
        </ul>
      )}

      {!readOnly && (
        <form onSubmit={(e) => { e.preventDefault(); add(draft); }} style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add a question…"
            aria-label="Add a question for your clinic"
            enterKeyHint="done"
            style={S.input}
          />
          <button type="submit" style={S.primary} disabled={!draft.trim()}>Add</button>
        </form>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0 18px", marginTop: 6 }}>
        {!readOnly && ideas.length > 0 && (
          <button type="button" style={S.link} aria-expanded={showIdeas} onClick={() => setShowIdeas((v) => !v)}>
            {showIdeas ? "Hide ideas" : "Need ideas?"}
          </button>
        )}
        {asked.length > 0 && (
          <button type="button" style={S.link} aria-expanded={showAsked} onClick={() => setShowAsked((v) => !v)}>
            {showAsked ? "Hide asked questions" : `Asked (${asked.length})`}
          </button>
        )}
      </div>

      {showIdeas && !readOnly && (
        <div style={{ display: "grid", gap: 6, marginTop: 4 }}>
          <p style={{ ...S.sub, margin: "0 0 2px", fontSize: 13 }}>Tap one to add it to your list.</p>
          {ideas.map((idea) => (
            <button key={idea} type="button" style={S.chip} onClick={() => add(idea)}>
              + {idea}
            </button>
          ))}
        </div>
      )}

      {showAsked && (
        <ul style={{ listStyle: "none", margin: "8px 0 0", padding: 0, display: "grid", gap: 8 }}>
          {asked.map(item)}
        </ul>
      )}
    </section>
  );
}
