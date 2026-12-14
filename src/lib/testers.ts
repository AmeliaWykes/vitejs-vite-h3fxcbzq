import { DEMO } from "./demo";
import { supabase } from "./sync";

/**
 * Requests to become a tester, sent from the Coming soon page. Anyone can send
 * one; only moderators can see them (in Account → Tester requests).
 */

export type TesterRole = "treatment" | "supporter" | "other";
export type TesterPhone = "iphone" | "android" | "other";

export interface TesterRequest {
  id: string;
  first_name: string;
  email: string;
  role: TesterRole;
  phone: TesterPhone | null;
  message: string | null;
  status: "new" | "invited";
  created_at: string;
  /** When a reminder email was sent, if one has been. */
  reminded_at?: string | null;
  /** When the "you're on the waiting list" email was sent, if it has been. */
  waitlisted_at?: string | null;
  /** True when this email address now has an account (filled in for moderators). */
  joined?: boolean;
}

export const ROLE_LABEL: Record<TesterRole, string> = {
  treatment: "Going through IVF or IUI",
  supporter: "Supporting someone through it",
  other: "Something else",
};

export const PHONE_LABEL: Record<TesterPhone, string> = { iphone: "iPhone", android: "Android", other: "Other" };

/** The code testers type when they create an account. */
export const TESTER_CODE = "BLOOM2027";

const DEMO_KEY = "demo:tester-requests";

function readDemo(): TesterRequest[] {
  try {
    const v = JSON.parse(localStorage.getItem(DEMO_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function writeDemo(list: TesterRequest[]) {
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify(list.slice(0, 50)));
  } catch {
    /* storage blocked */
  }
}

/** Sends a request. Returns an error message, or null when it worked. */
export async function sendTesterRequest(r: {
  first_name: string;
  email: string;
  role: TesterRole;
  phone: TesterPhone | null;
  message: string;
}): Promise<string | null> {
  const row = {
    first_name: r.first_name.trim().slice(0, 60),
    email: r.email.trim().toLowerCase().slice(0, 200),
    role: r.role,
    phone: r.phone,
    message: r.message.trim().slice(0, 1000) || null,
  };
  if (DEMO) {
    const list = readDemo().filter((x) => x.email !== row.email);
    list.unshift({ ...row, id: crypto.randomUUID(), status: "new", created_at: new Date().toISOString() });
    writeDemo(list);
    return null;
  }
  const { error } = await supabase.from("tester_requests").insert(row);
  if (!error) return null;
  // Already asked with this email: nothing more to do.
  if (error.code === "23505") return null;
  if (/fetch|network/i.test(error.message)) return "You seem to be offline. Please try again when you're connected.";
  if (/BUSY/.test(error.message)) return "Lots of people are asking right now. Please try again in an hour.";
  if (/email/i.test(error.message)) return "Please check your email address.";
  return "That didn't send. Please try again in a moment.";
}

const DEMO_SAMPLES: TesterRequest[] = [
  {
    id: "demo-t1",
    first_name: "Priya",
    email: "priya@example.com",
    role: "treatment",
    phone: "iphone",
    message: "Starting our second round in February. Would love something to keep the meds straight!",
    status: "new",
    created_at: new Date(Date.now() - 3 * 3600_000).toISOString(),
  },
  {
    id: "demo-t2",
    first_name: "Dan",
    email: "dan@example.com",
    role: "supporter",
    phone: "android",
    message: null,
    status: "invited",
    created_at: new Date(Date.now() - 2 * 86_400_000).toISOString(),
  },
  {
    id: "demo-t3",
    first_name: "Chloe",
    email: "chloe@example.com",
    role: "treatment",
    phone: "iphone",
    message: null,
    status: "invited",
    created_at: new Date(Date.now() - 4 * 86_400_000).toISOString(),
    joined: true,
  },
];

/** Everyone's requests, newest first. Only works for moderators. */
export async function listTesterRequests(): Promise<TesterRequest[] | null> {
  if (DEMO) {
    const mine = readDemo();
    return [...mine, ...DEMO_SAMPLES.filter((s) => !mine.some((m) => m.id === s.id))];
  }
  const [{ data, error }, joined] = await Promise.all([
    supabase
      .from("tester_requests")
      .select("id,first_name,email,role,phone,message,status,created_at,reminded_at,waitlisted_at")
      .order("created_at", { ascending: false })
      .limit(300),
    supabase.rpc("mod_tester_requests_joined"),
  ]);
  if (error) return null;
  const ids = new Set(((joined.data as unknown as string[] | null) ?? []).map(String));
  return (data as TesterRequest[]).map((r) => ({ ...r, joined: ids.has(r.id) }));
}

/** Notes that a reminder email was sent, so it isn't sent twice. */
export async function markReminded(id: string): Promise<string | null> {
  const at = new Date().toISOString();
  if (DEMO) {
    writeDemo(readDemo().map((r) => (r.id === id ? { ...r, reminded_at: at } : r)));
    return at;
  }
  const { error } = await supabase.from("tester_requests").update({ reminded_at: at }).eq("id", id);
  return error ? null : at;
}

/**
 * Sends the branded waiting list or invitation email from hello@ (through the
 * tester-email service), and notes it on the request. Returns an error message,
 * or null when it sent.
 */
export async function sendBrandedEmail(id: string, kind: "waitlist" | "invite"): Promise<string | null> {
  if (DEMO) {
    await new Promise((r) => setTimeout(r, 600));
    const at = new Date().toISOString();
    writeDemo(readDemo().map((r) => (r.id !== id ? r : kind === "invite" ? { ...r, status: "invited" } : { ...r, waitlisted_at: at })));
    return null;
  }
  const { data, error } = await supabase.functions.invoke("tester-email", { body: { id, kind } });
  if (error || !data?.sent) {
    if (/fetch|network/i.test(error?.message ?? "")) return "You seem to be offline. Please try again when you're connected.";
    return "The email didn't send. Please try again in a moment.";
  }
  return null;
}

export async function markInvited(id: string): Promise<boolean> {
  if (DEMO) {
    writeDemo(readDemo().map((r) => (r.id === id ? { ...r, status: "invited" } : r)));
    return true;
  }
  const { error } = await supabase.from("tester_requests").update({ status: "invited" }).eq("id", id);
  return !error;
}

export async function deleteTesterRequest(id: string): Promise<boolean> {
  if (DEMO) {
    writeDemo(readDemo().filter((r) => r.id !== id));
    return true;
  }
  const { error } = await supabase.from("tester_requests").delete().eq("id", id);
  return !error;
}

export const INVITE_SUBJECT = "Your invitation to test Hatch & Bloom";

const SIGN_OFF = ["Kind regards,", "Amelia", "Founder, Hatch & Bloom", "www.hatchandbloom.co.uk"];

const HOW_TO_JOIN = [
  "HOW TO JOIN",
  "1. Open www.hatchandbloom.co.uk on your phone.",
  "2. Tap \"Tester log in\", then \"Create account\".",
  "3. Enter your details and your tester code.",
  "",
  "ADD IT TO YOUR HOME SCREEN",
  "Once it's on your home screen, Hatch & Bloom opens like a normal app. There's nothing to download from an app store.",
  "",
  "On iPhone:",
  "1. Open the website in Safari (it won't work from Chrome or the Facebook app).",
  "2. Tap the Share button (the square with an arrow) at the bottom.",
  "3. Scroll down, tap \"Add to Home Screen\", then \"Add\".",
  "",
  "On Android:",
  "1. Open the website in Chrome.",
  "2. Tap the three dots at the top right.",
  "3. Tap \"Add to Home screen\" or \"Install app\".",
  "",
  "Then open Hatch & Bloom from your home screen and turn on reminders in Account.",
];

/** The words of the invitation email. */
export function inviteBody(r: TesterRequest): string {
  return [
    `Hi ${r.first_name},`,
    "",
    "Thank you for offering to help test Hatch & Bloom. I'm delighted to invite you to join our first group of testers.",
    "",
    `Your tester code: ${TESTER_CODE}`,
    "Please keep this code to yourself for now.",
    "",
    ...HOW_TO_JOIN,
    "",
    "INVITING A PARTNER OR SUPPORTER",
    "You can invite them from inside the app. They won't need a tester code.",
    "",
    "SHARING YOUR THOUGHTS",
    "Your feedback will shape the app. Tap \"Send feedback\" in Account at any time to tell us what works, what doesn't and what you'd like to see.",
    "",
    "If you have any questions or get stuck, just reply to this email and I'll be happy to help.",
    "",
    ...SIGN_OFF,
  ].join("\n");
}

export const REMINDER_SUBJECT = "A quick reminder about your Hatch & Bloom invitation";

/** The follow-up for invited testers who haven't made an account yet. */
export function reminderBody(r: TesterRequest): string {
  return [
    `Hi ${r.first_name},`,
    "",
    "I wanted to check that my invitation reached you, as emails like this sometimes end up in junk or promotions.",
    "",
    "There's no pressure at all, and I know there's a lot going on during treatment. If you'd still like to try Hatch & Bloom, everything you need is below.",
    "",
    `Your tester code: ${TESTER_CODE}`,
    "",
    ...HOW_TO_JOIN,
    "",
    "If you have any questions or get stuck, just reply to this email and I'll be happy to help.",
    "",
    ...SIGN_OFF,
  ].join("\n");
}

export const WAITLIST_SUBJECT = "You're on the Hatch & Bloom waiting list";

/** Lets people who asked to test know they're on the waiting list. */
export function waitlistBody(r: TesterRequest): string {
  return [
    `Hi ${r.first_name},`,
    "",
    "Thank you for joining the Hatch & Bloom waiting list. Your support really does mean a lot.",
    "",
    "Our first group of testers is now full, but your name is on the list. We'll be in touch as soon as a place opens up, or when the app is ready for everyone.",
    "",
    "ABOUT HATCH & BLOOM",
    "Hatch & Bloom is a calm companion for IVF and IUI. It brings everything into one place:",
    "- Medication and injection reminders",
    "- Appointments and questions for your clinic",
    "- A partner or supporter can help along the way",
    "",
    "STAY IN TOUCH",
    "For updates and sneak peeks, follow us on:",
    "Instagram: instagram.com/hatchandbloomivf",
    "Facebook: facebook.com/profile.php?id=61597404604849",
    "",
    "If you have any questions in the meantime, just reply to this email.",
    "",
    ...SIGN_OFF,
  ].join("\n");
}

export type EmailKind = "invite" | "reminder" | "waitlist";
const mail = (r: TesterRequest, kind: EmailKind) =>
  kind === "invite"
    ? { subject: INVITE_SUBJECT, body: inviteBody(r) }
    : kind === "waitlist"
      ? { subject: WAITLIST_SUBJECT, body: waitlistBody(r) }
      : { subject: REMINDER_SUBJECT, body: reminderBody(r) };

/** Opens the phone's default mail app with the email ready to send. */
export function inviteMailto(r: TesterRequest, kind: EmailKind = "invite"): string {
  const m = mail(r, kind);
  return `mailto:${r.email}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`;
}

/** Opens the Gmail app directly (iPhone), for when Gmail isn't the default mail app. */
export function inviteGmail(r: TesterRequest, kind: EmailKind = "invite"): string {
  const m = mail(r, kind);
  return `googlegmail://co?to=${encodeURIComponent(r.email)}&subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`;
}

/** Opens Gmail in the browser (computers), which also adds your Gmail signature. */
export function inviteGmailWeb(r: TesterRequest, kind: EmailKind = "invite"): string {
  const m = mail(r, kind);
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(r.email)}&su=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`;
}

/* ---------- Who's joined (moderators only) ---------- */

export type JoinedWith = "tester" | "supporter" | "code" | "early";
export interface Member {
  first_name: string;
  joined_at: string;
  last_active: string | null;
  joined_with: JoinedWith;
  reminders_on: boolean;
}
export const JOINED_LABEL: Record<JoinedWith, string> = {
  tester: "Tester code",
  supporter: "Partner or supporter",
  code: "Other code",
  early: "Before testing opened",
};

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();
const DEMO_MEMBERS: Member[] = [
  { first_name: "Priya", joined_at: daysAgo(0), last_active: daysAgo(0), joined_with: "tester", reminders_on: true },
  { first_name: "Dan", joined_at: daysAgo(1), last_active: daysAgo(1), joined_with: "supporter", reminders_on: false },
  { first_name: "Emily", joined_at: daysAgo(12), last_active: daysAgo(0), joined_with: "early", reminders_on: true },
  { first_name: "Matthew", joined_at: daysAgo(12), last_active: daysAgo(3), joined_with: "early", reminders_on: true },
];

export async function listMembers(): Promise<Member[] | null> {
  if (DEMO) return DEMO_MEMBERS;
  const { data, error } = await supabase.rpc("mod_list_members");
  return error ? null : (data as Member[]);
}
