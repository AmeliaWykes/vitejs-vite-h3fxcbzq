import { DEMO } from "./demo";
import { getSyncState, isPartnerMode, supabase } from "./sync";

/**
 * Feedback from people using the app. Anyone logged in can send it at any time
 * from the Account page, and two short question sets are offered on the home
 * page: one on day 3 and one on day 14. Answers go to the "feedback" table;
 * only the sender and forum moderators can read them.
 */

export type FeedbackKind = "general" | "day3" | "day14";
export type Answers = Record<string, string>;

export interface FeedbackRow {
  id: string;
  kind: FeedbackKind;
  topic: string | null;
  answers: Answers;
  role: "owner" | "supporter" | null;
  app_build: string | null;
  created_at: string;
}

export const TOPICS = ["Something's broken", "An idea", "Something upsetting", "Something I love"] as const;

export interface Question {
  id: string;
  text: string;
  /** Quick-answer chips shown above the text box. */
  chips?: string[];
  placeholder?: string;
}

export function questionsFor(kind: "day3" | "day14", linkedName?: string): Question[] {
  if (kind === "day3") {
    return [
      {
        id: "signup",
        text: linkedName
          ? `Was signing up and linking with ${linkedName} easy?`
          : "Was signing up easy? And linking with your partner or supporter, if you did?",
        chips: ["Yes, easy", "Mostly", "Not really"],
      },
      { id: "confusing", text: "Was anything confusing, or did you get stuck anywhere?" },
      { id: "broken", text: "Did anything break or look wrong?", placeholder: "Which page, and what happened" },
    ];
  }
  return [
    { id: "reminders", text: "Did your medication and appointment reminders arrive on time?", chips: ["Yes", "Sometimes", "No", "I don't use them"] },
    { id: "used", text: "Which parts did you use most, and which did you never open?" },
    { id: "upsetting", text: "Was anything upsetting or badly worded for where you are in treatment?" },
    { id: "missing", text: "What's missing that would make you use it every day?" },
    { id: "recommend", text: "Would you recommend it to someone going through treatment? Why, or why not?", chips: ["Yes", "Maybe", "No"] },
  ];
}

export const KIND_LABEL: Record<FeedbackKind, string> = {
  general: "Sent from Account",
  day3: "Day 3 questions",
  day14: "Day 14 questions",
};

// ---------- sending ----------

const DEMO_KEY = "demo:feedback";

function phone(): string {
  const ua = navigator.userAgent;
  const kind = /iPhone|iPad|iPod/.test(ua) ? "iPhone or iPad" : /Android/.test(ua) ? "Android" : "Computer";
  const installed = window.matchMedia?.("(display-mode: standalone)").matches ? "installed app" : "in the browser";
  return `${kind}, ${installed}`;
}

function readDemo(): FeedbackRow[] {
  try {
    const v = JSON.parse(localStorage.getItem(DEMO_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Sends feedback. Returns an error message, or null when it worked. */
export async function sendFeedback(kind: FeedbackKind, answers: Answers, topic?: string): Promise<string | null> {
  const clean: Answers = {};
  for (const [q, a] of Object.entries(answers)) if (a.trim()) clean[q.slice(0, 200)] = a.trim().slice(0, 2000);
  if (!Object.keys(clean).length) return "Please write something first.";
  clean["Phone"] = phone();
  const row = {
    kind,
    topic: topic?.slice(0, 40) || null,
    answers: clean,
    role: (isPartnerMode() ? "supporter" : "owner") as FeedbackRow["role"],
    app_build: (typeof __APP_BUILD__ !== "undefined" && __APP_BUILD__) || null,
  };
  if (DEMO) {
    const list = readDemo();
    list.unshift({ ...row, id: crypto.randomUUID(), created_at: new Date().toISOString() });
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(list.slice(0, 50)));
    } catch {
      /* storage blocked */
    }
  } else {
    if (!getSyncState().session) return "Please log in first.";
    const { error } = await supabase.from("feedback").insert(row);
    if (error) {
      if (/fetch|network/i.test(error.message)) return "You seem to be offline. Please try again when you're connected.";
      if (/a lot of feedback/i.test(error.message)) return "Thanks! That's a lot of feedback for one day. Please try again tomorrow.";
      return "It didn't send. Please try again in a moment.";
    }
  }
  if (kind !== "general") markPrompt(kind, "done");
  return null;
}

/** Everyone's feedback, newest first. Only works for moderators. */
export async function listFeedback(): Promise<FeedbackRow[] | null> {
  if (DEMO) return [...readDemo(), ...DEMO_SAMPLES];
  const { data, error } = await supabase
    .from("feedback")
    .select("id,kind,topic,answers,role,app_build,created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  return error ? null : (data as FeedbackRow[]);
}

export async function deleteFeedback(id: string): Promise<boolean> {
  if (DEMO) {
    try {
      localStorage.setItem(DEMO_KEY, JSON.stringify(readDemo().filter((r) => r.id !== id)));
    } catch {
      /* storage blocked */
    }
    return true;
  }
  const { error } = await supabase.from("feedback").delete().eq("id", id);
  return !error;
}

// ---------- day 3 and day 14 prompts (remembered on this phone) ----------

const PROMPT_KEY = "feedback-prompts";
const FIRST_KEY = "feedback-first-seen";
const DAY = 86_400_000;
type PromptState = Partial<Record<"day3" | "day14", "done" | "dismissed" | { snoozedUntil: number }>>;

function readPrompts(): PromptState {
  try {
    const v = JSON.parse(localStorage.getItem(PROMPT_KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

export const FEEDBACK_EVENT = "feedback-prompts-changed";

export function markPrompt(kind: "day3" | "day14", how: "done" | "dismissed" | "snooze") {
  const s = readPrompts();
  s[kind] = how === "snooze" ? { snoozedUntil: Date.now() + 2 * DAY } : how;
  // Answering day 14 means day 3 is no longer needed.
  if (kind === "day14" && how !== "snooze" && !s.day3) s.day3 = "dismissed";
  try {
    localStorage.setItem(PROMPT_KEY, JSON.stringify(s));
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(FEEDBACK_EVENT));
}

/** When this person started using the app: their account's start date, or the first time this phone opened it. */
function startedAt(): number {
  const created = getSyncState().session?.user.created_at;
  if (created) return Date.parse(created);
  try {
    let first = Number(localStorage.getItem(FIRST_KEY));
    if (!first) {
      // The preview pretends you started two days ago, so the day 3 questions can be tried.
      first = DEMO ? Date.now() - 2 * DAY : Date.now();
      localStorage.setItem(FIRST_KEY, String(first));
    }
    return first;
  } catch {
    return Date.now();
  }
}

/** Which question set to offer on the home page right now, if any. */
export function duePrompt(now = Date.now()): "day3" | "day14" | null {
  if (!DEMO && !getSyncState().session) return null;
  const day = Math.floor((now - startedAt()) / DAY) + 1;
  const s = readPrompts();
  const open = (k: "day3" | "day14") => {
    const v = s[k];
    return !v || (typeof v === "object" && v.snoozedUntil < now);
  };
  if (day >= 14 && day <= 45 && open("day14")) return "day14";
  if (day >= 3 && day < 14 && open("day3")) return "day3";
  return null;
}

// ---------- preview sample ----------

const DEMO_SAMPLES: FeedbackRow[] = [
  {
    id: "sample-1",
    kind: "day3",
    topic: null,
    answers: {
      "Was signing up and linking with Sam easy?": "Yes, easy",
      "Was anything confusing, or did you get stuck anywhere?": "Took me a minute to find where to add my clinic's phone number.",
      Phone: "iPhone or iPad, installed app",
    },
    role: "owner",
    app_build: null,
    created_at: new Date(Date.now() - DAY).toISOString(),
  },
  {
    id: "sample-2",
    kind: "general",
    topic: "An idea",
    answers: { Message: "Could the injection reminder let me snooze for 10 minutes?", Phone: "Android, installed app" },
    role: "supporter",
    app_build: null,
    created_at: new Date(Date.now() - 3 * DAY).toISOString(),
  },
];
