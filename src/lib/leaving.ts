import { DEMO } from "./demo";
import { supabase } from "./sync";

/** Optional reasons someone gives when deleting their account. Anonymous: no name, email or id. */
export const LEAVING_OPTIONS = [
  { id: "finished", label: "I've finished treatment" },
  { id: "break", label: "I'm taking a break from treatment" },
  { id: "too_hard", label: "It's too hard to look at right now" },
  { id: "not_needed", label: "I don't need it any more" },
  { id: "missing", label: "It didn't have what I needed" },
  { id: "confusing", label: "It was confusing or hard to use" },
  { id: "bugs", label: "Something wasn't working properly" },
  { id: "other_app", label: "I'm using a different app" },
  { id: "privacy", label: "I'm worried about my privacy" },
  { id: "trying", label: "I was just trying it out" },
  { id: "new_account", label: "I'm starting a new account" },
  { id: "other", label: "Something else" },
] as const;
export type LeavingId = (typeof LEAVING_OPTIONS)[number]["id"];
export const LEAVING_LABEL = Object.fromEntries(LEAVING_OPTIONS.map((o) => [o.id, o.label])) as Record<LeavingId, string>;

export interface LeavingRow {
  id: string;
  reasons: LeavingId[];
  other: string | null;
  role: "owner" | "supporter" | null;
  created_at: string;
}

/** Sent just before the account is deleted. Never blocks deleting: errors are ignored. */
export async function sendLeavingReasons(reasons: LeavingId[], other: string, role: "owner" | "supporter"): Promise<void> {
  const text = reasons.includes("other") ? other.trim().slice(0, 500) : "";
  if (!reasons.length && !text) return;
  if (DEMO) return;
  try {
    await supabase.from("leaving_reasons").insert({ reasons, other: text || null, role });
  } catch {
    // never stop someone leaving
  }
}

const ago = (d: number) => new Date(Date.now() - d * 86400000).toISOString();
const DEMO_ROWS: LeavingRow[] = [
  { id: "d1", reasons: ["finished"], other: null, role: "owner", created_at: ago(1) },
  { id: "d2", reasons: ["confusing", "bugs"], other: null, role: "owner", created_at: ago(3) },
  { id: "d3", reasons: ["other"], other: "My partner and I share one account now.", role: "supporter", created_at: ago(6) },
  { id: "d4", reasons: ["break", "too_hard"], other: null, role: "owner", created_at: ago(9) },
];

export async function listLeavingReasons(): Promise<LeavingRow[] | null> {
  if (DEMO) return DEMO_ROWS;
  const { data, error } = await supabase
    .from("leaving_reasons")
    .select("id,reasons,other,role,created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  return error ? null : (data as LeavingRow[]);
}

export async function deleteLeavingReason(id: string): Promise<boolean> {
  if (DEMO) return true;
  const { error } = await supabase.from("leaving_reasons").delete().eq("id", id);
  return !error;
}
