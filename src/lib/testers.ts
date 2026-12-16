import { DEMO } from "./demo";
import { supabase } from "./sync";
import { MARKETING_WORDING } from "./marketingWording";

/**
 * Requests to become a tester, sent from the Coming soon page. Anyone can send
 * one; only moderators can see them (in Moderator tools → Waiting list).
 */

export type TesterRole = "treatment" | "supporter" | "other";
export type TesterPhone = "iphone" | "android" | "other";

export interface TesterRequest {
  id: string;
  first_name: string;
  email: string;
  role: TesterRole | null;
  phone: TesterPhone | null;
  message: string | null;
  status: "new" | "invited";
  created_at: string;
  /** When a reminder email was sent, if one has been. */
  reminded_at?: string | null;
  /** When the "you're on the waiting list" email was sent, if it has been. */
  waitlisted_at?: string | null;
  /** True when they ticked the optional news and tips box. */
  marketing_opt_in?: boolean;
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
  role: TesterRole | null;
  phone: TesterPhone | null;
  message: string;
  marketing?: boolean;
}): Promise<string | null> {
  const base = {
    first_name: r.first_name.trim().slice(0, 60),
    email: r.email.trim().toLowerCase().slice(0, 200),
    role: r.role,
    phone: r.phone,
    message: r.message.trim().slice(0, 1000) || null,
  };
  const row = {
    ...base,
    // Only sent when ticked: the optional news emails box, with its exact wording.
    ...(r.marketing ? { marketing_opt_in: true, marketing_wording: MARKETING_WORDING } : {}),
  };
  if (DEMO) {
    const list = readDemo().filter((x) => x.email !== row.email);
    list.unshift({ ...base, id: crypto.randomUUID(), status: "new", created_at: new Date().toISOString() });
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
      .select("id,first_name,email,role,phone,message,status,created_at,reminded_at,waitlisted_at,marketing_opt_in")
      .order("created_at", { ascending: false })
      .limit(300),
    supabase.rpc("mod_tester_requests_joined"),
  ]);
  if (error) return null;
  const ids = new Set(((joined.data as unknown as string[] | null) ?? []).map(String));
  return (data as TesterRequest[]).map((r) => ({ ...r, joined: ids.has(r.id) }));
}

export type BrandedKind = "waitlist" | "invite" | "reminder";

/**
 * Sends the branded waiting list, invitation or reminder email from hello@ (through the
 * tester-email service), and notes it on the request. Returns an error message,
 * or null when it sent.
 */
export async function sendBrandedEmail(id: string, kind: BrandedKind): Promise<string | null> {
  if (DEMO) {
    await new Promise((r) => setTimeout(r, 600));
    const at = new Date().toISOString();
    const change = kind === "invite" ? { status: "invited" as const } : kind === "reminder" ? { reminded_at: at } : { waitlisted_at: at };
    writeDemo(readDemo().map((r) => (r.id !== id ? r : { ...r, ...change })));
    return null;
  }
  const { data, error } = await supabase.functions.invoke("tester-email", { body: { id, kind } });
  if (error || !data?.sent) {
    if (/fetch|network/i.test(error?.message ?? "")) return "You seem to be offline. Please try again when you're connected.";
    return "The email didn't send. Please try again in a moment.";
  }
  return null;
}

/** Sends the "things you might have missed" email to the moderator's own address, as a test copy. */
export async function sendFeaturesTestToMe(): Promise<string | null> {
  if (DEMO) {
    await new Promise((r) => setTimeout(r, 600));
    return null;
  }
  const { data, error } = await supabase.functions.invoke("tester-email", { body: { kind: "features", toSelf: true } });
  if (error || !data?.sent) {
    if (/fetch|network/i.test(error?.message ?? "")) return "You seem to be offline. Please try again when you're connected.";
    return "The email didn't send. Please try again in a moment.";
  }
  return null;
}

/** Who the features email would go to: first names only. Null if it couldn't load. */
export async function featuresEveryonePreview(): Promise<string[] | null> {
  if (DEMO) return ["Rebecca", "Courtney", "Sarah"];
  const { data, error } = await supabase.functions.invoke("tester-email", { body: { kind: "features", audience: "everyone", preview: true } });
  if (error || !Array.isArray(data?.names)) return null;
  return data.names as string[];
}

/** Sends the features email to everyone in the preview. */
export async function sendFeaturesToEveryone(): Promise<{ sent: number; failed: string[] } | string> {
  if (DEMO) {
    await new Promise((r) => setTimeout(r, 800));
    return { sent: 3, failed: [] };
  }
  const { data, error } = await supabase.functions.invoke("tester-email", { body: { kind: "features", audience: "everyone" } });
  if (error || typeof data?.sent !== "number") {
    if (/fetch|network/i.test(error?.message ?? "")) return "You seem to be offline. Please try again when you're connected.";
    return "Something went wrong. Please check your Resend dashboard before trying again, as some emails may have sent.";
  }
  return { sent: data.sent as number, failed: (data.failed ?? []) as string[] };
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

/** Saves the waiting list as a spreadsheet file (opens in Excel, Numbers or Google Sheets). */
export function downloadTesterRequests(rows: TesterRequest[]) {
  const cell = (v: unknown) => {
    let t = v == null ? "" : String(v);
    // Stop spreadsheet apps treating text as a formula.
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return `"${t.replace(/"/g, '""')}"`;
  };
  const status = (r: TesterRequest) => (r.status === "invited" ? (r.joined ? "Invited, joined" : "Invited, not joined yet") : "Waiting");
  const lines = [
    ["Signed up", "First name", "Email", "Which fits", "Phone", "Message", "Status", "News and tips emails"],
    ...[...rows]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((r) => [
        new Date(r.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }),
        r.first_name,
        r.email,
        r.role ? ROLE_LABEL[r.role] : "",
        r.phone ? PHONE_LABEL[r.phone] : "",
        r.message ?? "",
        status(r),
        r.marketing_opt_in ? "Yes" : "No",
      ]),
  ];
  const csv = "\ufeff" + lines.map((l) => l.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `hatch-and-bloom-waiting-list-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
