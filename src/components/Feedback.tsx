import { useEffect, useState } from "react";
import { NewsEmailsSheet } from "./NewsEmails";
import { EmailHistorySheet } from "./EmailHistory";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";
import { BackIcon, backCircle } from "./PageBack";
import {
  FEEDBACK_EVENT,
  KIND_LABEL,
  TOPICS,
  deleteFeedback,
  duePrompt,
  listFeedback,
  markPrompt,
  questionsFor,
  sendFeedback,
  type FeedbackKind,
  type FeedbackRow,
} from "../lib/feedback";
import { isModerator } from "../lib/forum";
import { MembersSheet, TesterInbox } from "./Testers";
import { LeavingSheet } from "./Leaving";
import { MOD_OPEN_KEY, SEEN_FEEDBACK_KEY, SEEN_LEAVING_KEY, markSeen } from "./ModeratorAlerts";

/* ---------- the sheet ---------- */

export function FeedbackSheet({ kind, linkedName, onClose }: { kind: FeedbackKind; linkedName?: string; onClose: () => void }) {
  const questions = kind === "general" ? [] : questionsFor(kind, linkedName);
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  const [chips, setChips] = useState<Record<string, string>>({});
  const [texts, setTexts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const answers: Record<string, string> = {};
  if (kind === "general") answers.Message = message;
  else
    for (const q of questions) {
      answers[q.text] = [chips[q.id], texts[q.id]?.trim()].filter(Boolean).join(". ");
    }
  const hasAnything = Object.values(answers).some((a) => a.trim());

  const send = async () => {
    setBusy(true);
    setError("");
    const err = await sendFeedback(kind, answers, kind === "general" ? topic : undefined);
    setBusy(false);
    if (err) setError(err);
    else setSent(true);
  };

  const title = kind === "general" ? "Send feedback" : kind === "day3" ? "Your first few days" : "Two weeks in";
  return createPortal(
    <div className="fb-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="fb-sheet" role="dialog" aria-modal="true" aria-labelledby="fb-title">
        {sent ? (
          <div className="fb-sent">
            <span className="fb-sent__icon" aria-hidden="true"><Icon name="heart" size={26} color="inherit" /></span>
            <h2 id="fb-title">Thank you</h2>
            <p>Every answer is read, and it helps make the app better for everyone going through treatment.</p>
            <button type="button" className="fb-send" onClick={onClose}>Done</button>
          </div>
        ) : (
          <>
            <h2 id="fb-title">{title}</h2>
            <p className="fb-intro">
              {kind === "general"
                ? "Tell us what's working, what isn't, or what you'd love to see."
                : "A few quick questions. Answer as many or as few as you like."}
            </p>

            {kind === "general" ? (
              <>
                <div className="fb-chips" role="group" aria-label="What's it about?">
                  {TOPICS.map((t) => (
                    <button key={t} type="button" className="fb-chip" aria-pressed={topic === t} onClick={() => setTopic(topic === t ? "" : t)}>
                      {t}
                    </button>
                  ))}
                </div>
                <label className="fb-field">
                  <span className="sr-only">Your feedback</span>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={5}
                    maxLength={2000}
                    placeholder={topic === "Something's broken" ? "Which page, and what happened" : "Write as much or as little as you like"}
                  />
                </label>
              </>
            ) : (
              questions.map((q, i) => (
                <div key={q.id} className="fb-q">
                  <p className="fb-q__text"><span>{i + 1}</span>{q.text}</p>
                  {q.chips && (
                    <div className="fb-chips" role="group" aria-label={q.text}>
                      {q.chips.map((c) => (
                        <button
                          key={c}
                          type="button"
                          className="fb-chip"
                          aria-pressed={chips[q.id] === c}
                          onClick={() => setChips({ ...chips, [q.id]: chips[q.id] === c ? "" : c })}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  )}
                  <textarea
                    aria-label={q.text}
                    value={texts[q.id] ?? ""}
                    onChange={(e) => setTexts({ ...texts, [q.id]: e.target.value })}
                    rows={2}
                    maxLength={1000}
                    placeholder={q.placeholder ?? (q.chips ? "Anything to add? (optional)" : "Your answer (optional)")}
                  />
                </div>
              ))
            )}

            <p className="fb-small">
              <Icon name="lock" size={13} color="inherit" /> Only the app's team can read this. Please don't include medical details you'd rather keep private.
            </p>
            {error && <p className="fb-error" role="alert">{error}</p>}
            <div className="fb-actions">
              <button type="button" className="fb-send" disabled={!hasAnything || busy} onClick={() => void send()}>
                {busy ? "Sending…" : "Send"}
              </button>
              <button type="button" className="fb-link" onClick={onClose}>Cancel</button>
            </div>
          </>
        )}
      </div>
      <style>{FB_STYLES}</style>
    </div>,
    document.body,
  );
}

/* ---------- home prompt on day 3 and day 14 ---------- */

export function HomeFeedbackPrompt({ linkedName }: { linkedName?: string }) {
  const [, setTick] = useState(0);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const refresh = () => setTick((n) => n + 1);
    window.addEventListener(FEEDBACK_EVENT, refresh);
    window.addEventListener("ivf-sync-changed", refresh);
    return () => {
      window.removeEventListener(FEEDBACK_EVENT, refresh);
      window.removeEventListener("ivf-sync-changed", refresh);
    };
  }, []);
  const due = duePrompt();
  if (!due && !open) return null;
  const kind = due ?? "day3";
  return (
    <>
      {due && (
        <div className="fb-prompt">
          <span className="fb-prompt__icon" aria-hidden="true"><Icon name="chat" size={18} color="inherit" /></span>
          <div className="fb-prompt__body">
            <p className="fb-prompt__title">{kind === "day3" ? "How are your first few days going?" : "Two weeks in: how's it going?"}</p>
            <p className="fb-prompt__text">{kind === "day3" ? "3 quick questions" : "5 quick questions"} to help make the app better.</p>
            <div className="fb-prompt__actions">
              <button type="button" className="fb-prompt__go" onClick={() => setOpen(true)}>Answer</button>
              <button type="button" className="fb-prompt__later" onClick={() => markPrompt(kind, "snooze")}>Not now</button>
            </div>
          </div>
          <button type="button" className="fb-prompt__close" aria-label="Don't ask again" onClick={() => markPrompt(kind, "dismissed")}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
      )}
      {open && <FeedbackSheet kind={kind} linkedName={linkedName} onClose={() => setOpen(false)} />}
      <style>{FB_STYLES}</style>
    </>
  );
}

/* ---------- Account page card, plus the moderator page ---------- */

export const MOD_PAGE_HASH = "#/account/mod";

export function FeedbackCard({ linkedName }: { linkedName?: string }) {
  const [open, setOpen] = useState(false);
  const [mod, setMod] = useState(false);
  useEffect(() => {
    let live = true;
    void isModerator().then((m) => live && setMod(m));
    return () => {
      live = false;
    };
  }, []);
  return (
    <>
      <div className="share-card">
        <h2>Send feedback</h2>
        <p style={{ marginBottom: 14 }}>Found something broken, got an idea, or something felt wrong? We'd love to hear it.</p>
        <button type="button" className="share-btn share-btn--full" onClick={() => setOpen(true)}>
          Send feedback
        </button>
      </div>
      {mod && (
        <div className="share-card">
          <h2>Moderator tools</h2>
          <p style={{ marginBottom: 14 }}>Only moderators can see this.</p>
          <button
            type="button"
            className="share-btn share-btn--ghost share-btn--full"
            onClick={() => {
              window.location.hash = MOD_PAGE_HASH;
              window.scrollTo({ top: 0 });
            }}
          >
            Open moderator tools
          </button>
        </div>
      )}
      {open && <FeedbackSheet kind="general" linkedName={linkedName} onClose={() => setOpen(false)} />}
    </>
  );
}

const MOD_PAGE_STYLES = `
  .page-back { display: none !important; }
  .mod-group { margin: 22px 0 8px; padding: 0 4px; font-size: 0.74rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #9f6d47; }
  .mod-list { padding: 4px 0 !important; }
  .mod-row { display: flex; align-items: center; gap: 14px; width: 100%; padding: 14px 18px; background: none; border: 0; text-align: left; font: inherit; color: inherit; cursor: pointer; }
  .mod-row + .mod-row { border-top: 1px solid rgba(125,129,93,0.14); }
  .mod-row__icon { display: grid; place-items: center; flex: none; width: 38px; height: 38px; border-radius: 12px; background: rgba(125,129,93,0.12); color: #5f6447; }
  .mod-row__text { flex: 1; min-width: 0; }
  .mod-row__text strong { display: block; font-size: 0.98rem; color: #33291f; }
  .mod-row__text span { display: block; margin-top: 2px; font-size: 0.84rem; color: #7a6d60; line-height: 1.35; }
  .mod-row__chev { flex: none; color: #a99c8e; }
`;

type ModSheet = "feedback" | "testers" | "members" | "leaving" | "news" | "history";

/** Its own page inside Account (#/account/mod), so the Account page stays short. */
export function ModeratorPage() {
  const [mod, setMod] = useState<boolean | null>(null);
  const [sheet, setSheet] = useState<ModSheet | null>(null);
  useEffect(() => {
    let live = true;
    void isModerator().then((m) => {
      if (!live) return;
      setMod(m);
      if (!m) return;
      // Arrived from the Home page alert: open the right list straight away.
      let want = "";
      try {
        want = sessionStorage.getItem(MOD_OPEN_KEY) || "";
        sessionStorage.removeItem(MOD_OPEN_KEY);
      } catch {
        /* ignore */
      }
      if (want === "testers" || want === "feedback" || want === "leaving") setSheet(want);
    });
    return () => {
      live = false;
    };
  }, []);
  // Opening a list counts as having seen what's new in it (for the Home page alert).
  useEffect(() => {
    if (sheet === "feedback") markSeen(SEEN_FEEDBACK_KEY);
    if (sheet === "leaving") markSeen(SEEN_LEAVING_KEY);
  }, [sheet]);
  const back = () => {
    window.location.hash = "#/account";
    window.scrollTo({ top: 0 });
  };
  const forum = () => {
    try {
      sessionStorage.setItem("hb-mod-from", "account");
    } catch {
      /* ignore */
    }
    window.location.hash = "#/forum/mod";
    window.scrollTo({ top: 0 });
  };
  const row = (icon: string, title: string, sub: string, onClick: () => void) => (
    <button type="button" className="mod-row" onClick={onClick}>
      <span className="mod-row__icon"><Icon name={icon} size={20} /></span>
      <span className="mod-row__text">
        <strong>{title}</strong>
        <span>{sub}</span>
      </span>
      <svg className="mod-row__chev" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m9 6 6 6-6 6" />
      </svg>
    </button>
  );
  return (
    <>
      <style>{MOD_PAGE_STYLES}</style>
      <button type="button" onClick={back} className="no-print" style={{ ...backCircle, margin: "0 0 8px" }}>
        <BackIcon label="Account" />
      </button>
      <header>
        <p className="eyebrow">Account</p>
        <h1 className="page-title">Moderator tools</h1>
        <p className="page-intro">Only moderators can see this page.</p>
      </header>
      {mod === null && <div className="share-card"><p style={{ margin: 0 }}>Loading…</p></div>}
      {mod === false && <div className="share-card"><p style={{ margin: 0 }}>This page is for moderators only.</p></div>}
      {mod && (
        <>
          <p className="mod-group">People</p>
          <div className="share-card mod-list">
            {row("people", "Who's joined", "Everyone with an account", () => setSheet("members"))}
            {row("envelope", "Waiting list", "Everyone who has signed up, with a spreadsheet download", () => setSheet("testers"))}
            {row("note", "Why people left", "Reasons given when deleting an account", () => setSheet("leaving"))}
          </div>
          <p className="mod-group">Messages</p>
          <div className="share-card mod-list">
            {row("chat", "Feedback inbox", "What people have told us", () => setSheet("feedback"))}
            {row("pencil", "News emails", "Write and send news to people who said yes", () => setSheet("news"))}
            {row("clock", "Email history", "What's been sent to whom, and whether it arrived", () => setSheet("history"))}
          </div>
          <p className="mod-group">Community</p>
          <div className="share-card mod-list">
            {row("flower", "Forum moderation", "Reports, photos, pausing posts and moderators", forum)}
          </div>
        </>
      )}
      {sheet === "testers" && <TesterInbox onClose={() => setSheet(null)} />}
      {sheet === "members" && <MembersSheet onClose={() => setSheet(null)} />}
      {sheet === "leaving" && <LeavingSheet onClose={() => setSheet(null)} />}
      {sheet === "news" && <NewsEmailsSheet onClose={() => setSheet(null)} />}
      {sheet === "history" && <EmailHistorySheet onClose={() => setSheet(null)} />}
      {sheet === "feedback" && <FeedbackInbox onClose={() => setSheet(null)} />}
    </>
  );
}

const WHO: Record<string, string> = { owner: "Someone in treatment", supporter: "A supporter" };

function FeedbackInbox({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<FeedbackRow[] | null | "loading">("loading");
  const [filter, setFilter] = useState<FeedbackKind | "all">("all");
  const [confirm, setConfirm] = useState("");

  useEffect(() => {
    void listFeedback().then(setRows);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const list = Array.isArray(rows) ? rows.filter((r) => filter === "all" || r.kind === filter) : [];
  const count = (k: FeedbackKind) => (Array.isArray(rows) ? rows.filter((r) => r.kind === k).length : 0);
  return createPortal(
    <div className="fb-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="fb-sheet fb-sheet--tall" role="dialog" aria-modal="true" aria-labelledby="fb-inbox-title">
        <div className="fb-inbox-head">
          <h2 id="fb-inbox-title">Feedback inbox</h2>
          <button type="button" className="fb-link" onClick={onClose}>Close</button>
        </div>
        <p className="fb-intro">Only moderators can see this. Names aren't shown.</p>
        <div className="fb-chips" role="group" aria-label="Show">
          {(["all", "general", "day3", "day14"] as const).map((k) => (
            <button key={k} type="button" className="fb-chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {k === "all" ? "All" : k === "general" ? `Sent anytime (${count(k)})` : k === "day3" ? `Day 3 (${count(k)})` : `Day 14 (${count(k)})`}
            </button>
          ))}
        </div>
        {rows === "loading" && <p className="fb-small">Loading…</p>}
        {rows === null && <p className="fb-error">Couldn't load feedback. Please try again.</p>}
        {Array.isArray(rows) && !list.length && <p className="fb-small">Nothing here yet.</p>}
        <ul className="fb-list">
          {list.map((r) => (
            <li key={r.id} className="fb-item">
              <p className="fb-item__meta">
                {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                {" · "}
                {r.topic || KIND_LABEL[r.kind]}
                {r.role ? ` · ${WHO[r.role]}` : ""}
              </p>
              <dl>
                {Object.entries(r.answers)
                  .filter(([q]) => q !== "Phone")
                  .map(([q, a]) => (
                    <div key={q}>
                      {q !== "Message" && <dt>{q}</dt>}
                      <dd>{a}</dd>
                    </div>
                  ))}
              </dl>
              <p className="fb-item__phone">
                {[r.answers.Phone, r.app_build ? `version ${new Date(r.app_build).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""].filter(Boolean).join(" · ")}
                <button
                  type="button"
                  className="fb-link fb-link--danger"
                  onClick={async () => {
                    if (confirm !== r.id) return setConfirm(r.id);
                    if (await deleteFeedback(r.id)) setRows(Array.isArray(rows) ? rows.filter((x) => x.id !== r.id) : rows);
                    setConfirm("");
                  }}
                >
                  {confirm === r.id ? "Tap again to delete" : "Delete"}
                </button>
              </p>
            </li>
          ))}
        </ul>
      </div>
      <style>{FB_STYLES}</style>
    </div>,
    document.body,
  );
}

export const FB_STYLES = `
  .fb-backdrop { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: flex-end; justify-content: center; background: rgba(40, 30, 20, 0.35); }
  .fb-sheet { width: 100%; max-width: 560px; max-height: 92vh; overflow-y: auto; box-sizing: border-box; padding: 20px 16px 28px; border-radius: 24px 24px 0 0; background: #fbf8f2; }
  .fb-sheet--tall { min-height: 70vh; }
  .fb-sheet h2 { margin: 0; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.4rem; color: #33291f; }
  .fb-intro { margin: 6px 0 14px; font-size: 0.92rem; line-height: 1.45; color: #6a5e50; }
  .fb-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
  .fb-chip { min-height: 36px; padding: 0 12px; border-radius: 999px; border: 1px solid rgba(160, 138, 110, 0.3); background: #fffdf9; color: #4a3f33; font: inherit; font-size: 0.85rem; font-weight: 700; cursor: pointer; }
  .fb-chip[aria-pressed="true"] { background: #6c7150; border-color: #6c7150; color: #fbf8f2; }
  .fb-sheet textarea { width: 100%; box-sizing: border-box; padding: 10px 12px; border-radius: 14px; border: 1px solid rgba(160, 138, 110, 0.35); background: #fffdf9; font: inherit; font-size: 16px; line-height: 1.4; color: #33291f; resize: vertical; }
  .fb-q { margin-bottom: 16px; }
  .fb-q__text { display: flex; gap: 8px; margin: 0 0 8px; font-size: 0.95rem; font-weight: 700; line-height: 1.4; color: #33291f; }
  .fb-q__text span { flex: none; width: 22px; height: 22px; display: grid; place-items: center; border-radius: 50%; background: #e9eddc; color: #4f5536; font-size: 0.75rem; }
  .fb-small { display: flex; gap: 6px; align-items: flex-start; margin: 10px 0 0; font-size: 0.8rem; line-height: 1.4; color: #8a7a68; }
  .fb-small svg { flex: none; margin-top: 2px; }
  .fb-error { margin: 10px 0 0; font-size: 0.88rem; color: #9a3d4a; }
  .fb-actions { display: flex; align-items: center; gap: 12px; margin-top: 16px; }
  .fb-send { min-height: 46px; padding: 0 26px; border: none; border-radius: 999px; background: #6c7150; color: #fbf8f2; font: inherit; font-weight: 700; cursor: pointer; }
  .fb-send:disabled { opacity: 0.45; cursor: default; }
  .fb-link { min-height: 40px; padding: 0 8px; border: none; background: none; color: #7a6c5c; font: inherit; font-size: 0.9rem; font-weight: 700; cursor: pointer; }
  .fb-link--danger { color: #9a3d4a; }
  .fb-sent { text-align: center; padding: 10px 6px; }
  .fb-sent__icon { width: 56px; height: 56px; margin: 0 auto 10px; display: grid; place-items: center; border-radius: 50%; background: #fbe6e9; color: #a65d68; }
  .fb-sent p { margin: 8px 0 18px; font-size: 0.95rem; line-height: 1.5; color: #6a5e50; }
  .fb-prompt { display: flex; gap: 12px; align-items: flex-start; margin: 18px 0 0; padding: 14px 6px 14px 14px; border-radius: 20px; background: #fffdf9; border: 1px solid rgba(160, 138, 110, 0.22); }
  .fb-prompt__icon { flex: none; width: 36px; height: 36px; display: grid; place-items: center; border-radius: 50%; background: #e9eddc; color: #4f5536; }
  .fb-prompt__body { flex: 1; min-width: 0; }
  .fb-prompt__title { margin: 0; font-size: 0.98rem; font-weight: 700; color: #33291f; }
  .fb-prompt__text { margin: 2px 0 10px; font-size: 0.86rem; color: #6a5e50; }
  .fb-prompt__actions { display: flex; gap: 8px; align-items: center; }
  .fb-prompt__go { min-height: 40px; padding: 0 18px; border: none; border-radius: 999px; background: #6c7150; color: #fbf8f2; font: inherit; font-size: 0.9rem; font-weight: 700; cursor: pointer; }
  .fb-prompt__later { min-height: 40px; padding: 0 10px; border: none; background: none; color: #7a6c5c; font: inherit; font-size: 0.9rem; font-weight: 700; cursor: pointer; }
  .fb-prompt__close { flex: none; width: 40px; height: 40px; display: grid; place-items: center; border: none; border-radius: 50%; background: none; color: #a08a6e; cursor: pointer; }
  .fb-inbox-head { display: flex; align-items: center; justify-content: space-between; }
  .fb-list { margin: 10px 0 0; padding: 0; list-style: none; display: grid; gap: 10px; }
  .fb-item { padding: 12px 14px; border-radius: 16px; background: #fffdf9; border: 1px solid rgba(160, 138, 110, 0.2); }
  .fb-item__meta { margin: 0 0 6px; font-size: 0.78rem; font-weight: 700; color: #8a7a68; }
  .fb-item dl { margin: 0; display: grid; gap: 8px; }
  .fb-item dt { font-size: 0.82rem; font-weight: 700; color: #6a5e50; }
  .fb-item dd { margin: 2px 0 0; font-size: 0.95rem; line-height: 1.45; color: #33291f; white-space: pre-wrap; }
  .fb-item__phone { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 8px 0 0; font-size: 0.76rem; color: #a08a6e; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
`;
