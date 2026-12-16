import { BackIcon } from "./PageBack";
import { Icon } from "./Icon";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { DEMO } from "../lib/demo";
import { askConfirm, showMessage } from "./ConfirmSheet";
import { useSync } from "../lib/sync";
import {
  GUIDELINES,
  TOPICS,
  PARTNERS_NOTICE,
  addModerator,
  approvePhoto,
  banUser,
  declinePhoto,
  listPendingPhotos,
  photoUrl,
  preparePhoto,
  getPostsPaused,
  listModerators,
  listRemovedMembers,
  removeModerator,
  setPostsPaused,
  unbanUser,
  type Moderator,
  blockUser,
  createPost,
  createProfile,
  createReply,
  deletePost,
  deleteReply,
  getMyLove,
  getMyProfile,
  getNicknames,
  getPost,
  getReplyById,
  hasForumAccess,
  isModerator,
  listPosts,
  listReports,
  myUserId,
  report,
  resolveReports,
  setHidden,
  setLove,
  timeAgo,
  type ForumPost,
  type ForumProfile,
  type ForumReply,
  type ForumRole,
  type TopicId,
} from "../lib/forum";

const STYLES = `
  .forum { max-width: 560px; margin: 0 auto; padding: 28px 0 120px; font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif; color: #4a3f33; }
  .forum .eyebrow { margin: 0 0 8px; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #9f6d47; }
  .forum h1 { margin: 0 0 8px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 2rem; line-height: 1.15; color: #33291f; }
  .forum h2 { margin: 0 0 6px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.3rem; color: #33291f; }
  .forum .intro { margin: 0 0 20px; font-size: 0.98rem; line-height: 1.55; color: #766858; }
  .forum-back { position: relative; display: inline-grid; place-items: center; width: 42px; height: 42px; margin-bottom: 8px; padding: 0; border-radius: 999px; border: 1px solid rgba(125,129,93,0.22); background: rgba(255,253,249,0.85); color: #5f6447; cursor: pointer; }
  .forum-card { background: #fffdf9; border-radius: 24px; padding: 18px; border: 1px solid rgba(125, 129, 93, 0.12); box-shadow: 0 14px 30px -26px rgba(51, 41, 31, 0.5); }
  .forum-list { display: grid; gap: 12px; }
  .forum-topic { display: flex; align-items: center; gap: 14px; width: 100%; text-align: left; cursor: pointer; font: inherit; }
  .forum-topic__emoji { flex: 0 0 auto; width: 48px; height: 48px; border-radius: 16px; display: grid; place-items: center; background: #f4efe6; font-size: 1.4rem; color: #7d815d; }
  .forum-topic__text { flex: 1; min-width: 0; }
  .forum-topic__text strong { display: block; font-size: 1rem; color: #33291f; }
  .forum-topic__text span { display: block; margin-top: 2px; font-size: 0.85rem; line-height: 1.4; color: #776a5a; }
  .forum-topic__arrow { color: #5f6447; font-size: 1.3rem; }
  .forum-post { display: block; width: 100%; text-align: left; cursor: pointer; font: inherit; }
  .forum-post h3 { margin: 0 0 4px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.15rem; line-height: 1.3; color: #33291f; }
  .forum-post p { margin: 0; font-size: 0.9rem; line-height: 1.5; color: #766858; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .forum-meta { display: flex; flex-wrap: wrap; gap: 6px 12px; margin-top: 10px; font-size: 0.8rem; font-weight: 600; color: #776a5a; }
  .forum-btn { min-height: 48px; padding: 0 22px; border: none; border-radius: 999px; background: #6c7150; color: #fbf8f2; font: inherit; font-size: 0.95rem; font-weight: 700; cursor: pointer; }
  .forum-btn:disabled { opacity: 0.55; cursor: default; }
  .forum-btn--ghost { background: #fffdf9; color: #33291f; border: 1px solid rgba(125, 129, 93, 0.3); }
  .forum-btn--full { width: 100%; }
  .forum-link { min-height: 40px; padding: 0 4px; border: none; background: none; font: inherit; font-size: 0.85rem; font-weight: 600; color: #776a5a; cursor: pointer; }
  .forum-link--danger { color: #a65d68; }
  .forum-field { display: grid; gap: 6px; margin-bottom: 14px; }
  .forum-field span { font-size: 0.86rem; font-weight: 700; color: #33291f; }
  .forum-field input, .forum-field textarea {
    width: 100%; box-sizing: border-box; border-radius: 16px; border: 1px solid rgba(125, 129, 93, 0.28); background: #fffdf9;
    font: inherit; font-size: 1rem; color: #33291f; padding: 12px 14px;
  }
  .forum-field textarea { min-height: 120px; resize: vertical; line-height: 1.5; }
  .forum-choice { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 16px; }
  .forum-choice button { min-height: 56px; padding: 8px 10px; border-radius: 16px; border: 1px solid rgba(125, 129, 93, 0.28); background: #fffdf9; font: inherit; font-size: 0.88rem; font-weight: 700; color: #4a3f33; cursor: pointer; }
  .forum-choice button[aria-pressed="true"] { background: #6c7150; border-color: #6c7150; color: #fbf8f2; }
  .forum-rules { margin: 0 0 14px; padding: 0 0 0 18px; display: grid; gap: 6px; font-size: 0.9rem; line-height: 1.5; color: #5c4f40; }
  .forum-agree { display: flex; gap: 10px; align-items: flex-start; margin-bottom: 16px; font-size: 0.9rem; line-height: 1.5; color: #4a3f33; }
  .forum-agree input { width: 20px; height: 20px; flex: 0 0 auto; margin-top: 1px; accent-color: #6c7150; }
  .forum-error { margin: 10px 0 0; padding: 10px 14px; border-radius: 14px; background: #fbeeee; color: #9a3d4a; font-size: 0.9rem; font-weight: 600; }
  .forum-full { margin: 0 0 6px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.5rem; line-height: 1.25; color: #33291f; }
  .forum-body { margin: 12px 0 0; font-size: 1rem; line-height: 1.65; color: #4a3f33; white-space: pre-wrap; overflow-wrap: anywhere; }
  .forum-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 14px; }
  .forum-love { min-height: 40px; padding: 0 16px; border-radius: 999px; border: 1px solid rgba(181, 99, 111, 0.3); background: #fffdf9; font: inherit; font-size: 0.88rem; font-weight: 700; color: #a65d68; cursor: pointer; }
  .forum-love[aria-pressed="true"] { background: #fbf1ee; border-color: #b5636f; }
  .forum-reply { padding: 14px 0; border-top: 1px solid rgba(125, 129, 93, 0.14); }
  .forum-reply:first-child { border-top: none; padding-top: 4px; }
  .forum-reply p { margin: 6px 0 0; font-size: 0.95rem; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; color: #4a3f33; }
  .forum-who { font-size: 0.85rem; font-weight: 700; color: #33291f; }
  .forum-who span { font-weight: 500; color: #776a5a; }
  .forum-hidden { margin: 8px 0 0; padding: 8px 12px; border-radius: 12px; background: #f3efe5; font-size: 0.82rem; color: #776a5a; }
  .forum-support { background: #f2f3ea; }
  .forum-support p { margin: 0; font-size: 0.9rem; line-height: 1.55; color: #5c4f40; }
  .forum-sheet-bg { position: fixed; inset: 0; z-index: 10000; background: rgba(51, 41, 31, 0.45); display: flex; align-items: flex-end; justify-content: center; }
  .forum-sheet { width: 100%; max-width: 560px; max-height: 92dvh; overflow-y: auto; box-sizing: border-box; background: #fbf8f2; border-radius: 28px 28px 0 0; padding: 14px 20px calc(24px + env(safe-area-inset-bottom)); }
  .forum-sheet__grab { width: 42px; height: 5px; margin: 0 auto 14px; border-radius: 999px; background: #d8cfbf; }
  .forum-reasons { display: grid; gap: 8px; margin: 14px 0 16px; }
  .forum-reasons button { min-height: 52px; padding: 10px 16px; border-radius: 16px; border: 1px solid rgba(125, 129, 93, 0.28); background: #fffdf9; font: inherit; font-size: 0.95rem; font-weight: 600; color: #4a3f33; text-align: left; cursor: pointer; }
  .forum-reasons button[aria-pressed="true"] { background: #6c7150; border-color: #6c7150; color: #fbf8f2; }
  .forum-reason-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
  .forum-reason-chips span { padding: 5px 11px; border-radius: 999px; background: #fbf1ee; color: #9a4f5a; font-size: 0.8rem; font-weight: 700; }
  .forum-reason-chips span.auto { background: #f3efe5; color: #7a6a55; }
  .forum-switch-row { display: flex; align-items: center; gap: 14px; }
  .forum-switch-row strong { display: block; font-size: 1rem; color: #33291f; }
  .forum-switch-row span.sub { display: block; margin-top: 2px; font-size: 0.86rem; line-height: 1.45; color: #776a5a; }
  .forum-switch { flex: 0 0 auto; position: relative; width: 52px; height: 32px; border-radius: 999px; border: none; background: #d8cfbf; cursor: pointer; transition: background 0.15s; }
  .forum-switch::after { content: ""; position: absolute; top: 3px; left: 3px; width: 26px; height: 26px; border-radius: 50%; background: #fffdf9; box-shadow: 0 1px 3px rgba(51, 41, 31, 0.3); transition: transform 0.15s; }
  .forum-switch[aria-checked="true"] { background: #6c7150; }
  .forum-switch[aria-checked="true"]::after { transform: translateX(20px); }
  .forum-people { display: grid; gap: 0; margin: 4px 0 0; padding: 0; list-style: none; }
  .forum-people li { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 48px; border-top: 1px solid rgba(125, 129, 93, 0.14); font-size: 0.95rem; font-weight: 600; color: #33291f; }
  .forum-people li:first-child { border-top: none; }
  .forum-add { display: flex; gap: 8px; margin-top: 12px; }
  .forum-add input { flex: 1; min-width: 0; box-sizing: border-box; min-height: 48px; border-radius: 16px; border: 1px solid rgba(125, 129, 93, 0.28); background: #fffdf9; font: inherit; font-size: 1rem; color: #33291f; padding: 0 14px; }
  .forum-section-title { margin: 26px 4px 10px !important; font-size: 1.15rem !important; }
  .forum-paused { margin: 0 0 14px; padding: 12px 16px; border-radius: 16px; background: #f9eeda; color: #7a5a2e; font-size: 0.92rem; font-weight: 600; line-height: 1.45; }
  .forum-empty { text-align: center; padding: 28px 18px; color: #776a5a; font-size: 0.95rem; }
  .forum-photo { position: relative; display: block; width: 100%; margin: 14px 0 0; padding: 0; border: none; border-radius: 18px; overflow: hidden; background: #e9e2d5; cursor: pointer; aspect-ratio: 4 / 3; }
  .forum-photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .forum-photo--blur img { filter: blur(26px) saturate(0.7); transform: scale(1.15); }
  .forum-photo__veil { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 6px; padding: 16px; background: rgba(51, 41, 31, 0.28); color: #fffdf9; text-align: center; }
  .forum-photo__veil strong { font-size: 1rem; }
  .forum-photo__veil span { font-size: 0.84rem; opacity: 0.92; }
  .forum-photo__chip { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; background: rgba(255, 253, 249, 0.92); color: #33291f; font-size: 0.78rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; }
  .forum-photo-note { margin: 14px 0 0; padding: 10px 12px; border-radius: 14px; background: #f3efe5; display: flex; gap: 12px; align-items: center; font-size: 0.86rem; line-height: 1.45; color: #5c4f40; }
  .forum-photo-note img { flex: 0 0 auto; width: 56px; height: 56px; border-radius: 10px; object-fit: cover; }
  .forum-photo-pick { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
  .forum-photo-pick img { width: 72px; height: 72px; border-radius: 14px; object-fit: cover; }
  .forum-photo-pick .forum-btn { min-height: 44px; padding: 0 18px; font-size: 0.9rem; }
  .forum-viewer { position: fixed; inset: 0; z-index: 10001; background: #14110e; display: flex; align-items: center; justify-content: center; }
  .forum-viewer img { max-width: 100%; max-height: 100%; object-fit: contain; }
  .forum-viewer button { position: absolute; top: calc(14px + env(safe-area-inset-top)); right: 14px; min-height: 44px; padding: 0 18px; border: none; border-radius: 999px; background: rgba(255, 253, 249, 0.92); color: #33291f; font: inherit; font-weight: 700; cursor: pointer; }
  .forum-mod-photo { width: 100%; max-height: 320px; object-fit: contain; border-radius: 14px; background: #f3efe5; margin-top: 10px; cursor: zoom-in; }
`;

type View = { name: "home" } | { name: "topic"; topic: TopicId } | { name: "post"; id: string } | { name: "new"; topic: TopicId } | { name: "mod" };

function readView(): View {
  const parts = window.location.hash.replace(/^#\/?/, "").split("/");
  if (parts[1] === "t" && TOPICS.some((t) => t.id === parts[2])) return { name: "topic", topic: parts[2] as TopicId };
  if (parts[1] === "new" && TOPICS.some((t) => t.id === parts[2])) return { name: "new", topic: parts[2] as TopicId };
  if (parts[1] === "p" && parts[2]) return { name: "post", id: parts[2] };
  if (parts[1] === "mod") return { name: "mod" };
  return { name: "home" };
}
function go(path: string) {
  window.location.hash = `#/forum${path}`;
  window.scrollTo({ top: 0 });
}

export const REPORT_REASONS = [
  "Selling or buying medicines",
  "Unkind or offensive",
  "Wrong or risky medical information",
  "Spam or adverts",
  "Something else",
];

function ReportSheet({ onSend, onClose }: { onSend: (reason: string) => Promise<void>; onClose: () => void }) {
  const [choice, setChoice] = useState<string | null>(null);
  const [more, setMore] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  const send = async () => {
    if (!choice) return;
    setBusy(true);
    const extra = more.trim();
    await onSend((extra ? `${choice}: ${extra}` : choice).slice(0, 300));
    setBusy(false);
  };
  return (
    <div className="forum-sheet-bg" onClick={onClose}>
      <div className="forum-sheet" role="dialog" aria-modal="true" aria-label="Report" onClick={(e) => e.stopPropagation()}>
        <div className="forum-sheet__grab" />
        <h2>What's the problem?</h2>
        <p style={{ margin: 0, fontSize: "0.9rem", lineHeight: 1.5, color: "#766858" }}>
          Only moderators see reports. The person won't know it was you.
        </p>
        <div className="forum-reasons" role="group" aria-label="Reason">
          {REPORT_REASONS.map((r) => (
            <button key={r} type="button" aria-pressed={choice === r} onClick={() => setChoice(r)}>
              {r}
            </button>
          ))}
        </div>
        <label className="forum-field">
          <span>Anything else? (optional)</span>
          <input value={more} maxLength={200} onChange={(e) => setMore(e.target.value)} />
        </label>
        <div style={{ display: "grid", gap: 8 }}>
          <button type="button" className="forum-btn forum-btn--full" disabled={!choice || busy} onClick={() => void send()}>
            {busy ? "Sending…" : "Send report"}
          </button>
          <button type="button" className="forum-btn forum-btn--ghost forum-btn--full" onClick={onClose}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

/** In-app confirm panel (shared with the rest of the app). */
function useConfirm() {
  return [askConfirm, null] as const;
}
const showToast = showMessage;

function SupportCard() {
  return (
    <div className="forum-card forum-support">
      <p>
        <strong>If you're struggling,</strong> you don't have to cope alone. Fertility Network UK's support line is free on
        01424 732 361, and Samaritans are there any time on 116 123. In an emergency, call 999.
      </p>
    </div>
  );
}

function Join({ onJoined }: { onJoined: (p: ForumProfile) => void }) {
  const sync = useSync();
  const [nickname, setNickname] = useState("");
  const [role, setRole] = useState<ForumRole>(sync.joined ? "supporter" : "treatment");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (nickname.trim().length < 2) return setError("Please choose a nickname of at least 2 characters.");
    if (!agreed) return setError("Please tick to agree to the community guidelines.");
    setBusy(true);
    setError(null);
    const err = await createProfile(nickname, role);
    setBusy(false);
    if (err) return setError(err);
    const profile = await getMyProfile();
    if (profile) onJoined(profile);
  };
  return (
    <form className="forum-card" onSubmit={submit} noValidate>
      <h2>Join the community</h2>
      <p className="intro" style={{ marginBottom: 16 }}>
        Choose a nickname. It's the only thing other people will see, never your real name or email.
      </p>
      <label className="forum-field">
        <span>Your nickname</span>
        <input value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={24} placeholder="e.g. HopefulHeart" autoComplete="off" />
      </label>
      <p className="forum-field" style={{ margin: "0 0 8px" }}>
        <span>I'm…</span>
      </p>
      <div className="forum-choice" role="group" aria-label="Who are you">
        <button type="button" aria-pressed={role === "treatment"} onClick={() => setRole("treatment")}>
          Going through treatment
        </button>
        <button type="button" aria-pressed={role === "supporter"} onClick={() => setRole("supporter")}>
          Supporting someone
        </button>
      </div>
      <p className="forum-field" style={{ margin: "0 0 8px" }}>
        <span>Community guidelines</span>
      </p>
      <ul className="forum-rules">
        {GUIDELINES.map((g) => (
          <li key={g}>{g}</li>
        ))}
      </ul>
      <label className="forum-agree">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span>I agree to the community guidelines.</span>
      </label>
      <button type="submit" className="forum-btn forum-btn--full" disabled={busy}>
        {busy ? "One moment…" : "Join the community"}
      </button>
      {error && <p className="forum-error" role="alert">{error}</p>}
    </form>
  );
}

/** Full-screen photo. */
function PhotoViewer({ src, onClose }: { src: string; onClose: () => void }) {
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);
  return (
    <div className="forum-viewer" role="dialog" aria-modal="true" aria-label="Photo" onClick={onClose}>
      <img src={src} alt="Photo shared with the post" onClick={(e) => e.stopPropagation()} />
      <button type="button" onClick={onClose}>Close</button>
    </div>
  );
}

function usePhotoUrl(path?: string | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    setUrl(null);
    if (path) void photoUrl(path).then(setUrl);
  }, [path]);
  return url;
}

/** An approved photo: blurred, marked sensitive, and only shown after a warning. */
function SensitivePhoto({ path }: { path: string }) {
  const url = usePhotoUrl(path);
  const [warning, setWarning] = useState(false);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="forum-photo forum-photo--blur" onClick={() => setWarning(true)} aria-label="Sensitive photo. Tap to view.">
        {url && <img src={url} alt="" />}
        <span className="forum-photo__veil">
          <span className="forum-photo__chip"><Icon name="warning" size={14} /> Sensitive</span>
          <strong>Tap to view photo</strong>
        </span>
      </button>
      {warning && (
        <div className="forum-sheet-bg" onClick={() => setWarning(false)}>
          <div className="forum-sheet" role="dialog" aria-modal="true" aria-label="Sensitive photo" onClick={(e) => e.stopPropagation()}>
            <div className="forum-sheet__grab" />
            <h2>Sensitive photo</h2>
            <p className="intro" style={{ margin: "6px 0 18px", fontSize: "0.95rem" }}>
              This photo might show things like test results, scans, injections or bruising. It could be hard to see,
              especially on a tough day. It's fine to leave it.
            </p>
            <div style={{ display: "grid", gap: 8 }}>
              <button type="button" className="forum-btn forum-btn--full" disabled={!url} onClick={() => { setWarning(false); setOpen(true); }}>
                View photo
              </button>
              <button type="button" className="forum-btn forum-btn--ghost forum-btn--full" onClick={() => setWarning(false)}>
                Not now
              </button>
            </div>
          </div>
        </div>
      )}
      {open && url && <PhotoViewer src={url} onClose={() => setOpen(false)} />}
    </>
  );
}

/** What the author sees while their photo is waiting, or if it wasn't added. */
function MyPhotoStatus({ post }: { post: ForumPost }) {
  const url = usePhotoUrl(post.photo_status === "pending" ? post.photo_path : null);
  if (post.photo_status === "pending") {
    return (
      <p className="forum-photo-note">
        {url && <img src={url} alt="Your photo" />}
        <span>A moderator is checking your photo. Only you can see it until then.</span>
      </p>
    );
  }
  if (post.photo_status === "declined") {
    return <p className="forum-photo-note">A moderator didn't add your photo, as it may not fit the photo guidelines. Your post is still up.</p>;
  }
  return null;
}

function PostList({ posts, names }: { posts: ForumPost[]; names: Map<string, string> }) {
  if (!posts.length) return <div className="forum-card forum-empty">No posts yet. Be the first to start a conversation.</div>;
  return (
    <div className="forum-list">
      {posts.map((p) => (
        <button key={p.id} type="button" className="forum-card forum-post" onClick={() => go(`/p/${p.id}`)}>
          <h3>{p.title}</h3>
          <p>{p.body}</p>
          <div className="forum-meta">
            <span>{names.get(p.author_id) ?? "Member"}</span>
            <span>{timeAgo(p.last_activity_at)}</span>
            <span><Icon name="chat" size={14} /> {p.reply_count}</span>
            <span><Icon name="heart" size={14} /> {p.love_count}</span>
            {p.photo_status === "approved" && <span><Icon name="camera" size={14} /> Photo</span>}
            {p.hidden && <span style={{ color: "#a65d68" }}>Hidden</span>}
          </div>
        </button>
      ))}
    </div>
  );
}

function PostView({ id, profile, mod }: { id: string; profile: ForumProfile; mod: boolean }) {
  const [post, setPost] = useState<ForumPost | null | undefined>(undefined);
  const [replies, setReplies] = useState<ForumReply[]>([]);
  const [names, setNames] = useState(new Map<string, string>());
  const [loved, setLoved] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, confirmEl] = useConfirm();
  const [reporting, setReporting] = useState<{ postId?: string; replyId?: string } | null>(null);
  const meId = myUserId();

  const load = useCallback(async () => {
    const res = await getPost(id);
    setPost(res.post);
    setReplies(res.replies);
    setNames(await getNicknames([res.post?.author_id ?? "", ...res.replies.map((r) => r.author_id)]));
    setLoved(await getMyLove(id));
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);

  if (post === undefined) return null;
  if (!post) {
    return (
      <div className="forum-card forum-empty">
        This post isn't available any more.
        <div style={{ marginTop: 12 }}>
          <button type="button" className="forum-btn forum-btn--ghost" onClick={() => go("")}>Back to the forum</button>
        </div>
      </div>
    );
  }
  const topic = TOPICS.find((t) => t.id === post.topic)!;
  const doReport = (target: { postId?: string; replyId?: string }) => setReporting(target);
  const sendReport = async (reason: string) => {
    if (!reporting) return;
    const err = await report(reporting, reason);
    setReporting(null);
    showToast(err ?? "Thank you. A moderator will take a look.");
  };
  const doBlock = async (userId: string) => {
    const who = names.get(userId) ?? "this member";
    if (!(await confirm({ title: `Block ${who}?`, body: "You won't see their posts or replies any more. They won't be told.", yes: "Block", danger: true }))) return;
    await blockUser(userId);
    showToast(`${who} is blocked.`);
    if (userId === post.author_id) go(`/t/${post.topic}`);
    else void load();
  };
  const sendReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError(null);
    const err = await createReply(id, text);
    setBusy(false);
    if (err) return setError(err);
    setText("");
    void load();
  };

  return (
    <>
      <button type="button" className="forum-back" onClick={() => go(`/t/${post.topic}`)}><BackIcon label={topic.title} /></button>
      <article className="forum-card">
        <p className="forum-who">
          {names.get(post.author_id) ?? "Member"} <span>· {timeAgo(post.created_at)}</span>
        </p>
        <h1 className="forum-full" style={{ marginTop: 6 }}>{post.title}</h1>
        {post.hidden && <p className="forum-hidden">Hidden while a moderator reviews it.</p>}
        <p className="forum-body">{post.body}</p>
        {post.photo_path && post.photo_status === "approved" && <SensitivePhoto path={post.photo_path} />}
        {post.author_id === meId && <MyPhotoStatus post={post} />}
        <div className="forum-actions">
          <button
            type="button"
            className="forum-love"
            aria-pressed={loved}
            onClick={async () => {
              await setLove(id, !loved);
              setLoved(!loved);
              setPost({ ...post, love_count: post.love_count + (loved ? -1 : 1) });
            }}
          >
            <Icon name="heart" size={15} /> {loved ? "Love sent" : "Send love"} · {post.love_count}
          </button>
          <span style={{ flex: 1 }} />
          {post.author_id === meId ? (
            <button
              type="button"
              className="forum-link forum-link--danger"
              onClick={async () => {
                if (!(await confirm({ title: "Delete your post?", body: "Its replies will be deleted too.", yes: "Delete", danger: true }))) return;
                await deletePost(id, post.photo_path);
                go(`/t/${post.topic}`);
              }}
            >
              Delete
            </button>
          ) : (
            <>
              <button type="button" className="forum-link" onClick={() => doReport({ postId: id })}>Report</button>
              <button type="button" className="forum-link" onClick={() => void doBlock(post.author_id)}>Block</button>
            </>
          )}
          {mod && post.author_id !== meId && (
            <button
              type="button"
              className="forum-link forum-link--danger"
              onClick={async () => {
                await setHidden({ postId: id }, !post.hidden);
                void load();
              }}
            >
              {post.hidden ? "Unhide" : "Hide"}
            </button>
          )}
        </div>
        {reporting && <ReportSheet onSend={sendReport} onClose={() => setReporting(null)} />}
        {confirmEl}
      </article>

      <h2 style={{ margin: "22px 4px 10px", fontSize: "1.15rem" }}>
        {replies.length ? `${replies.length} ${replies.length === 1 ? "reply" : "replies"}` : "Replies"}
      </h2>
      <div className="forum-card">
        {replies.length === 0 && <p style={{ margin: 0, color: "#776a5a" }}>No replies yet. Your words could really help.</p>}
        {replies.map((r) => (
          <div key={r.id} className="forum-reply">
            <p className="forum-who" style={{ margin: 0 }}>
              {names.get(r.author_id) ?? "Member"} <span>· {timeAgo(r.created_at)}</span>
            </p>
            {r.hidden && <p className="forum-hidden">Hidden while a moderator reviews it.</p>}
            <p>{r.body}</p>
            <div className="forum-actions" style={{ marginTop: 4 }}>
              {r.author_id === meId ? (
                <button
                  type="button"
                  className="forum-link forum-link--danger"
                  onClick={async () => {
                    if (!(await confirm({ title: "Delete your reply?", yes: "Delete", danger: true }))) return;
                    await deleteReply(r.id);
                    void load();
                  }}
                >
                  Delete
                </button>
              ) : (
                <>
                  <button type="button" className="forum-link" onClick={() => doReport({ replyId: r.id })}>Report</button>
                  <button type="button" className="forum-link" onClick={() => void doBlock(r.author_id)}>Block</button>
                  {mod && (
                    <button
                      type="button"
                      className="forum-link forum-link--danger"
                      onClick={async () => {
                        await setHidden({ replyId: r.id }, !r.hidden);
                        void load();
                      }}
                    >
                      {r.hidden ? "Unhide" : "Hide"}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        ))}
        {!profile.banned && (post.topic !== "partners" || profile.role === "supporter") && (
          <form onSubmit={sendReply} style={{ marginTop: replies.length ? 12 : 16 }}>
            <label className="forum-field" style={{ marginBottom: 10 }}>
              <span>Write a reply</span>
              <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Be kind" style={{ minHeight: 90 }} />
            </label>
            <button type="submit" className="forum-btn" disabled={busy || !text.trim()}>
              {busy ? "Posting…" : "Reply"}
            </button>
            {error && <p className="forum-error" role="alert">{error}</p>}
          </form>
        )}
      </div>
    </>
  );
}

function NewPost({ topic, profile }: { topic: TopicId; profile: ForumProfile }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const info = TOPICS.find((t) => t.id === topic)!;
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);
  const pickPhoto = async (file?: File) => {
    if (!file) return;
    setError(null);
    try {
      const blob = await preparePhoto(file);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "That photo couldn't be opened. Please try another.");
    }
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) return setError("Please give your post a short title.");
    if (!body.trim()) return setError("Please write a little about what's on your mind.");
    setBusy(true);
    setError(null);
    const res = await createPost(topic, title, body, photo?.blob);
    setBusy(false);
    if (res.error) return setError(res.error);
    go(`/p/${res.id}`);
  };
  if (profile.banned) return <div className="forum-card forum-empty">You can't post in the community at the moment.</div>;
  return (
    <>
      <button type="button" className="forum-back" onClick={() => go(`/t/${topic}`)}><BackIcon label={info.title} /></button>
      <form className="forum-card" onSubmit={submit} noValidate>
        <h2>New post in {info.title}</h2>
        <p className="intro" style={{ marginBottom: 16 }}>You're posting as <strong>{profile.nickname}</strong>.</p>
        <label className="forum-field">
          <span>Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="e.g. First day of stims tomorrow" />
        </label>
        <label className="forum-field">
          <span>What's on your mind?</span>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} style={{ minHeight: 160 }} />
        </label>
        <p className="forum-field" style={{ margin: "0 0 8px" }}>
          <span>Photo (optional)</span>
        </p>
        <div className="forum-photo-pick">
          {photo && <img src={photo.url} alt="Your chosen photo" />}
          <button type="button" className="forum-btn forum-btn--ghost" onClick={() => fileRef.current?.click()}>
            <Icon name="camera" size={16} /> {photo ? "Change photo" : "Add a photo"}
          </button>
          {photo && (
            <button type="button" className="forum-link forum-link--danger" onClick={() => setPhoto(null)}>Remove</button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              void pickPhoto(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
        <p style={{ margin: "0 0 14px", fontSize: "0.82rem", lineHeight: 1.5, color: "#776a5a" }}>
          Please don't include full names, clinic staff names or anything that could identify you.
          {photo && " A moderator checks your photo before anyone else sees it. It will show blurred, with a warning. No faces, nudity, or paperwork with names or hospital numbers."}
        </p>
        <button type="submit" className="forum-btn forum-btn--full" disabled={busy}>
          {busy ? "Posting…" : "Post"}
        </button>
        {error && <p className="forum-error" role="alert">{error}</p>}
      </form>
    </>
  );
}

/** One photo waiting for a moderator. */
function PendingPhoto({ post, author, onDone, onRemoveMember }: { post: ForumPost; author: string; onDone: () => void; onRemoveMember: () => void }) {
  const url = usePhotoUrl(post.photo_path);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const decide = async (approve: boolean) => {
    setBusy(true);
    const err = approve ? await approvePhoto(post.id) : await declinePhoto(post);
    setBusy(false);
    if (err) return showToast(err);
    showToast(approve ? "Photo added. It shows blurred, with a warning." : "Photo removed. The post stays up.");
    onDone();
  };
  return (
    <div className="forum-card">
      <p className="forum-who">{author} <span>· {timeAgo(post.created_at)} · {TOPICS.find((t) => t.id === post.topic)?.title}</span></p>
      <h3 style={{ margin: "6px 0 4px", fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, color: "#33291f" }}>{post.title}</h3>
      <p style={{ margin: 0, fontSize: "0.92rem", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{post.body}</p>
      {url ? <img className="forum-mod-photo" src={url} alt="Photo waiting to be checked" onClick={() => setOpen(true)} /> : <div className="forum-mod-photo" style={{ height: 180 }} />}
      <div className="forum-actions">
        <button type="button" className="forum-btn" disabled={busy} onClick={() => void decide(true)}>Add photo</button>
        <button type="button" className="forum-btn forum-btn--ghost" disabled={busy} onClick={() => void decide(false)}>Don't add</button>
        <button type="button" className="forum-link forum-link--danger" onClick={onRemoveMember}>Remove member</button>
      </div>
      {open && url && <PhotoViewer src={url} onClose={() => setOpen(false)} />}
    </div>
  );
}

function ModView() {
  // Opened from Moderator tools in Account: the back button goes back there.
  const [fromAccount] = useState(() => {
    try { return sessionStorage.getItem("hb-mod-from") === "account"; } catch { return false; }
  });
  const backToAccount = () => {
    try { sessionStorage.removeItem("hb-mod-from"); } catch { /* ignore */ }
    window.location.hash = "#/account/mod";
    window.scrollTo({ top: 0 });
  };
  const [items, setItems] = useState<
    { key: string; target: { postId?: string; replyId?: string }; title: string; body: string; author: string; authorId: string; reasons: string[]; hidden: boolean }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [photos, setPhotos] = useState<{ post: ForumPost; author: string }[]>([]);
  const [confirm, confirmEl] = useConfirm();
  const [paused, setPaused] = useState(false);
  const [mods, setMods] = useState<Moderator[]>([]);
  const [removed, setRemoved] = useState<Moderator[]>([]);
  const [newMod, setNewMod] = useState("");
  const [modError, setModError] = useState<string | null>(null);
  const meId = myUserId();
  const loadPeople = useCallback(async () => {
    const [p, m, r] = await Promise.all([getPostsPaused(), listModerators(), listRemovedMembers()]);
    setPaused(p);
    setMods(m);
    setRemoved(r);
  }, []);
  useEffect(() => {
    void loadPeople();
  }, [loadPeople]);
  const togglePause = async () => {
    const next = !paused;
    setPaused(next);
    const err = await setPostsPaused(next);
    if (err) {
      setPaused(!next);
      return showToast(err);
    }
    showToast(next ? "New posts are paused." : "New posts are back on.");
  };
  const addMod = async (e: FormEvent) => {
    e.preventDefault();
    if (!newMod.trim()) return;
    setModError(null);
    const err = await addModerator(newMod);
    if (err) return setModError(err);
    showToast(`${newMod.trim()} is now a moderator.`);
    setNewMod("");
    void loadPeople();
  };
  const load = useCallback(async () => {
    setLoading(true);
    const reports = await listReports();
    const groups = new Map<string, { target: { postId?: string; replyId?: string }; reasons: string[] }>();
    for (const r of reports) {
      const key = r.post_id ? `p:${r.post_id}` : `r:${r.reply_id}`;
      const g = groups.get(key) ?? { target: r.post_id ? { postId: r.post_id } : { replyId: r.reply_id! }, reasons: [] };
      if (r.reason) g.reasons.push(r.reason);
      groups.set(key, g);
    }
    const out = [];
    for (const [key, g] of groups) {
      if (g.target.postId) {
        const { post } = await getPost(g.target.postId);
        if (post) out.push({ key, target: g.target, title: post.title, body: post.body, author: "", authorId: post.author_id, reasons: g.reasons, hidden: post.hidden });
      } else {
        const reply = await getReplyById(g.target.replyId!);
        if (reply) out.push({ key, target: g.target, title: "Reply", body: reply.body, author: "", authorId: reply.author_id, reasons: g.reasons, hidden: reply.hidden });
      }
    }
    const waiting = await listPendingPhotos();
    const names = await getNicknames([...out.map((o) => o.authorId), ...waiting.map((p) => p.author_id)]);
    setItems(out.map((o) => ({ ...o, author: names.get(o.authorId) ?? "Member" })));
    setPhotos(waiting.map((post) => ({ post, author: names.get(post.author_id) ?? "Member" })));
    setLoading(false);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  return (
    <>
      {fromAccount ? (
        <button type="button" className="forum-back" onClick={backToAccount}><BackIcon label="Moderator tools" /></button>
      ) : (
        <button type="button" className="forum-back" onClick={() => go("")}><BackIcon label={`Forum`} /></button>
      )}
      <p className="eyebrow">Moderator</p>
      <h1>Moderator tools</h1>
      <div className="forum-card" style={{ marginBottom: 6 }}>
        <div className="forum-switch-row">
          <div style={{ flex: 1 }}>
            <strong>Pause new posts</strong>
            <span className="sub">
              {paused
                ? "Members can read and send love, but can't post or reply. Moderators still can."
                : "Use this when no one can check reports for a while, like holidays or treatment days."}
            </span>
          </div>
          <button type="button" role="switch" aria-checked={paused} aria-label="Pause new posts" className="forum-switch" onClick={() => void togglePause()} />
        </div>
      </div>

      {photos.length > 0 && (
        <>
          <h2 className="forum-section-title">Photos to check</h2>
          <p className="intro" style={{ marginBottom: 12 }}>
            Only add photos with no faces, nudity, or names and hospital numbers on paperwork. Members see them blurred, with a warning.
          </p>
          <div className="forum-list">
            {photos.map(({ post, author }) => (
              <PendingPhoto
                key={post.id}
                post={post}
                author={author}
                onDone={() => void load()}
                onRemoveMember={async () => {
                  if (!(await confirm({ title: `Remove ${author}?`, body: "They won't be able to post or reply in the forum again. Their photo won't be added.", yes: "Remove member", danger: true }))) return;
                  await banUser(post.author_id);
                  await declinePhoto(post);
                  void loadPeople();
                  void load();
                }}
              />
            ))}
          </div>
        </>
      )}

      <h2 className="forum-section-title">Reports</h2>
      <p className="intro" style={{ marginBottom: 12 }}>Anything reported by three people, or caught by the selling check, is hidden until you decide.</p>
      {loading ? null : items.length === 0 ? (
        <div className="forum-card forum-empty">Nothing to review.</div>
      ) : (
        <div className="forum-list">
          {items.map((it) => (
            <div key={it.key} className="forum-card">
              <p className="forum-who">{it.author} <span>· {it.hidden ? "hidden" : "visible"}</span></p>
              <h3 style={{ margin: "6px 0 4px", fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, color: "#33291f" }}>{it.title}</h3>
              <p style={{ margin: 0, fontSize: "0.92rem", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{it.body}</p>
              {it.reasons.length > 0 && (
                <div className="forum-reason-chips">
                  {it.reasons.map((r, i) => (
                    <span key={i} className={r.startsWith("Automatic check") ? "auto" : undefined}>
                      {r.startsWith("Automatic check") ? "Automatic check: may be buying or selling" : r}
                    </span>
                  ))}
                </div>
              )}
              <div className="forum-actions">
                <button type="button" className="forum-btn forum-btn--ghost" onClick={async () => { await setHidden(it.target, false); await resolveReports(it.target); void load(); }}>
                  Keep it
                </button>
                <button type="button" className="forum-btn" onClick={async () => { await setHidden(it.target, true); await resolveReports(it.target); void load(); }}>
                  Hide it
                </button>
                <button
                  type="button"
                  className="forum-link forum-link--danger"
                  onClick={async () => {
                    if (!(await confirm({ title: `Remove ${it.author}?`, body: "They won't be able to post or reply in the forum again.", yes: "Remove member", danger: true }))) return;
                    await banUser(it.authorId);
                    void loadPeople();
                    await setHidden(it.target, true);
                    await resolveReports(it.target);
                    void load();
                  }}
                >
                  Remove member
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <h2 className="forum-section-title">Moderators</h2>
      <div className="forum-card">
        <ul className="forum-people">
          {mods.map((m) => (
            <li key={m.user_id}>
              <span>{m.nickname}{m.user_id === meId && <span style={{ fontWeight: 500, color: "#776a5a" }}> (you)</span>}</span>
              {m.user_id !== meId && (
                <button
                  type="button"
                  className="forum-link forum-link--danger"
                  onClick={async () => {
                    if (!(await confirm({ title: `Remove ${m.nickname} as a moderator?`, body: "They'll stay in the forum as a member.", yes: "Remove", danger: true }))) return;
                    const err = await removeModerator(m.user_id);
                    if (err) return showToast(err);
                    void loadPeople();
                  }}
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
        <form className="forum-add" onSubmit={addMod}>
          <input value={newMod} onChange={(e) => setNewMod(e.target.value)} placeholder="Their forum nickname" aria-label="Nickname of new moderator" />
          <button type="submit" className="forum-btn" disabled={!newMod.trim()}>Add</button>
        </form>
        {modError && <p className="forum-error">{modError}</p>}
        <p style={{ margin: "10px 0 0", fontSize: "0.84rem", lineHeight: 1.45, color: "#776a5a" }}>
          Moderators can see reports, hide posts and remove members. Only add people you trust.
        </p>
      </div>

      {removed.length > 0 && (
        <>
          <h2 className="forum-section-title">Removed members</h2>
          <div className="forum-card">
            <ul className="forum-people">
              {removed.map((m) => (
                <li key={m.user_id}>
                  <span>{m.nickname}</span>
                  <button
                    type="button"
                    className="forum-link"
                    onClick={async () => {
                      if (!(await confirm({ title: `Let ${m.nickname} back in?`, body: "They'll be able to post and reply again.", yes: "Let back in" }))) return;
                      const err = await unbanUser(m.user_id);
                      if (err) return showToast(err);
                      showToast(`${m.nickname} can post again.`);
                      void loadPeople();
                    }}
                  >
                    Let back in
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
      {confirmEl}
    </>
  );
}

export default function ForumPage({ onBack }: { onBack: () => void }) {
  const [view, setView] = useState<View>(readView);
  const [access, setAccess] = useState<boolean | null>(null);
  const [profile, setProfile] = useState<ForumProfile | null | undefined>(undefined);
  const [mod, setMod] = useState(false);
  const [paused, setPaused] = useState(false);
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [names, setNames] = useState(new Map<string, string>());

  useEffect(() => {
    const onHash = () => setView(readView());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    void (async () => {
      const ok = await hasForumAccess();
      setAccess(ok);
      if (!ok) return;
      setProfile(await getMyProfile());
      setMod(await isModerator());
    })();
  }, []);
  useEffect(() => {
    if (access) void getPostsPaused().then(setPaused);
  }, [access, view]);
  useEffect(() => {
    if (!profile || (view.name !== "home" && view.name !== "topic")) return;
    void (async () => {
      const list = await listPosts(view.name === "topic" ? view.topic : undefined);
      setPosts(list);
      setNames(await getNicknames(list.map((p) => p.author_id)));
    })();
  }, [profile, view]);

  let content;
  if (access === null || (access && profile === undefined)) content = null;
  else if (!access) {
    content = (
      <div className="forum-card forum-empty">
        The community forum is coming soon.
      </div>
    );
  } else if (!profile) {
    content = <Join onJoined={setProfile} />;
  } else if (view.name === "post") {
    content = <PostView id={view.id} profile={profile} mod={mod} />;
  } else if (view.name === "new") {
    content = view.topic === "partners" && profile.role !== "supporter"
      ? <div className="forum-card forum-empty">Only partners and supporters can post in Partners' corner.</div>
      : <NewPost topic={view.topic} profile={profile} />;
  } else if (view.name === "mod" && mod) {
    content = <ModView />;
  } else if (view.name === "topic") {
    const info = TOPICS.find((t) => t.id === view.topic)!;
    content = (
      <>
        <button type="button" className="forum-back" onClick={() => go("")}><BackIcon label={`Forum`} /></button>
        <p className="eyebrow"><Icon name={info.emoji} size={14} /> Topic</p>
        <h1>{info.title}</h1>
        <p className="intro">{info.blurb}</p>
        {view.topic === "partners" && (
          <p className="forum-hidden" style={{ marginTop: 0, marginBottom: 14 }}>
            {profile.role === "supporter"
              ? PARTNERS_NOTICE
              : "You can read this as a moderator. Only partners and supporters can post or reply here."}
          </p>
        )}
        {!profile.banned && (view.topic !== "partners" || profile.role === "supporter") && (
          <button type="button" className="forum-btn forum-btn--full" style={{ marginBottom: 16 }} onClick={() => go(`/new/${view.topic}`)}>
            + New post
          </button>
        )}
        <PostList posts={posts} names={names} />
      </>
    );
  } else {
    const topics = TOPICS.filter((t) => t.id !== "partners" || profile.role === "supporter" || mod);
    content = (
      <>
        <button type="button" className="forum-back" onClick={onBack}><BackIcon label={`Community`} /></button>
        <p className="eyebrow">Community forum</p>
        <h1>Talk to people who get it</h1>
        <p className="intro">
          You're here as <strong>{profile.nickname}</strong>. Share how you're doing, ask questions and support each other.
        </p>
        {mod && (
          <button type="button" className="forum-btn forum-btn--ghost forum-btn--full" style={{ marginBottom: 14 }} onClick={() => { try { sessionStorage.removeItem("hb-mod-from"); } catch { /* ignore */ } go("/mod"); }}>
            Moderator tools
          </button>
        )}
        <div className="forum-list" style={{ marginBottom: 24 }}>
          {topics.map((t) => (
            <button key={t.id} type="button" className="forum-card forum-topic" onClick={() => go(`/t/${t.id}`)}>
              <span className="forum-topic__emoji" aria-hidden="true"><Icon name={t.emoji} size={24} /></span>
              <span className="forum-topic__text">
                <strong>{t.title}</strong>
                <span>{t.blurb}</span>
              </span>
              <span className="forum-topic__arrow" aria-hidden="true">›</span>
            </button>
          ))}
        </div>
        <h2 style={{ margin: "0 4px 10px", fontSize: "1.2rem" }}>Latest conversations</h2>
        <PostList posts={posts.slice(0, 8)} names={names} />
        <div style={{ height: 18 }} />
        <SupportCard />
      </>
    );
  }

  return (
    <section className="forum" aria-label="Community forum">
      <style>{STYLES}</style>
      {DEMO && <p className="forum-hidden" style={{ marginTop: 0, marginBottom: 12 }}>Preview: sample posts, nothing is shared.</p>}
      {paused && profile && view.name !== "mod" && (
        <p className="forum-paused" role="status">
          {mod
            ? "New posts are paused. Members can read but not post. Turn it off in Moderator tools."
            : "New posts are paused for a little while. You can still read and send love."}
        </p>
      )}
      {content}
    </section>
  );
}
