import { NATIVE } from "./native";
import { useSyncExternalStore } from "react";
import { createClient, type RealtimeChannel, type Session } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabaseConfig";
import { MARKETING_WORDING } from "./marketingWording";
import { newPasswordProblem } from "./passwordCheck";
import { demoPartner } from "./demo";

/**
 * Accounts, partner linking and online sync.
 *
 * The app keeps saving everything to localStorage exactly as before. This module
 * watches writes to "ivf-*" keys and copies them to Supabase, and copies changes
 * made on the other phone back into localStorage.
 *
 * - Someone going through treatment ("owner") syncs all of their keys.
 * - A linked partner's phone mirrors the owner's data, but only the sections the
 *   owner has shared (plus the support note, which is always shared). Their own
 *   earlier local data is put aside and restored if they unlink.
 */

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: "sb-ivf-auth" },
});

export type SectionId =
  | "journey"
  | "countdown"
  | "appointments"
  | "medication"
  | "cycle"
  | "results"
  | "embryos"
  | "expenses"
  | "recipes";

export const SHARE_SECTIONS: { id: SectionId; label: string; detail: string }[] = [
  { id: "journey", label: "Your journey", detail: "Stage, cycle day and checklist" },
  { id: "countdown", label: "Countdown", detail: "Transfer and test dates" },
  { id: "appointments", label: "Appointments", detail: "Clinic visits and scans" },
  { id: "medication", label: "Medication", detail: "Schedule and doses taken" },
  { id: "cycle", label: "Calendar & symptoms", detail: "Daily logs, period and symptoms" },
  { id: "results", label: "Results", detail: "Blood, scan and test results" },
  { id: "embryos", label: "Embryo bank", detail: "Embryo details and status" },
  { id: "expenses", label: "Expenses", detail: "Treatment costs and payments" },
  { id: "recipes", label: "Saved recipes", detail: "Recipes you've saved" },
];

export const DEFAULT_SHARED: SectionId[] = ["journey", "countdown", "appointments", "medication", "recipes"];

/** Must match public.key_section() in supabase/schema.sql. */
export function keySection(key: string): SectionId | "notes" | "private" {
  switch (key) {
    case "ivf-appointments":
    case "ivf-clinic-questions":
    case "ivf-procedure-checks":
      return "appointments";
    case "ivf-medications":
    case "ivf-dose-history":
    case "ivf-injection-sites":
    case "ivf-trigger":
    case "ivf-med-delivery":
      return "medication";
    case "ivf-key-date":
    case "ivf-test-date":
    case "ivf-test-result":
      return "countdown";
    case "ivf-cycle-logs":
    case "ivf-period-ranges":
    case "ivf-symptom-logs":
    case "ivf-recovery":
      return "cycle";
    case "ivf-results":
    case "ivf-hcg-readings":
      return "results";
    case "ivf-embryo-bank":
    case "ivf-embryo-updates":
      return "embryos";
    case "ivf-expenses":
      return "expenses";
    case "ivf-profile":
    case "ivf-stage-checklist":
      return "journey";
    case "ivf-saved-recipes":
      return "recipes";
    case "ivf-partner-note":
    case "ivf-partner-note-date":
    case "ivf-partner-jobs":
    case "ivf-clinic-contacts":
    case "ivf-shopping-list":
    case "ivf-clinic-bag":
    case "ivf-test-day-plan":
    case "ivf-meal-plan":
    case "ivf-needs-today":
    case "ivf-thinking-of-you":
    case "ivf-attending":
    case "ivf-timeline":
      return "notes";
    default:
      return "private";
  }
}

const KEY_PATTERN = /^ivf-[a-z0-9-]+$/;
// Names used for window events, never stored.
const EVENT_NAMES = new Set(["ivf-appointments-updated", "ivf-dose-history-updated", "ivf-expenses-updated"]);
const PENDING_KEY = "sync:pending";
const STASH_KEY = "sync:own-data";
const CHANGED_EVENT = "ivf-sync-changed";

export interface Link {
  id: string;
  owner_id: string;
  partner_id: string;
  status: "pending" | "accepted";
  created_at: string;
  name: string; // the other person's name
}

export interface SyncState {
  ready: boolean;
  session: Session | null;
  myName: string;
  /** Link where I'm the partner (I joined someone), if any. */
  joined: Link | null;
  /** Links where I'm the owner: pending requests and accepted partners. */
  partners: Link[];
  /** Sections the owner shares (mine if owner, theirs if I'm a partner). */
  sections: SectionId[];
  inviteCode: string | null;
  inviteExpires: string | null;
  status: "idle" | "syncing" | "offline" | "error";
  lastSynced: string | null;
}

let state: SyncState = {
  ready: false,
  session: null,
  myName: "",
  joined: null,
  partners: [],
  sections: [],
  inviteCode: null,
  inviteExpires: null,
  status: "idle",
  lastSynced: null,
};
const listeners = new Set<() => void>();

function setState(patch: Partial<SyncState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
export function getSyncState() {
  return state;
}
export function subscribeSync(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** True when this phone is showing a partner's shared data (link accepted). */
export function isPartnerMode(s: SyncState = state) {
  return !!s.session && s.joined?.status === "accepted";
}

/** Whether a section should be shown on this phone. Owners see everything. */
export function canSee(section: SectionId, s: SyncState = state) {
  return !isPartnerMode(s) || s.sections.includes(section);
}

function myId() {
  return state.session?.user.id ?? null;
}
/** Whose data this phone mirrors. */
function dataOwnerId() {
  if (!state.session) return null;
  return isPartnerMode() ? state.joined!.owner_id : state.session.user.id;
}
function isSyncedKey(key: string) {
  if (!KEY_PATTERN.test(key) || EVENT_NAMES.has(key) || key.endsWith("-updated")) return false;
  if (!dataOwnerId()) return false;
  if (!isPartnerMode()) return true;
  const section = keySection(key);
  return section === "notes" || (section !== "private" && state.sections.includes(section));
}

/**
 * Whose data this phone has downloaded at least once since logging in or
 * switching to a partner's view. Nothing is sent until then, so a page saving
 * an empty default before the real data arrives can't overwrite it online.
 */
let pulledFor: string | null = null;

/** Partners can read the owner's journey but not change it (enforced in the database too). */
function canPushKey(key: string) {
  return (
    isSyncedKey(key) &&
    pulledFor !== null &&
    pulledFor === dataOwnerId() &&
    !(isPartnerMode() && keySection(key) === "journey")
  );
}

// ---------- localStorage hooks ----------

const rawSet = Storage.prototype.setItem;
const rawRemove = Storage.prototype.removeItem;
let applyingRemote = false;

function readPending(): string[] {
  try {
    return JSON.parse(localStorage.getItem(PENDING_KEY) || "[]");
  } catch {
    return [];
  }
}
function writePending(keys: string[]) {
  rawSet.call(localStorage, PENDING_KEY, JSON.stringify([...new Set(keys)]));
}

let pushTimer: number | undefined;
function queuePush(key: string) {
  writePending([...readPending(), key]);
  window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => void pushPending(), 700);
}

function installStorageHooks() {
  Storage.prototype.setItem = function (key: string, value: string) {
    const watched = this === localStorage && !applyingRemote && canPushKey(key);
    // Pages often re-save data that hasn't changed when they open. Only send real
    // changes, so a phone with an older copy can't quietly undo another phone's edit.
    const unchanged = watched && canonical(this.getItem(key)) === canonical(value);
    rawSet.call(this, key, value);
    if (watched && !unchanged) queuePush(key);
  };
  Storage.prototype.removeItem = function (key: string) {
    const watched = this === localStorage && !applyingRemote && canPushKey(key) && this.getItem(key) !== null;
    rawRemove.call(this, key);
    if (watched) queuePush(key);
  };
}

function encode(raw: string | null): unknown {
  if (raw === null) return null;
  try {
    return { json: JSON.parse(raw) };
  } catch {
    return { text: raw };
  }
}
function decode(data: unknown): string | null {
  if (data === null || data === undefined || typeof data !== "object") return null;
  const d = data as { json?: unknown; text?: string };
  if ("text" in d && typeof d.text === "string") return d.text;
  if ("json" in d) return JSON.stringify(d.json);
  return null;
}

async function pushPending() {
  const owner = dataOwnerId();
  if (!owner) return;
  const keys = readPending().filter(canPushKey);
  if (!keys.length) {
    writePending([]);
    return;
  }
  setState({ status: "syncing" });
  const rows = keys.map((key) => ({ owner_id: owner, key, data: encode(localStorage.getItem(key)) }));
  const { error } = await supabase.from("user_data").upsert(rows);
  if (error) {
    setState({ status: navigator.onLine ? "error" : "offline" });
    return;
  }
  writePending(readPending().filter((k) => !keys.includes(k)));
  setState({ status: "idle", lastSynced: new Date().toISOString() });
}

// ---------- pulling ----------

let remountTimer: number | undefined;
function announceChanges() {
  // Tell open screens to re-read. Wait if someone is typing so nothing is lost.
  const fire = () => {
    const el = document.activeElement as HTMLElement | null;
    if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) {
      remountTimer = window.setTimeout(fire, 1500);
      return;
    }
    EVENT_NAMES.forEach((name) => window.dispatchEvent(new Event(name)));
    window.dispatchEvent(new Event(CHANGED_EVENT));
  };
  window.clearTimeout(remountTimer);
  fire();
}
export function onRemoteChange(listener: () => void) {
  window.addEventListener(CHANGED_EVENT, listener);
  return () => window.removeEventListener(CHANGED_EVENT, listener);
}

/**
 * The database stores JSON with its keys in its own order, so compare contents
 * rather than text. Otherwise a list saved in a different order looks "changed",
 * the page reloads, saves again, and loops.
 */
function canonical(raw: string | null): string | null {
  if (raw === null) return null;
  const sortKeys = (v: unknown): unknown =>
    Array.isArray(v)
      ? v.map(sortKeys)
      : v && typeof v === "object"
        ? Object.fromEntries(
            Object.keys(v as Record<string, unknown>)
              .sort()
              .map((k) => [k, sortKeys((v as Record<string, unknown>)[k])]),
          )
        : v;
  try {
    return JSON.stringify(sortKeys(JSON.parse(raw)));
  } catch {
    return raw;
  }
}

function applyRemote(key: string, data: unknown) {
  if (!isSyncedKey(key) || readPending().includes(key)) return false;
  const value = decode(data);
  if (canonical(localStorage.getItem(key)) === canonical(value)) return false;
  applyingRemote = true;
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } finally {
    applyingRemote = false;
  }
  return true;
}

async function pull() {
  const owner = dataOwnerId();
  if (!owner) return;
  setState({ status: "syncing" });
  const { data, error } = await supabase.from("user_data").select("key,data").eq("owner_id", owner);
  if (error || !data) {
    setState({ status: navigator.onLine ? "error" : "offline" });
    return;
  }
  let changed = false;
  const remoteKeys = new Set<string>();
  for (const row of data) {
    remoteKeys.add(row.key);
    if (applyRemote(row.key, row.data)) changed = true;
  }
  pulledFor = owner;
  if (!isPartnerMode()) {
    // Owner: anything saved on this phone but not online yet gets uploaded.
    const missing: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (isSyncedKey(k) && !remoteKeys.has(k)) missing.push(k);
    }
    if (missing.length) writePending([...readPending(), ...missing]);
  } else {
    // Partner: drop anything no longer shared, and keys the owner has removed.
    const pending = readPending();
    for (const k of allIvfKeys()) {
      if (pending.includes(k) && isSyncedKey(k)) continue;
      if (!remoteKeys.has(k) || !isSyncedKey(k)) {
        applyingRemote = true;
        localStorage.removeItem(k);
        applyingRemote = false;
        changed = true;
      }
    }
  }
  await pushPending();
  setState({ status: "idle", lastSynced: new Date().toISOString() });
  if (changed) announceChanges();
}

function allIvfKeys() {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (KEY_PATTERN.test(k)) keys.push(k);
  }
  return keys;
}

// ---------- partner mode: put own data aside / bring it back ----------

function stashOwnData() {
  if (localStorage.getItem(STASH_KEY)) return;
  const saved: Record<string, string> = {};
  applyingRemote = true;
  for (const k of allIvfKeys()) {
    saved[k] = localStorage.getItem(k)!;
    localStorage.removeItem(k);
  }
  applyingRemote = false;
  rawSet.call(localStorage, STASH_KEY, JSON.stringify(saved));
  writePending([]);
}
function restoreOwnData() {
  const raw = localStorage.getItem(STASH_KEY);
  applyingRemote = true;
  for (const k of allIvfKeys()) localStorage.removeItem(k);
  if (raw) {
    try {
      const saved = JSON.parse(raw) as Record<string, string>;
      Object.entries(saved).forEach(([k, v]) => localStorage.setItem(k, v));
    } catch {
      // ignore a damaged backup
    }
  }
  applyingRemote = false;
  rawRemove.call(localStorage, STASH_KEY);
  writePending([]);
}

// ---------- links and sharing ----------

async function loadLinks() {
  const me = myId();
  if (!me) return;
  const [{ data: links }, { data: profiles }, { data: invite }] = await Promise.all([
    supabase.from("partner_links").select("id,owner_id,partner_id,status,created_at"),
    supabase.from("profiles").select("id,display_name"),
    supabase.from("invite_codes").select("code,expires_at").eq("owner_id", me).maybeSingle(),
  ]);
  const names = new Map((profiles ?? []).map((p) => [p.id, p.display_name as string]));
  const all = (links ?? []).map((l) => ({
    ...l,
    name: names.get(l.owner_id === me ? l.partner_id : l.owner_id) || "Your partner",
  })) as Link[];
  const joined = all.find((l) => l.partner_id === me) ?? null;
  const partners = all.filter((l) => l.owner_id === me);
  const sharingOwner = joined?.status === "accepted" ? joined.owner_id : me;
  const { data: share } = await supabase
    .from("share_settings")
    .select("sections")
    .eq("owner_id", sharingOwner)
    .maybeSingle();

  const wasPartner = isPartnerMode();
  const prevSections = state.sections.join();
  const valid = invite && new Date(invite.expires_at) > new Date();
  setState({
    myName: names.get(me) || "",
    joined,
    partners,
    sections: ((share?.sections as SectionId[]) ?? []).filter((s) => SHARE_SECTIONS.some((x) => x.id === s)),
    inviteCode: valid ? invite.code : null,
    inviteExpires: valid ? invite.expires_at : null,
  });
  const nowPartner = isPartnerMode();
  if (nowPartner && !wasPartner) stashOwnData();
  if (!nowPartner && wasPartner) {
    restoreOwnData();
    announceChanges();
  }
  if (nowPartner !== wasPartner || state.sections.join() !== prevSections) {
    resubscribe();
    await pull();
    announceChanges();
  }
}

let channel: RealtimeChannel | null = null;
function resubscribe() {
  if (channel) void supabase.removeChannel(channel);
  channel = null;
  const owner = dataOwnerId();
  const me = myId();
  if (!owner || !me) return;
  channel = supabase
    .channel(`sync-${me}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "user_data", filter: `owner_id=eq.${owner}` }, (p) => {
      const row = (p.new && "key" in p.new ? p.new : p.old) as { key?: string; data?: unknown };
      if (!row?.key) return;
      if (applyRemote(row.key, p.eventType === "DELETE" ? null : row.data)) announceChanges();
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "partner_links" }, () => void loadLinks())
    .on("postgres_changes", { event: "*", schema: "public", table: "share_settings" }, () => void loadLinks())
    .subscribe();
}

// ---------- public actions ----------

function friendly(message: string) {
  if (/SIGNUP_CODE_INVALID|database error saving new user/i.test(message))
    return "That code didn't work. Please check it with the person who gave it to you.";
  if (/invalid login credentials/i.test(message)) return "That email and password don't match. Please try again.";
  if (/already registered|already exists/i.test(message)) return "There's already an account with that email. Try logging in instead.";
  if (/password should be at least|at least \d+ characters/i.test(message)) return "Please use at least 10 characters.";
  if (/password should contain/i.test(message)) return "Please use a mix of letters and numbers.";
  if (/pwned|leaked|breach/i.test(message)) return "This password has appeared in a data breach somewhere else. Please choose a different one.";
  if (/valid email|invalid email/i.test(message)) return "Please check your email address.";
  if (/fetch|network/i.test(message)) return "You seem to be offline. Please try again when you're connected.";
  if (/token has expired|invalid.*token|otp.*(expired|invalid)/i.test(message)) return "That code isn't right or has expired. Please check it, or send a new one.";
  if (/rate limit|too many/i.test(message)) return "Too many emails have been sent just now. Please wait a little while and try again.";
  if (/only request this after (\d+) seconds?/i.test(message)) return `Please wait ${message.match(/after (\d+) seconds?/i)![1]} seconds before asking for another code.`;
  if (/should be different/i.test(message)) return "Please choose a password you haven't used before.";
  return message;
}

export async function signUp(name: string, email: string, password: string, accessCode: string, marketing = false) {
  const problem = await newPasswordProblem(password);
  if (problem) return problem;
  const { error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    // Records when they agreed to the privacy policy and health-data consent.
    // access_code: the tester code (or a partner code) needed to join before launch.
    // marketing_opt_in: the separate, optional box for news emails, with the exact wording shown.
    options: {
      data: {
        display_name: name.trim(),
        consented_at: new Date().toISOString(),
        access_code: accessCode.trim(),
        marketing_opt_in: marketing,
        marketing_wording: marketing ? MARKETING_WORDING : "",
      },
    },
  });
  return error ? friendly(error.message) : null;
}

/** Emails a 6-digit code for resetting a forgotten password. */
export async function sendResetCode(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
  return error ? friendly(error.message) : null;
}

/** Checks the emailed code, logs in and sets the new password. */
export async function resetWithCode(email: string, code: string, password: string) {
  const problem = await newPasswordProblem(password);
  if (problem) return problem;
  const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.replace(/\s/g, ""), type: "recovery" });
  if (error) return friendly(error.message);
  const { error: updateError } = await supabase.auth.updateUser({ password });
  return updateError ? friendly(updateError.message) : null;
}

export async function changePassword(password: string) {
  const problem = await newPasswordProblem(password);
  if (problem) return problem;
  const { error } = await supabase.auth.updateUser({ password });
  return error ? friendly(error.message) : null;
}

export async function logIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  return error ? friendly(error.message) : null;
}

/**
 * Logs out and removes this account's information from the phone (it's all
 * backed up online and comes back on the next log in), so nobody else who logs
 * in on this phone can see it or have it copied into their account.
 * Returns a message instead if some changes haven't reached the server yet.
 */
export async function logOut(): Promise<string | null> {
  await pushPending();
  if (readPending().filter(canPushKey).length) {
    return "Some of your changes haven't saved online yet. Please connect to the internet, then log out.";
  }
  // Stop reminders reaching this phone for the account that's logging out.
  if (NATIVE) await import("./nativePush").then((n) => n.nativeTurnOff()).catch(() => {});
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      await sub.unsubscribe();
    }
  } catch {
    // reminders not set up on this phone
  }
  await clearPhoneAndSignOut();
  return null;
}

async function clearPhoneAndSignOut() {
  // Remove saved information without telling the server (rawRemove), so nothing online is deleted.
  for (const k of allIvfKeys()) rawRemove.call(localStorage, k);
  rawRemove.call(localStorage, STASH_KEY);
  rawRemove.call(localStorage, PENDING_KEY);
  await supabase.auth.signOut().catch(() => {});
  window.location.hash = "#/home"; // next log in starts on the home page
  announceChanges();
}

/** Everything saved to this account, as a JSON file (UK GDPR "right of access"). */
export async function downloadMyData(): Promise<string | null> {
  const me = myId();
  if (!me) return "Please log in first.";
  await pushPending();
  const [{ data: forumProfile }, { data: forumPosts }, { data: forumReplies }] = await Promise.all([
    supabase.from("forum_profiles").select("nickname,role,created_at").eq("user_id", me).maybeSingle(),
    supabase.from("forum_posts").select("topic,title,body,created_at,photo_path,photo_status").eq("author_id", me),
    supabase.from("forum_replies").select("post_id,body,created_at").eq("author_id", me),
  ]);
  const { data: feedback } = await supabase.from("feedback").select("kind,topic,answers,created_at").eq("user_id", me);
  const [{ data: rows, error }, { data: profile }, { data: links }, { data: share }] = await Promise.all([
    supabase.from("user_data").select("key,data,updated_at").eq("owner_id", me),
    supabase.from("profiles").select("display_name,created_at").eq("id", me).maybeSingle(),
    supabase.from("partner_links").select("owner_id,partner_id,status,created_at"),
    supabase.from("share_settings").select("sections,updated_at").eq("owner_id", me).maybeSingle(),
  ]);
  if (error) return friendly(error.message);
  // Separate query, so the download still works if this isn't set up yet.
  const { data: marketing } = await supabase.from("profiles").select("marketing_opt_in,marketing_updated_at").eq("id", me).maybeSingle();
  const saved: Record<string, unknown> = {};
  for (const r of rows ?? []) {
    const raw = decode(r.data);
    try {
      saved[r.key] = raw === null ? null : JSON.parse(raw);
    } catch {
      saved[r.key] = raw;
    }
  }
  const file = {
    app: "Hatch & Bloom",
    exportedAt: new Date().toISOString(),
    account: { email: state.session?.user.email, name: profile?.display_name ?? "", createdAt: profile?.created_at },
    emailsFromUs: {
      newsAndTips: marketing?.marketing_opt_in ?? false,
      lastChanged: marketing?.marketing_updated_at ?? null,
    },
    sharing: {
      sectionsYouShare: share?.sections ?? [],
      links: (links ?? []).map((l) => ({
        role: l.owner_id === me ? "you share with them" : "they share with you",
        status: l.status,
        since: l.created_at,
      })),
    },
    savedInformation: saved,
    communityForum: forumProfile
      ? { nickname: forumProfile.nickname, role: forumProfile.role, joined: forumProfile.created_at, posts: forumPosts ?? [], replies: forumReplies ?? [] }
      : null,
    feedbackYouSent: feedback ?? [],
  };
  const name = `hatch-and-bloom-my-data-${new Date().toISOString().slice(0, 10)}.json`;
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
  try {
    const shareFile = new File([blob], name, { type: "application/json" });
    if (navigator.canShare?.({ files: [shareFile] })) {
      await navigator.share({ files: [shareFile], title: "My Hatch & Bloom data" });
      return null;
    }
  } catch (err) {
    if ((err as Error)?.name === "AbortError") return null;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return null;
}

/** Permanently deletes this account and everything saved to it, then logs out. */
export async function deleteMyAccount(): Promise<string | null> {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    await sub?.unsubscribe();
  } catch {
    // reminders not set up on this phone
  }
  // Forum photos are files, not table rows, so they're removed separately first.
  await import("./forum").then((f) => f.deleteAllMyPhotos()).catch(() => {});
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return friendly(error.message);
  writePending([]);
  await clearPhoneAndSignOut();
  return null;
}

export async function makeInviteCode() {
  const { data, error } = await supabase.rpc("create_invite_code");
  if (error) return { error: friendly(error.message) };
  await loadLinks();
  return { code: data as string };
}

export async function joinWithCode(code: string) {
  const { data, error } = await supabase.rpc("request_link", { invite: code });
  if (error) return { error: friendly(error.message) };
  await loadLinks();
  return { name: (data as string) || "your partner" };
}

export async function acceptRequest(link: Link, sections: SectionId[]) {
  const me = myId()!;
  const { error: e1 } = await supabase.from("share_settings").upsert({ owner_id: me, sections });
  if (e1) return friendly(e1.message);
  const { error } = await supabase.from("partner_links").update({ status: "accepted" }).eq("id", link.id);
  if (error) return friendly(error.message);
  await loadLinks();
  return null;
}

export async function removeLink(link: Link) {
  const { error } = await supabase.from("partner_links").delete().eq("id", link.id);
  if (error) return friendly(error.message);
  await loadLinks();
  return null;
}

export async function setSharedSections(sections: SectionId[]) {
  const me = myId();
  if (!me) return "Please log in first.";
  setState({ sections });
  const { error } = await supabase.from("share_settings").upsert({ owner_id: me, sections });
  if (error) {
    await loadLinks();
    return friendly(error.message);
  }
  return null;
}

/** Saves one of this person's own settings to their own account, even while viewing a partner's data. */
export async function saveOwnSetting(key: string): Promise<boolean> {
  const me = state.session?.user.id;
  if (!me) return false;
  const { error } = await supabase.from("user_data").upsert({ owner_id: me, key, data: encode(localStorage.getItem(key)) });
  return !error;
}

export function refreshSync() {
  void loadLinks().then(pull);
}

// ---------- start ----------

let started = false;
export function startSync() {
  if (started) return;
  started = true;
  installStorageHooks();
  // Never leave the app on a blank screen if the login check is slow.
  window.setTimeout(() => {
    if (!state.ready) setState({ ready: true });
  }, 4000);

  supabase.auth.onAuthStateChange((event, session) => {
    const changedUser = session?.user.id !== state.session?.user.id;
    setState({ session, ready: true });
    if (!session) {
      if (channel) void supabase.removeChannel(channel);
      channel = null;
      setState({ joined: null, partners: [], sections: [], inviteCode: null, myName: "" });
      return;
    }
    if (changedUser || event === "SIGNED_IN") {
      // Run outside the auth callback, as Supabase recommends.
      window.setTimeout(() => {
        void loadLinks().then(() => {
          resubscribe();
          return pull();
        });
      }, 0);
    }
  });

  const refresh = () => {
    if (state.session && document.visibilityState === "visible") refreshSync();
  };
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("online", refresh);
  window.setInterval(refresh, 60_000);
}

/** React hook: the current account, link and sharing state. */
/** The other linked person's first name: who you share with, or whose app you're viewing. */
export function otherPersonName(s: SyncState = state): string {
  if (isPartnerMode(s)) return s.joined?.name || "";
  return s.partners.find((l) => l.status === "accepted")?.name || demoPartner();
}

/** Their name if linked, otherwise a neutral fallback (they may be a partner, friend or relative). */
export function useOtherName(fallback = "your supporter"): string {
  const s = useSync();
  return otherPersonName(s) || fallback;
}

export function useSync() {
  return useSyncExternalStore(subscribeSync, getSyncState);
}

/** Whether this person has chosen to get news and tips emails. Null if unknown. */
export async function getMarketingOptIn(): Promise<boolean | null> {
  const me = myId();
  if (!me) return null;
  const { data, error } = await supabase.from("profiles").select("marketing_opt_in").eq("id", me).maybeSingle();
  if (error || !data) return null;
  return !!data.marketing_opt_in;
}

/** Turns news and tips emails on or off, and keeps a record of the choice. */
export async function setMarketingOptIn(on: boolean, wording = MARKETING_WORDING): Promise<string | null> {
  const { error } = await supabase.rpc("set_marketing_opt_in", { p_opt_in: on, p_wording: wording });
  return error ? friendly(error.message) : null;
}

/** When the news emails box first appeared at sign-up. Accounts made before this are asked once in the app. */
const MARKETING_BOX_LIVE = "2026-12-16T18:30:00Z";

/** True when this person had an account before the news emails box, and hasn't answered yet. */
export async function needsMarketingQuestion(): Promise<boolean> {
  const me = myId();
  if (!me) return false;
  const [{ data: profile }, { data: log, error }] = await Promise.all([
    supabase.from("profiles").select("created_at,display_name").eq("id", me).maybeSingle(),
    supabase.from("marketing_consent_log").select("id").eq("user_id", me).limit(1),
  ]);
  if (!profile || error) return false;
  if (String(profile.display_name ?? "").trim().toLowerCase() === "tester") return false;
  return profile.created_at < MARKETING_BOX_LIVE && (log ?? []).length === 0;
}
