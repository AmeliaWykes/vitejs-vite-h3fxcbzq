import { useEffect, useState, type CSSProperties } from "react";
import { askConfirm, showMessage } from "./ConfirmSheet";
import { todayKey, upcomingAppointments } from "../lib/treatmentDates";

/**
 * Questions for the clinic, kept under each appointment.
 * Before the appointment you tick the ones you want to ask (or add your own);
 * on the day and afterwards you open it again and add the answers.
 */

export const QUESTIONS_KEY = "ivf-clinic-questions";
const CHANGED = "ivf-clinic-questions-updated";

export interface ClinicQuestion {
  id: string;
  text: string;
  answer: string;
  /** Older versions only: when it was ticked off as asked. */
  askedOn: string | null;
  /** The appointment it's for. null = not linked yet (treated as the next appointment). */
  appointmentId: string | null;
  createdAt: string;
  /** True for questions picked from the suggestions. */
  suggested?: boolean;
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

/** Questions belonging to an appointment. Unlinked ones go with the next upcoming appointment. */
export function questionsFor(list: ClinicQuestion[], appointmentId: string, nextId: string | null) {
  return list.filter((q) => q.appointmentId === appointmentId || (!q.appointmentId && appointmentId === nextId));
}

/** How many questions are waiting for the next appointment (for the home screen). */
export function countForNextAppointment(list: ClinicQuestion[]): number {
  const next = upcomingAppointments(todayKey())[0];
  return next ? questionsFor(list, next.id, next.id).length : 0;
}

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const ALWAYS = ["What happens next, and when?", "Who do I call out of hours if I'm worried?"];

/** Suggested questions for each kind of appointment. */
export function suggestionsFor(type: string): string[] {
  const t = type.toLowerCase();
  let list: string[];
  if (/consult/.test(t)) {
    list = [
      "What do you think is making it hard for us to conceive?",
      "Which treatment plan do you recommend, and why?",
      "What are our chances with this plan?",
      "What will it cost overall, and what's included?",
      "Are there any tests we should have first?",
      "Is there anything we should change: diet, supplements, alcohol, exercise?",
    ];
  } else if (/egg collection|oocyte|retrieval/.test(t)) {
    list = [
      "How many eggs were collected, and how many were mature?",
      "When will we hear how many have fertilised?",
      "Will you use IVF or ICSI?",
      "What pain relief can I take afterwards?",
      "When do I start progesterone, and how?",
      "What signs of OHSS should I look out for?",
    ];
  } else if (/transfer|\bfet\b/.test(t)) {
    list = [
      "What grade is our embryo, and what does that mean?",
      "How many embryos are you transferring?",
      "Can we have a photo of our embryo?",
      "How many embryos will we have left frozen?",
      "Which medication do I keep taking, and until when?",
      "When is my test day?",
      "Is there anything I should avoid until test day?",
    ];
  } else if (/hcg|pregnancy test|beta/.test(t)) {
    list = [
      "What does my hCG level mean?",
      "When is my next blood test or scan?",
      "Should I keep taking all my medication?",
      "What should I do if I have bleeding or pain?",
    ];
  } else if (/scan|ultrasound|sonogram/.test(t)) {
    list = [
      "How many follicles are growing, and what size are they?",
      "How thick is my lining, and is that on track?",
      "Do any of my doses need changing?",
      "When is my next scan?",
      "When do you think egg collection or transfer might be?",
    ];
  } else if (/blood|screening|labs/.test(t)) {
    list = [
      "What is this test checking for?",
      "When and how will I get the results?",
      "Could the results change my treatment plan?",
    ];
  } else if (/follow/.test(t)) {
    list = [
      "What do you think happened this cycle?",
      "Would you change anything next time?",
      "How long should we wait before trying again?",
      "What are our options from here?",
    ];
  } else if (/semen|sperm|ssr/.test(t)) {
    list = [
      "What do the results show?",
      "Is there anything that could improve them?",
      "Will this change how our eggs are fertilised (IVF or ICSI)?",
    ];
  } else {
    list = ["Do I need to change any of my medication?", "When is my next appointment?"];
  }
  return [...list, ...ALWAYS];
}

const S = {
  toggle: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    width: "100%",
    boxSizing: "border-box",
    minHeight: 48,
    marginTop: 12,
    padding: "10px 14px",
    border: "1px solid rgba(125,129,93,0.2)",
    borderRadius: 16,
    background: "#f7f3ea",
    color: "#33291f",
    font: "inherit",
    fontSize: 15,
    fontWeight: 700,
    textAlign: "left",
    cursor: "pointer",
  } as CSSProperties,
  count: {
    minWidth: 24,
    padding: "2px 8px",
    borderRadius: 999,
    background: "#eef0e3",
    color: "#5f6447",
    fontSize: 13,
    fontWeight: 800,
    textAlign: "center",
  } as CSSProperties,
  panel: { marginTop: 8, padding: 14, borderRadius: 18, background: "#fbf8f2", border: "1px solid rgba(125,129,93,0.16)" } as CSSProperties,
  hint: { margin: "0 0 10px", fontSize: 14, lineHeight: 1.5, color: "#6f6457" } as CSSProperties,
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
  add: {
    minHeight: 44,
    padding: "0 16px",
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
  row: { display: "flex", gap: 10, alignItems: "flex-start", width: "100%", padding: "8px 2px", border: "none", background: "none", font: "inherit", textAlign: "left", cursor: "pointer" } as CSSProperties,
};

function Tick({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      style={{
        flex: "0 0 auto",
        width: 22,
        height: 22,
        marginTop: 1,
        borderRadius: 7,
        border: on ? "none" : "2px solid #a9b08a",
        background: on ? "#6c7150" : "#fffdf9",
        color: "#fffdf9",
        display: "grid",
        placeItems: "center",
        fontSize: 14,
        fontWeight: 800,
      }}
    >
      {on ? "✓" : ""}
    </span>
  );
}

/** The questions section inside one appointment card. */
export function AppointmentQuestions({ appointmentId, type, date }: { appointmentId: string; type: string; date: string }) {
  const [list, save] = useQuestions();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [choosing, setChoosing] = useState(false);
  const today = todayKey();
  const nextId = upcomingAppointments(today)[0]?.id ?? null;
  const mine = questionsFor(list, appointmentId, nextId);
  const answerTime = date <= today;
  // Choose questions first; once saved, opening it shows just those, ready for answers.
  const picking = choosing || mine.length === 0;

  const suggestions = suggestionsFor(type);
  const answered = mine.filter((q) => q.answer.trim()).length;

  /** While choosing, ticks and new questions wait here until Save is pressed. */
  const [picked, setPicked] = useState<string[] | null>(null);
  const selection = picked ?? mine.map((q) => q.text);
  const ownTexts = [...new Set([...mine.map((q) => q.text), ...selection])].filter((t) => !suggestions.includes(t));
  const changed =
    draft.trim() !== "" ||
    (picked !== null && (picked.length !== mine.length || picked.some((t) => !mine.some((q) => q.text === t))));

  const toggleText = (text: string) =>
    setPicked((cur) => {
      const base = cur ?? mine.map((q) => q.text);
      return base.includes(text) ? base.filter((t) => t !== text) : [...base, text];
    });

  const addOwn = (text: string) => {
    const t = text.trim();
    if (!t) return;
    setPicked((cur) => {
      const base = cur ?? mine.map((q) => q.text);
      return base.includes(t) ? base : [...base, t];
    });
  };

  const saveAnswer = (q: ClinicQuestion) => {
    const value = answers[q.id];
    if (value === undefined || value.trim() === q.answer) return;
    save(readQuestions().map((x) => (x.id === q.id ? { ...x, answer: value.trim(), appointmentId } : x)));
  };

  const saveAllAnswers = () => {
    save(
      readQuestions().map((x) =>
        answers[x.id] !== undefined && mine.some((q) => q.id === x.id) ? { ...x, answer: answers[x.id].trim(), appointmentId } : x,
      ),
    );
    showMessage("Answers saved");
  };

  const finishChoosing = () => {
    setPicked(null);
    setChoosing(false);
    if (mine.length === 0) setOpen(false);
  };

  const saveChoices = async () => {
    // A typed question counts even if Add wasn't tapped first.
    const typed = draft.trim();
    const chosen = typed && !selection.includes(typed) ? [...selection, typed] : selection;
    const toRemove = mine.filter((q) => !chosen.includes(q.text));
    if (toRemove.some((q) => q.answer.trim())) {
      const ok = await askConfirm({
        title: "Remove answered questions?",
        body: "Some of the questions you've unticked have answers. Their answers will be removed too.",
        yes: "Remove",
        danger: true,
      });
      if (!ok) return;
    }
    const now = new Date().toISOString();
    const added = chosen
      .filter((t) => !mine.some((q) => q.text === t))
      .map((t) => ({ id: newId(), text: t, answer: "", askedOn: null, appointmentId, createdAt: now, suggested: suggestions.includes(t) }));
    // Keep these questions with this appointment for good.
    save([
      ...readQuestions()
        .filter((x) => !toRemove.some((r) => r.id === x.id))
        .map((x) => (mine.some((q) => q.id === x.id) ? { ...x, appointmentId } : x)),
      ...added,
    ]);
    setPicked(null);
    setDraft("");
    setChoosing(false);
    showMessage(chosen.length ? "Questions saved" : "Questions removed");
  };

  const summary = !mine.length
    ? answerTime ? "None added" : "Tap to choose some"
    : answered > 0 || answerTime
      ? `${answered} of ${mine.length} answered`
      : `${mine.length} to ask`;

  return (
    <div>
      <button
        type="button"
        style={S.toggle}
        aria-expanded={open}
        onClick={() => {
          // With nothing chosen yet, open straight onto the list to pick from.
          if (!open) setChoosing(mine.length === 0);
          setOpen((v) => !v);
        }}
      >
        <span aria-hidden="true">💬</span>
        <span style={{ flex: 1 }}>
          {answerTime ? "Questions and answers" : "Questions to ask"}
          <span style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#6f6457" }}>{summary}</span>
        </span>
        {mine.length > 0 && <span style={S.count}>{mine.length}</span>}
        <span aria-hidden="true" style={{ color: "#776a5a", fontSize: 20, transform: open ? "rotate(90deg)" : "none", transition: "transform .15s" }}>›</span>
      </button>

      {open && (
        <div style={S.panel}>
          {picking ? (
            <>
              <p style={S.hint}>Tick the questions you'd like to ask, or add your own.</p>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 2 }}>
                {ownTexts.map((text) => {
                  const on = selection.includes(text);
                  return (
                    <li key={text}>
                      <button type="button" role="checkbox" aria-checked={on} onClick={() => toggleText(text)} style={S.row}>
                        <Tick on={on} />
                        <span style={{ fontSize: 15, lineHeight: 1.45, color: "#33291f" }}>{text}</span>
                      </button>
                    </li>
                  );
                })}
                {suggestions.map((text) => {
                  const on = selection.includes(text);
                  return (
                    <li key={text}>
                      <button type="button" role="checkbox" aria-checked={on} onClick={() => toggleText(text)} style={S.row}>
                        <Tick on={on} />
                        <span style={{ fontSize: 15, lineHeight: 1.45, color: on ? "#33291f" : "#4a3f33" }}>{text}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <form
                onSubmit={(e) => { e.preventDefault(); addOwn(draft); setDraft(""); }}
                style={{ display: "flex", gap: 8, marginTop: 10 }}
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Add your own question…"
                  aria-label={`Add your own question for ${type}`}
                  enterKeyHint="done"
                  style={S.input}
                />
                <button type="submit" style={S.add} disabled={!draft.trim()}>Add</button>
              </form>
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 12 }}>
                <button
                  type="button"
                  style={{ ...S.add, flex: 1, opacity: changed || (mine.length > 0 && choosing) ? 1 : 0.5 }}
                  onClick={() => void saveChoices()}
                  disabled={!changed && !(mine.length > 0 && choosing)}
                >
                  {selection.length
                    ? `Save ${selection.length} ${selection.length === 1 ? "question" : "questions"}`
                    : "Save questions"}
                </button>
                <button type="button" style={{ ...S.link, marginTop: 0 }} onClick={finishChoosing}>
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <>
              <p style={S.hint}>
                {answerTime
                  ? "Write down what they said. You can come back and add to it any time."
                  : "Your questions for this appointment. Afterwards, write what they said in the boxes."}
              </p>
              <div style={{ display: "grid", gap: 14 }}>
                {mine.map((q) => (
                  <label key={q.id} style={{ display: "block" }}>
                    <span style={{ display: "block", fontSize: 15, lineHeight: 1.45, fontWeight: 700, color: "#33291f" }}>{q.text}</span>
                    <textarea
                      value={answers[q.id] ?? q.answer}
                      onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                      onBlur={() => saveAnswer(q)}
                      rows={2}
                      placeholder="What did they say?"
                      style={{ ...S.input, display: "block", width: "100%", marginTop: 6, resize: "vertical" }}
                    />
                  </label>
                ))}
              </div>
              <button type="button" style={{ ...S.add, width: "100%", marginTop: 14 }} onClick={saveAllAnswers}>
                Save answers
              </button>
              <button type="button" style={S.link} onClick={() => setChoosing(true)}>
                Add or change questions
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
