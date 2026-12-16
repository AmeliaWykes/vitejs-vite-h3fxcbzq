import { DEMO } from "./demo";
import { supabase } from "./sync";

/** Email history (moderators only): every email the app has sent, whether it arrived, and link taps. */

export type EmailKind = "welcome" | "waitlist" | "invite" | "reminder" | "features" | "news";
export type EmailStatus = "sending" | "sent" | "delivered" | "delayed" | "bounced" | "complained" | "failed";

export interface EmailLogRow {
  id: string;
  kind: EmailKind;
  subject: string;
  news_id: string | null;
  to_email: string;
  first_name: string | null;
  status: EmailStatus;
  clicked_at: string | null;
  click_count: number;
  sent_at: string;
  from_records: boolean;
}

export const KIND_LABEL: Record<EmailKind, string> = {
  welcome: "Welcome",
  waitlist: "Waiting list",
  invite: "Invitation",
  reminder: "Invitation reminder",
  features: "Things you might have missed",
  news: "News",
};

const ago = (days: number, hours = 0) => new Date(Date.now() - days * 86_400_000 - hours * 3_600_000).toISOString();
const demoRow = (
  id: string,
  kind: EmailKind,
  first: string,
  email: string,
  days: number,
  status: EmailStatus,
  clicked: boolean,
  subject = "",
): EmailLogRow => ({
  id,
  kind,
  subject: subject || KIND_LABEL[kind],
  news_id: kind === "news" ? "demo-news" : null,
  to_email: email,
  first_name: first,
  status,
  clicked_at: clicked ? ago(days, -2) : null,
  click_count: clicked ? 1 : 0,
  sent_at: ago(days),
  from_records: false,
});
const DEMO_ROWS: EmailLogRow[] = [
  demoRow("d1", "news", "Emily", "emily@example.com", 1, "delivered", true, "New in Hatch & Bloom: recipes for the two-week wait"),
  demoRow("d2", "news", "Matthew", "matthew@example.com", 1, "delivered", false, "New in Hatch & Bloom: recipes for the two-week wait"),
  demoRow("d3", "news", "Priya", "priya@example.com", 1, "bounced", false, "New in Hatch & Bloom: recipes for the two-week wait"),
  demoRow("d4", "welcome", "Priya", "priya@example.com", 3, "delivered", true),
  demoRow("d5", "reminder", "Dan", "dan@example.com", 4, "delivered", false),
  demoRow("d6", "invite", "Dan", "dan@example.com", 9, "delivered", true),
  demoRow("d7", "invite", "Priya", "priya@example.com", 6, "delivered", true),
  demoRow("d8", "waitlist", "Priya", "priya@example.com", 12, "sent", false),
  demoRow("d9", "welcome", "Emily", "emily@example.com", 14, "delivered", true),
];

export async function listEmailLog(): Promise<EmailLogRow[] | null> {
  if (DEMO) return DEMO_ROWS;
  const { data, error } = await supabase
    .from("email_log")
    .select("id,kind,subject,news_id,to_email,first_name,status,clicked_at,click_count,sent_at,from_records")
    .order("sent_at", { ascending: false })
    .limit(3000);
  return error ? null : (data as EmailLogRow[]);
}

/** Asks the email service to check for delivery updates now (it also does this every 10 minutes). */
export async function refreshEmailStatuses(): Promise<void> {
  if (DEMO) return;
  await supabase.functions.invoke("tester-email", { body: { kind: "history" } }).catch(() => undefined);
}
