import { DEMO } from "./demo";
import { getSyncState, supabase } from "./sync";

export type TopicId = "starting-out" | "stims" | "transfer-tww" | "results" | "self-care" | "partners";
export type ForumRole = "treatment" | "supporter";

export const TOPICS: { id: TopicId; title: string; blurb: string; emoji: string }[] = [
  { id: "starting-out", title: "Starting out", blurb: "First appointments, tests and what to expect", emoji: "🌱" },
  { id: "stims", title: "Stims and egg collection", blurb: "Injections, scans, side effects and collection day", emoji: "💉" },
  { id: "transfer-tww", title: "Transfer and the two-week wait", blurb: "Transfer day, the wait, and getting through it", emoji: "⏳" },
  { id: "results", title: "Results and next steps", blurb: "Test day, good news, hard news and what comes next", emoji: "🌈" },
  { id: "self-care", title: "Looking after yourself", blurb: "Feelings, rest, food, work and relationships", emoji: "🫶" },
  { id: "partners", title: "Partners and supporters", blurb: "Just for partners and supporters, a space to be honest", emoji: "💛" },
];

export const GUIDELINES = [
  "Be kind. Everyone here is going through something hard.",
  "Share experiences, not medical advice. Always check with your clinic.",
  "Keep it anonymous: no full names, clinic staff names or photos of people.",
  "Respect every path, outcome and decision.",
  "No selling, swapping or asking to buy medicines (including leftover fertility medicines), eggs, sperm, embryos or surrogacy. Accounts that do will be removed from the community.",
  "No adverts or asking for money.",
  "Report anything that worries you. Posts that break these guidelines may be removed.",
];

export interface ForumProfile {
  user_id: string;
  nickname: string;
  role: ForumRole;
  banned: boolean;
}
export interface ForumPost {
  id: string;
  topic: TopicId;
  author_id: string;
  title: string;
  body: string;
  hidden: boolean;
  reply_count: number;
  love_count: number;
  created_at: string;
  last_activity_at: string;
}
export interface ForumReply {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  hidden: boolean;
  created_at: string;
}
export interface ForumReport {
  id: string;
  post_id: string | null;
  reply_id: string | null;
  reason: string;
  created_at: string;
}

const me = () => (DEMO ? "demo-me" : getSyncState().session?.user.id ?? "");

function friendly(message: string) {
  if (/duplicate key.*nickname|forum_profiles_nickname/i.test(message)) return "That nickname is taken. Please try another.";
  if (/check constraint.*nickname/i.test(message)) return "Nicknames need 2 to 24 characters.";
  if (/check constraint.*title/i.test(message)) return "Please give your post a title of at least 3 characters.";
  if (/fetch|network/i.test(message)) return "You seem to be offline. Please try again when you're connected.";
  return message;
}

// ---------- preview (demo) data ----------

const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
const demo = {
  profile: null as ForumProfile | null,
  names: new Map<string, string>([
    ["u1", "HopefulHeart"],
    ["u2", "SunnyDays"],
    ["u3", "QuietStrength"],
    ["u4", "PartnerTom"],
  ]),
  posts: [
    { id: "d1", topic: "stims", author_id: "u1", title: "Day 6 of stims and so bloated", body: "Is anyone else feeling like a balloon? Any tips that actually helped you?", hidden: false, reply_count: 2, love_count: 5, created_at: hoursAgo(5), last_activity_at: hoursAgo(1) },
    { id: "d2", topic: "transfer-tww", author_id: "u2", title: "How are you all getting through the 2WW?", body: "Day 4 post transfer. Trying to stay busy but my mind keeps wandering. What's helping you?", hidden: false, reply_count: 1, love_count: 8, created_at: hoursAgo(20), last_activity_at: hoursAgo(3) },
    { id: "d3", topic: "self-care", author_id: "u3", title: "Telling work about treatment", body: "Did you tell your manager? I'm worried about all the appointments.", hidden: false, reply_count: 0, love_count: 2, created_at: hoursAgo(30), last_activity_at: hoursAgo(30) },
    { id: "d4", topic: "partners", author_id: "u4", title: "Feeling a bit helpless", body: "My wife is doing all the hard parts. How do other partners help day to day?", hidden: false, reply_count: 0, love_count: 3, created_at: hoursAgo(8), last_activity_at: hoursAgo(8) },
  ] as ForumPost[],
  replies: [
    { id: "r1", post_id: "d1", author_id: "u2", body: "Lots of water and loose clothes! It eased a bit after collection for me.", hidden: false, created_at: hoursAgo(3) },
    { id: "r2", post_id: "d1", author_id: "u3", body: "Hot water bottle on the back was a lifesaver. Sending love 💛", hidden: false, created_at: hoursAgo(1) },
    { id: "r3", post_id: "d2", author_id: "u1", body: "Puzzles and box sets! And no googling symptoms.", hidden: false, created_at: hoursAgo(3) },
  ] as ForumReply[],
  loved: new Set<string>(),
  reports: [
    { id: "rp1", post_id: null, reply_id: "r4", reason: "Selling or buying medicines", created_at: hoursAgo(2) },
    { id: "rp2", post_id: "d5", reply_id: null, reason: "Automatic check: may be buying, selling or swapping medicines or fertility services", created_at: hoursAgo(4) },
  ] as ForumReport[],
  hiddenPosts: [
    { id: "d5", topic: "stims", author_id: "u5", title: "Spare Menopur", body: "Finished my cycle and have 4 vials left. £40 each, can post.", hidden: true, reply_count: 0, love_count: 0, created_at: hoursAgo(4), last_activity_at: hoursAgo(4) },
  ] as ForumPost[],
  hiddenReplies: [
    { id: "r4", post_id: "d1", author_id: "u6", body: "I've got leftover Gonal-f if anyone wants to buy it, message me", hidden: false, created_at: hoursAgo(2) },
  ] as ForumReply[],
  paused: false,
  mods: [{ user_id: "demo-me", nickname: "" }, { user_id: "u3", nickname: "QuietStrength" }],
  banned: new Set<string>(["u7"]),
};
demo.names.set("u5", "QuickSale22");
demo.names.set("u6", "Helper_88");
demo.names.set("u7", "MedsUK");

// ---------- API ----------

export async function hasForumAccess(): Promise<boolean> {
  if (DEMO) return true;
  const { data } = await supabase.rpc("forum_has_access");
  return data === true;
}

export async function isModerator(): Promise<boolean> {
  if (DEMO) return true;
  const { data } = await supabase.rpc("forum_is_mod");
  return data === true;
}

export async function getMyProfile(): Promise<ForumProfile | null> {
  if (DEMO) return demo.profile;
  const { data } = await supabase.from("forum_profiles").select("user_id,nickname,role,banned").eq("user_id", me()).maybeSingle();
  return (data as ForumProfile) ?? null;
}

export async function createProfile(nickname: string, role: ForumRole): Promise<string | null> {
  if (DEMO) {
    demo.profile = { user_id: me(), nickname: nickname.trim(), role, banned: false };
    demo.names.set(me(), nickname.trim());
    return null;
  }
  const { error } = await supabase.from("forum_profiles").insert({ user_id: me(), nickname: nickname.trim(), role });
  return error ? friendly(error.message) : null;
}

export async function getNicknames(ids: string[]): Promise<Map<string, string>> {
  if (DEMO) return demo.names;
  const unique = [...new Set(ids)].filter(Boolean);
  if (!unique.length) return new Map();
  const { data } = await supabase.from("forum_profiles").select("user_id,nickname").in("user_id", unique);
  return new Map((data ?? []).map((p) => [p.user_id as string, p.nickname as string]));
}

export async function listPosts(topic?: TopicId): Promise<ForumPost[]> {
  if (DEMO) {
    return demo.posts
      .filter((p) => (topic ? p.topic === topic : true))
      .filter((p) => p.topic !== "partners" || demo.profile?.role === "supporter")
      .sort((a, b) => b.last_activity_at.localeCompare(a.last_activity_at));
  }
  let query = supabase.from("forum_posts").select("*").order("last_activity_at", { ascending: false }).limit(100);
  if (topic) query = query.eq("topic", topic);
  const { data } = await query;
  return (data as ForumPost[]) ?? [];
}

export async function getPost(id: string): Promise<{ post: ForumPost | null; replies: ForumReply[] }> {
  if (DEMO) {
    return {
      post: [...demo.posts, ...demo.hiddenPosts].find((p) => p.id === id) ?? null,
      replies: demo.replies.filter((r) => r.post_id === id).sort((a, b) => a.created_at.localeCompare(b.created_at)),
    };
  }
  const [{ data: post }, { data: replies }] = await Promise.all([
    supabase.from("forum_posts").select("*").eq("id", id).maybeSingle(),
    supabase.from("forum_replies").select("*").eq("post_id", id).order("created_at"),
  ]);
  return { post: (post as ForumPost) ?? null, replies: (replies as ForumReply[]) ?? [] };
}

export async function createPost(topic: TopicId, title: string, body: string): Promise<{ id?: string; error?: string }> {
  if (DEMO) {
    const post: ForumPost = { id: `d${Date.now()}`, topic, author_id: me(), title: title.trim(), body: body.trim(), hidden: false, reply_count: 0, love_count: 0, created_at: new Date().toISOString(), last_activity_at: new Date().toISOString() };
    demo.posts.unshift(post);
    return { id: post.id };
  }
  const { data, error } = await supabase.from("forum_posts").insert({ topic, title: title.trim(), body: body.trim(), author_id: me() }).select("id").single();
  return error ? { error: friendly(error.message) } : { id: data.id };
}

export async function createReply(postId: string, body: string): Promise<string | null> {
  if (DEMO) {
    demo.replies.push({ id: `r${Date.now()}`, post_id: postId, author_id: me(), body: body.trim(), hidden: false, created_at: new Date().toISOString() });
    const p = demo.posts.find((x) => x.id === postId);
    if (p) {
      p.reply_count++;
      p.last_activity_at = new Date().toISOString();
    }
    return null;
  }
  const { error } = await supabase.from("forum_replies").insert({ post_id: postId, body: body.trim(), author_id: me() });
  return error ? friendly(error.message) : null;
}

export async function getMyLove(postId: string): Promise<boolean> {
  if (DEMO) return demo.loved.has(postId);
  const { data } = await supabase.from("forum_love").select("post_id").eq("post_id", postId).eq("user_id", me()).maybeSingle();
  return !!data;
}

export async function setLove(postId: string, on: boolean) {
  if (DEMO) {
    const p = demo.posts.find((x) => x.id === postId);
    if (on && !demo.loved.has(postId)) { demo.loved.add(postId); if (p) p.love_count++; }
    if (!on && demo.loved.delete(postId) && p) p.love_count--;
    return;
  }
  if (on) await supabase.from("forum_love").insert({ post_id: postId, user_id: me() });
  else await supabase.from("forum_love").delete().eq("post_id", postId).eq("user_id", me());
}

export async function report(target: { postId?: string; replyId?: string }, reason: string): Promise<string | null> {
  if (DEMO) return null;
  const { error } = await supabase.from("forum_reports").insert({
    post_id: target.postId ?? null,
    reply_id: target.replyId ?? null,
    reporter_id: me(),
    reason: reason.slice(0, 300),
  });
  if (error && /duplicate/i.test(error.message)) return null; // already reported
  return error ? friendly(error.message) : null;
}

export async function blockUser(userId: string): Promise<string | null> {
  if (DEMO) {
    demo.posts = demo.posts.filter((p) => p.author_id !== userId);
    demo.replies = demo.replies.filter((r) => r.author_id !== userId);
    return null;
  }
  const { error } = await supabase.from("forum_blocks").insert({ blocker_id: me(), blocked_id: userId });
  return error && !/duplicate/i.test(error.message) ? friendly(error.message) : null;
}

export async function deletePost(id: string) {
  if (DEMO) {
    demo.posts = demo.posts.filter((p) => p.id !== id);
    return null;
  }
  const { error } = await supabase.from("forum_posts").delete().eq("id", id);
  return error ? friendly(error.message) : null;
}

export async function deleteReply(id: string) {
  if (DEMO) {
    demo.replies = demo.replies.filter((r) => r.id !== id);
    return null;
  }
  const { error } = await supabase.from("forum_replies").delete().eq("id", id);
  return error ? friendly(error.message) : null;
}

// ---------- moderation ----------

export async function listReports(): Promise<ForumReport[]> {
  if (DEMO) return demo.reports;
  const { data } = await supabase.from("forum_reports").select("id,post_id,reply_id,reason,created_at").eq("resolved", false).order("created_at", { ascending: false });
  return (data as ForumReport[]) ?? [];
}

export async function setHidden(target: { postId?: string; replyId?: string }, hidden: boolean) {
  if (DEMO) {
    for (const p of [...demo.posts, ...demo.hiddenPosts]) if (p.id === target.postId) p.hidden = hidden;
    for (const r of [...demo.replies, ...demo.hiddenReplies]) if (r.id === target.replyId) r.hidden = hidden;
    return;
  }
  if (target.postId) await supabase.from("forum_posts").update({ hidden }).eq("id", target.postId);
  if (target.replyId) await supabase.from("forum_replies").update({ hidden }).eq("id", target.replyId);
}

export async function resolveReports(target: { postId?: string; replyId?: string }) {
  if (DEMO) {
    demo.reports = demo.reports.filter((r) => r.post_id !== target.postId || !target.postId).filter((r) => r.reply_id !== target.replyId || !target.replyId);
    return;
  }
  if (target.postId) await supabase.from("forum_reports").update({ resolved: true }).eq("post_id", target.postId);
  if (target.replyId) await supabase.from("forum_reports").update({ resolved: true }).eq("reply_id", target.replyId);
}

export async function banUser(userId: string) {
  if (DEMO) {
    demo.banned.add(userId);
    return;
  }
  await supabase.from("forum_profiles").update({ banned: true }).eq("user_id", userId);
}

export async function getReplyById(id: string): Promise<ForumReply | null> {
  if (DEMO) return [...demo.replies, ...demo.hiddenReplies].find((r) => r.id === id) ?? null;
  const { data } = await supabase.from("forum_replies").select("*").eq("id", id).maybeSingle();
  return (data as ForumReply) ?? null;
}

export async function getPostsPaused(): Promise<boolean> {
  if (DEMO) return demo.paused;
  const { data } = await supabase.from("forum_settings").select("posts_paused").eq("id", 1).maybeSingle();
  return (data as { posts_paused?: boolean } | null)?.posts_paused === true;
}

export async function setPostsPaused(paused: boolean): Promise<string | null> {
  if (DEMO) {
    demo.paused = paused;
    return null;
  }
  const { error } = await supabase.from("forum_settings").update({ posts_paused: paused }).eq("id", 1);
  return error ? friendly(error.message) : null;
}

export type Moderator = { user_id: string; nickname: string };

export async function listModerators(): Promise<Moderator[]> {
  if (DEMO) return demo.mods.map((m) => (m.user_id === me() ? { ...m, nickname: demo.profile?.nickname ?? "You" } : m));
  const { data } = await supabase.rpc("forum_list_moderators");
  return (data as Moderator[]) ?? [];
}

export async function addModerator(nickname: string): Promise<string | null> {
  if (DEMO) {
    const entry = [...demo.names].find(([, n]) => n.toLowerCase() === nickname.trim().toLowerCase());
    if (!entry) return "No member has that nickname. Check the spelling.";
    if (!demo.mods.some((m) => m.user_id === entry[0])) demo.mods.push({ user_id: entry[0], nickname: entry[1] });
    return null;
  }
  const { data, error } = await supabase.rpc("forum_add_moderator", { p_nickname: nickname });
  if (error) return friendly(error.message);
  return (data as string | null) ?? null;
}

export async function removeModerator(userId: string): Promise<string | null> {
  if (DEMO) {
    if (userId === me()) return "You can't remove yourself. Ask another moderator.";
    demo.mods = demo.mods.filter((m) => m.user_id !== userId);
    return null;
  }
  const { data, error } = await supabase.rpc("forum_remove_moderator", { p_user: userId });
  if (error) return friendly(error.message);
  return (data as string | null) ?? null;
}

export async function listRemovedMembers(): Promise<Moderator[]> {
  if (DEMO) return [...demo.banned].map((id) => ({ user_id: id, nickname: demo.names.get(id) ?? "Member" }));
  const { data } = await supabase.from("forum_profiles").select("user_id,nickname").eq("banned", true).order("nickname");
  return (data as Moderator[]) ?? [];
}

export async function unbanUser(userId: string): Promise<string | null> {
  if (DEMO) {
    demo.banned.delete(userId);
    return null;
  }
  const { error } = await supabase.from("forum_profiles").update({ banned: false }).eq("user_id", userId);
  return error ? friendly(error.message) : null;
}

export function myUserId() {
  return me();
}

export function timeAgo(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return days === 1 ? "yesterday" : `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
