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
}

export const ROLE_LABEL: Record<TesterRole, string> = {
  treatment: "Going through IVF or IUI",
  supporter: "Supporting someone who is",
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
];

/** Everyone's requests, newest first. Only works for moderators. */
export async function listTesterRequests(): Promise<TesterRequest[] | null> {
  if (DEMO) {
    const mine = readDemo();
    return [...mine, ...DEMO_SAMPLES.filter((s) => !mine.some((m) => m.id === s.id))];
  }
  const { data, error } = await supabase
    .from("tester_requests")
    .select("id,first_name,email,role,phone,message,status,created_at")
    .order("created_at", { ascending: false })
    .limit(300);
  return error ? null : (data as TesterRequest[]);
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

export const INVITE_SUBJECT = "Your Hatch & Bloom tester invite";

/** The words of the invitation email. */
export function inviteBody(r: TesterRequest): string {
  return [
    `Hi ${r.first_name},`,
    "",
    "Thank you so much for offering to test Hatch & Bloom. We'd love to have you!",
    "",
    "To get started:",
    "1. Open www.hatchandbloom.co.uk on your phone.",
    "2. Tap \"Tester log in\" at the bottom, then \"Create account\".",
    `3. Type this code in the tester code box: ${TESTER_CODE}`,
    "4. Add the app to your home screen so it opens like a normal app.",
    "",
    "If someone is supporting you, you can invite them from inside the app. They won't need the tester code.",
    "",
    "It's an early version, so you might find the odd bug. There's a \"Send feedback\" button in Account, and we'd love to hear what you think, good or bad.",
    "",
    "Please keep the code to yourself for now, as we're keeping the group small.",
    "",
    "Thank you,",
    "Hatch & Bloom",
  ].join("\n");
}

/** Opens the phone's default mail app with the invitation ready to send. */
export function inviteMailto(r: TesterRequest): string {
  return `mailto:${r.email}?subject=${encodeURIComponent(INVITE_SUBJECT)}&body=${encodeURIComponent(inviteBody(r))}`;
}

/** Opens the Gmail app directly (iPhone), for when Gmail isn't the default mail app. */
export function inviteGmail(r: TesterRequest): string {
  return `googlegmail://co?to=${encodeURIComponent(r.email)}&subject=${encodeURIComponent(INVITE_SUBJECT)}&body=${encodeURIComponent(inviteBody(r))}`;
}

/** Opens Gmail in the browser (computers), which also adds your Gmail signature. */
export function inviteGmailWeb(r: TesterRequest): string {
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(r.email)}&su=${encodeURIComponent(INVITE_SUBJECT)}&body=${encodeURIComponent(inviteBody(r))}`;
}
