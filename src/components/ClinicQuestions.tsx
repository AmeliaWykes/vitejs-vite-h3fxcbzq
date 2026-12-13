import { Icon } from "./Icon";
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
/**
 * Suggested questions for each kind of appointment, most specific match first.
 * Each entry: a pattern to match the appointment type, and the questions for it.
 */
const SUGGESTIONS: [RegExp, string[]][] = [
  [/smear|cervical/, [
    "Is it OK to have this done during treatment, or should we wait?",
    "When and how will I get my results?",
    "Does my clinic need a copy of the result?",
    "If it needs a follow-up (like a colposcopy), will that delay treatment?",
    "Is a little spotting afterwards normal?",
  ]],
  [/mock|trial transfer/, [
    "Was the catheter easy to pass, and does anything need to change for the real transfer?",
    "Do I need a full bladder on transfer day?",
    "Did you measure my womb, and is everything as expected?",
    "When will we plan the real transfer?",
  ]],
  [/egg collection|oocyte|retrieval/, [
    "How many eggs were collected, and how many were mature?",
    "When will we hear how many have fertilised?",
    "Will you use IVF or ICSI?",
    "What pain relief can I take afterwards?",
    "When do I start progesterone, and how?",
    "What signs of OHSS should I look out for?",
  ]],
  [/transfer|\bfet\b/, [
    "What grade is our embryo, and what does that mean?",
    "How many embryos are you transferring?",
    "Can we have a photo of our embryo?",
    "How many embryos will we have left frozen?",
    "Which medication do I keep taking, and until when?",
    "When is my test day?",
    "Is there anything I should avoid until test day?",
  ]],
  [/\biui\b|insemination/, [
    "What was the sperm count after washing, and is that good for IUI?",
    "Should I lie down afterwards, and for how long?",
    "Do I need progesterone or any other medication afterwards?",
    "When should I do a pregnancy test?",
    "Is mild cramping or spotting normal?",
  ]],
  [/sperm sample|sample drop|produce/, [
    "How many days without ejaculating should there be beforehand?",
    "Can the sample be produced at home, and how quickly must it arrive?",
    "Is there a private room at the clinic?",
    "What should we do if there's a problem on the day?",
  ]],
  [/pregnancy scan|viability|early scan|7 week|heartbeat/, [
    "Can you see a heartbeat?",
    "Is everything measuring as expected for the dates?",
    "How long do I keep taking progesterone and other medication?",
    "When is my next scan, and when do I move to the NHS maternity team?",
    "Who do I contact if I have bleeding or pain?",
  ]],
  [/hcg|pregnancy test|beta/, [
    "What does my hCG level mean?",
    "When is my next blood test or scan?",
    "Should I keep taking all my medication?",
    "What should I do if I have bleeding or pain?",
  ]],
  [/baseline/, [
    "Is my lining thin enough to start?",
    "Are there any cysts, and could they delay treatment?",
    "Can I start my stimulation injections today?",
    "When is my next scan?",
  ]],
  [/lining/, [
    "How thick is my lining, and what pattern is it?",
    "Is it thick enough for transfer?",
    "Do I need to change my oestrogen dose?",
    "When will you confirm my transfer date?",
  ]],
  [/monitoring|follicle/, [
    "How many follicles are growing, and what size are they?",
    "How thick is my lining?",
    "Do any of my doses need changing?",
    "When do you think I'll trigger, and when is egg collection likely?",
    "Is there any risk of OHSS?",
  ]],
  [/ovulation tracking|tracking scan/, [
    "How big is my lead follicle?",
    "When do you expect me to ovulate?",
    "Do I need a trigger injection, and when?",
    "When should the IUI (or timed intercourse) be?",
  ]],
  [/hycosy|hsg|hysterosalpingo|tube/, [
    "Are both of my tubes open?",
    "Should I take painkillers beforehand?",
    "Do I need antibiotics afterwards?",
    "Can we try naturally this cycle afterwards?",
  ]],
  [/hysteroscopy|laparoscopy|sis|shg|saline/, [
    "What did you find, and did you treat anything?",
    "How long is the recovery, and when can I go back to work?",
    "Will this change our treatment plan or timings?",
    "When will we get the full results?",
  ]],
  [/amh|hormone|day 2|day 3/, [
    "What does my AMH (egg reserve) result mean for us?",
    "How will these results affect my medication doses?",
    "Do I need to repeat any of these tests?",
  ]],
  [/virology|sexual health|hiv|hepatitis/, [
    "Which tests are you doing for each of us?",
    "How long are the results valid for at this clinic?",
    "When will you have the results back?",
    "Can we use recent results from our GP or another clinic?",
  ]],
  [/clotting|immune/, [
    "What exactly are you testing, and why?",
    "Is there good evidence this test helps?",
    "If something shows up, what treatment would you suggest?",
    "What will it cost?",
  ]],
  [/carrier|genetic/, [
    "Which conditions are you screening for?",
    "What happens if we're both carriers of the same condition?",
    "How long do the results take?",
  ]],
  [/semen|sperm|ssr/, [
    "What do the results show?",
    "Is there anything that could improve them?",
    "Will this change how our eggs are fertilised (IVF or ICSI)?",
    "Should the test be repeated?",
  ]],
  [/blood|screening|labs/, [
    "What is this test checking for?",
    "When and how will I get the results?",
    "Could the results change my treatment plan?",
  ]],
  [/id check|identity|consent/, [
    "Which ID documents do we both need to bring?",
    "Are there any consent forms we still need to sign?",
    "How long do these checks last before they need redoing?",
  ]],
  [/nurse|planning|teach/, [
    "Can you show me how to do each injection?",
    "What time of day should I do them?",
    "What do I do if I miss a dose or make a mistake?",
    "How should I store my medication, and where do I get a sharps bin?",
    "Who do I call if I'm unsure about anything?",
  ]],
  [/acupunct/, [
    "Do you have experience working with people having fertility treatment?",
    "Are you registered with a professional body, like the British Acupuncture Council?",
    "How many sessions do you usually suggest, and how much does each one cost?",
    "Is there anything I should do before or after a session?",
  ]],
  [/counsel/, [
    "Is this session just for me, or can we come together?",
    "How many free sessions are included?",
    "Can we come back during or after treatment if we need to?",
    "Is there a support group you'd recommend?",
  ]],
  [/consult/, [
    "What do you think is making it hard for us to conceive?",
    "Which treatment plan do you recommend, and why?",
    "What are our chances with this plan?",
    "What will it cost overall, and what's included?",
    "Are there any tests we should have first?",
    "Is there anything we should change: diet, supplements, alcohol, exercise?",
  ]],
  [/follow|review|wtf/, [
    "What do you think happened this cycle?",
    "Would you change anything next time?",
    "How long should we wait before trying again?",
    "What are our options from here?",
  ]],
  [/\bgp\b|doctor/, [
    "Can you refer us for NHS fertility treatment, if we're eligible?",
    "Can you share my recent test results with the clinic?",
    "Can you help with time off work, or a fit note if I need one?",
  ]],
  [/scan|ultrasound|sonogram/, [
    "What can you see today, and is it on track?",
    "Do any of my doses need changing?",
    "When is my next scan?",
  ]],
];

export function suggestionsFor(type: string): string[] {
  const t = type.toLowerCase();
  const match = SUGGESTIONS.find(([re]) => re.test(t));
  const list = match ? match[1] : ["Do I need to change any of my medication?", "When is my next appointment?"];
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
        <Icon name="chat" size={20} />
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
