import { DEMO } from "./demo";
import { supabase } from "./sync";

/** News and tips emails, written by moderators and sent only to people who said yes. */

export interface NewsEmail {
  id: string;
  subject: string;
  picture: string | null;
  body: string;
  button_label: string | null;
  button_url: string | null;
  status: "draft" | "sending" | "sent";
  created_at: string;
  updated_at: string;
  sent_at: string | null;
  sent_count: number | null;
}

export type NewsFields = Pick<NewsEmail, "subject" | "picture" | "body" | "button_label" | "button_url">;

export const NEWS_PICTURES: { id: string; label: string }[] = [
  { id: "hero", label: "Did you know?" },
  { id: "welcome", label: "Welcome" },
  { id: "medication", label: "Medication" },
  { id: "appointments", label: "Appointments" },
  { id: "together", label: "Together" },
  { id: "community", label: "Community and food" },
  { id: "calm", label: "Calm" },
];

const DEMO_KEY = "demo:news-emails";
const readDemo = (): NewsEmail[] => {
  try {
    const v = JSON.parse(localStorage.getItem(DEMO_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
const writeDemo = (list: NewsEmail[]) => {
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
};

const offline = (m?: string) => /fetch|network/i.test(m ?? "");

export async function listNews(): Promise<NewsEmail[] | null> {
  if (DEMO) return readDemo();
  const { data, error } = await supabase.from("news_emails").select("*").order("created_at", { ascending: false }).limit(100);
  return error ? null : (data as NewsEmail[]);
}

/** Saves a draft (new or existing). Returns the saved email, or an error message. */
export async function saveNews(id: string | null, f: NewsFields): Promise<NewsEmail | string> {
  const row = {
    subject: f.subject.trim().slice(0, 150),
    picture: f.picture,
    body: f.body.slice(0, 5000),
    button_label: f.button_label?.trim() || null,
    button_url: f.button_url?.trim() || null,
    updated_at: new Date().toISOString(),
  };
  if (row.button_url && !/^https:\/\//.test(row.button_url)) return "The button link needs to start with https://";
  if (DEMO) {
    const list = readDemo();
    const now = new Date().toISOString();
    const existing = list.find((x) => x.id === id);
    const saved: NewsEmail = existing
      ? { ...existing, ...row }
      : { id: crypto.randomUUID(), ...row, status: "draft", created_at: now, sent_at: null, sent_count: null };
    writeDemo([saved, ...list.filter((x) => x.id !== saved.id)]);
    return saved;
  }
  const q = id
    ? supabase.from("news_emails").update(row).eq("id", id).eq("status", "draft").select("*").single()
    : supabase.from("news_emails").insert({ ...row, created_by: (await supabase.auth.getUser()).data.user?.id }).select("*").single();
  const { data, error } = await q;
  if (error) return offline(error.message) ? "You seem to be offline. Please try again when you're connected." : "That didn't save. Please try again.";
  return data as NewsEmail;
}

export async function deleteNews(id: string): Promise<boolean> {
  if (DEMO) {
    writeDemo(readDemo().filter((x) => x.id !== id));
    return true;
  }
  const { error } = await supabase.from("news_emails").delete().eq("id", id).eq("status", "draft");
  return !error;
}

async function call(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("tester-email", { body: { kind: "news", ...body } });
  return { data, error: error ? (offline(error.message) ? "You seem to be offline. Please try again when you're connected." : (data?.error as string) || "Something went wrong. Please try again.") : null };
}

/** The email as it will look, with the moderator's own first name. */
export async function previewNews(f: NewsFields): Promise<string | null> {
  if (DEMO) return null;
  const { data } = await call({ action: "preview", news: f });
  return typeof data?.html === "string" ? data.html : null;
}

export async function newsAudience(): Promise<{ total: number; fromApp: number; fromWaitlist: number } | string> {
  if (DEMO) return { total: 3, fromApp: 2, fromWaitlist: 1 };
  const { data, error } = await call({ action: "audience" });
  if (error || typeof data?.total !== "number") return error ?? "Couldn't load the list. Please try again.";
  return data as { total: number; fromApp: number; fromWaitlist: number };
}

export async function sendNewsTest(id: string): Promise<string | null> {
  if (DEMO) return null;
  const { data, error } = await call({ action: "test", id });
  return error ?? (data?.sent ? null : "The test didn't send. Please try again.");
}

export async function sendNews(id: string): Promise<{ sent: number; failed: number } | string> {
  if (DEMO) {
    const list = readDemo().map((x) => (x.id === id ? { ...x, status: "sent" as const, sent_at: new Date().toISOString(), sent_count: 3 } : x));
    writeDemo(list);
    return { sent: 3, failed: 0 };
  }
  const { data, error } = await call({ action: "send", id });
  if (error || typeof data?.sent !== "number") return error ?? "Something went wrong. Please check your Resend dashboard before trying again.";
  return { sent: data.sent as number, failed: (data.failed as number) ?? 0 };
}
