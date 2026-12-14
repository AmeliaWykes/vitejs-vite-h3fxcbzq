import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { FB_STYLES } from "./Feedback";
import { InfoSheet, type InfoKind } from "./InfoSheet";
import {
  JOINED_LABEL,
  listMembers,
  type Member,
  PHONE_LABEL,
  ROLE_LABEL,
  deleteTesterRequest,
  INVITE_SUBJECT,
  inviteBody,
  inviteGmail,
  inviteGmailWeb,
  inviteMailto,
  listTesterRequests,
  markWaitlisted,
  WAITLIST_SUBJECT,
  waitlistBody,
  markInvited,
  markReminded,
  REMINDER_SUBJECT,
  reminderBody,
  type EmailKind,
  sendTesterRequest,
  type TesterPhone,
  type TesterRequest,
  type TesterRole,
} from "../lib/testers";

/* ---------- the form on the Coming soon page ---------- */

export function TesterForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TesterRole | null>(null);
  const [phone, setPhone] = useState<TesterPhone | null>(null);
  const [message, setMessage] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [trap, setTrap] = useState(""); // hidden from people; bots fill it in
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [sheet, setSheet] = useState<InfoKind | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (trap) return setSent(true);
    if (!name.trim()) return setError("Please add your first name.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError("Please check your email address.");
    if (!role) return setError("Please choose the option that fits you best.");
    if (!agreed) return setError("Please tick the box so we can email you about testing.");
    setBusy(true);
    const err = await sendTesterRequest({ first_name: name, email, role, phone, message });
    setBusy(false);
    if (err) return setError(err);
    setSent(true);
  };

  if (sent) {
    return (
      <section className="landing-test" aria-live="polite">
        <h2>You're on the list{name.trim() ? `, ${name.trim()}` : ""}</h2>
        <p>Thank you! We'll email you as soon as a tester place opens up. In the meantime, you can follow us on Instagram for updates.</p>
      </section>
    );
  }

  return (
    <section className="landing-test" aria-labelledby="landing-test-title">
      <h2 id="landing-test-title">Join the tester waiting list</h2>
      <p>Our first group of testers is now full. Thank you to everyone who asked! Leave your details and we'll email you if a place opens up.</p>
      <form onSubmit={submit} noValidate>
        <label className="lt-field">
          <span>First name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" maxLength={60} />
        </label>
        <label className="lt-field">
          <span>Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" maxLength={200} />
        </label>
        <fieldset className="lt-field">
          <legend>Which fits you best?</legend>
          <div className="lt-chips">
            {(Object.keys(ROLE_LABEL) as TesterRole[]).map((r) => (
              <button key={r} type="button" className="lt-chip" aria-pressed={role === r} onClick={() => setRole(r)}>
                {ROLE_LABEL[r]}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="lt-field">
          <legend>Your phone <em>(optional)</em></legend>
          <div className="lt-chips">
            {(Object.keys(PHONE_LABEL) as TesterPhone[]).map((p) => (
              <button key={p} type="button" className="lt-chip" aria-pressed={phone === p} onClick={() => setPhone(phone === p ? null : p)}>
                {PHONE_LABEL[p]}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="lt-field">
          <span>Anything you'd like to tell us? <em>(optional)</em></span>
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={1000} />
        </label>
        <label className="lt-trap" aria-hidden="true">
          Leave this empty
          <input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
        </label>
        <label className="lt-consent">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>
            I'm 18 or over and happy for Hatch & Bloom to email me about testing. See our{" "}
            <button type="button" onClick={(e) => { e.preventDefault(); setSheet("privacy"); }}>privacy policy</button>.
          </span>
        </label>
        <button type="submit" className="lt-submit" disabled={busy}>{busy ? "One moment…" : "Join the waiting list"}</button>
        {error && <p className="lt-error" role="alert">{error}</p>}
      </form>
      {sheet && <InfoSheet kind={sheet} onClose={() => setSheet(null)} />}
    </section>
  );
}

export const TESTER_FORM_STYLES = `
  .landing-test { margin: 0 0 22px; padding: 22px 20px; border-radius: 22px; background: #fbf8f2; border: 1px solid rgba(125, 129, 93, 0.18); text-align: left; }
  .landing-test h2 { margin: 0 0 8px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.35rem; color: #33291f; }
  .landing-test > p { margin: 0 0 16px; font-size: 0.95rem; line-height: 1.5; color: #4a4036; }
  .lt-field { display: block; margin: 0 0 14px; padding: 0; border: 0; min-width: 0; }
  .lt-field > span, .lt-field > legend { display: block; margin: 0 0 6px; padding: 0; font-size: 0.88rem; font-weight: 700; color: #4a3f33; }
  .lt-field em { font-style: normal; font-weight: 400; color: #7a6c5c; }
  .lt-field input, .lt-field textarea { width: 100%; box-sizing: border-box; min-height: 48px; padding: 10px 14px; border-radius: 14px; border: 1px solid rgba(160, 138, 110, 0.35); background: #fffdf9; font: inherit; font-size: 16px; color: #33291f; }
  .lt-field textarea { resize: vertical; line-height: 1.4; }
  .lt-chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .lt-chip { min-height: 44px; padding: 0 14px; border-radius: 999px; border: 1px solid rgba(160, 138, 110, 0.35); background: #fffdf9; color: #4a3f33; font: inherit; font-size: 0.9rem; font-weight: 600; cursor: pointer; }
  .lt-chip[aria-pressed="true"] { background: #6c7150; border-color: #6c7150; color: #fbf8f2; }
  .lt-trap { position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden; }
  .lt-consent { display: flex; gap: 10px; align-items: flex-start; margin: 4px 0 16px; font-size: 0.88rem; line-height: 1.45; color: #4a4036; }
  .lt-consent input { flex: none; width: 20px; height: 20px; margin: 2px 0 0; accent-color: #6c7150; }
  .lt-consent button { padding: 0; border: 0; background: none; font: inherit; color: #4f5536; font-weight: 700; text-decoration: underline; cursor: pointer; }
  .lt-submit { width: 100%; min-height: 48px; border: none; border-radius: 999px; background: #4f5536; color: #fbf8f2; font: inherit; font-weight: 700; cursor: pointer; }
  .lt-submit:disabled { opacity: 0.5; cursor: default; }
  .lt-error { margin: 10px 0 0; font-size: 0.9rem; color: #9a3d4a; }
`;

/* ---------- the moderator list, opened from Account ---------- */

export function TesterInbox({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<TesterRequest[] | null | "loading">("loading");
  const [filter, setFilter] = useState<"new" | "invited" | "waiting" | "all">("new");
  const [confirm, setConfirm] = useState("");
  const [copied, setCopied] = useState("");
  const isIphone = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const isComputer = !isIphone && !/Android|Mobi/i.test(navigator.userAgent);
  // iPhone: the Gmail app. Computer: Gmail in a new tab. Android: the phone's own choice of email app.
  const gmailLink = (r: TesterRequest, kind: EmailKind = "invite") =>
    isIphone ? inviteGmail(r, kind) : isComputer ? inviteGmailWeb(r, kind) : inviteMailto(r, kind);
  const waitlisted = async (r: TesterRequest) => {
    const at = await markWaitlisted(r.id);
    if (at) update(r.id, { waitlisted_at: at });
  };
  const reminded = async (r: TesterRequest) => {
    const at = await markReminded(r.id);
    if (at) update(r.id, { reminded_at: at });
  };

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied((c) => (c === key ? "" : c)), 2500);
    } catch {
      setCopied("");
    }
  };

  useEffect(() => {
    void listTesterRequests().then(setRows);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const all = Array.isArray(rows) ? rows : [];
  const waiting = (r: TesterRequest) => r.status === "invited" && !r.joined;
  const list = all.filter((r) => filter === "all" || (filter === "waiting" ? waiting(r) : r.status === filter));
  const count = (s: "new" | "invited") => all.filter((r) => r.status === s).length;
  const shortDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const update = (id: string, change: Partial<TesterRequest> | null) =>
    setRows(all.flatMap((r) => (r.id !== id ? [r] : change ? [{ ...r, ...change }] : [])));

  return createPortal(
    <div className="fb-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="fb-sheet fb-sheet--tall" role="dialog" aria-modal="true" aria-labelledby="tr-title">
        <div className="fb-inbox-head">
          <h2 id="tr-title">Tester requests</h2>
          <button type="button" className="fb-link" onClick={onClose}>Close</button>
        </div>
        <p className="fb-intro">
          People who asked to test from the website. Only moderators can see this. New sign-ups are sent the waiting list email automatically
          within a few minutes. If one hasn't gone, <strong>Send waiting list email</strong> lets you send it yourself. When a place opens up, <strong>Email invite</strong> sends the code and instructions.
          If nothing opens, use the <strong>Copy</strong> buttons and paste into an email.
          Invited testers who haven't made an account yet show <strong>Send reminder</strong>, a gentle follow-up with the same steps.
        </p>
        <div className="fb-chips" role="group" aria-label="Show">
          {(["new", "invited", "waiting", "all"] as const).map((k) => (
            <button key={k} type="button" className="fb-chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {k === "new"
                ? `New (${count("new")})`
                : k === "invited"
                  ? `Invited (${count("invited")})`
                  : k === "waiting"
                    ? `Not joined yet (${all.filter(waiting).length})`
                    : "All"}
            </button>
          ))}
        </div>
        {rows === "loading" && <p className="fb-small">Loading…</p>}
        {rows === null && <p className="fb-error">Couldn't load requests. Please try again.</p>}
        {Array.isArray(rows) && !list.length && <p className="fb-small">Nothing here yet.</p>}
        <ul className="fb-list">
          {list.map((r) => (
            <li key={r.id} className="fb-item">
              <p className="fb-item__meta">
                {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                {r.status === "invited" ? " · Invited" : ""}
                {r.status === "new" && r.waitlisted_at ? ` · Waiting list email sent ${shortDate(r.waitlisted_at)}` : ""}
                {r.status === "invited" && (r.joined ? " · Joined ✓" : " · Not joined yet")}
                {r.status === "invited" && !r.joined && r.reminded_at ? ` · Reminder sent ${shortDate(r.reminded_at)}` : ""}
              </p>
              <dl>
                <div>
                  <dt>{r.first_name}</dt>
                  <dd>
                    <a href={`mailto:${r.email}`} style={{ color: "#4f5536", wordBreak: "break-all" }}>{r.email}</a>
                  </dd>
                </div>
                <div>
                  <dd>
                    {ROLE_LABEL[r.role]}
                    {r.phone ? ` · ${PHONE_LABEL[r.phone]}` : ""}
                  </dd>
                </div>
                {r.message && (
                  <div>
                    <dd>“{r.message}”</dd>
                  </div>
                )}
              </dl>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 12 }}>
                {r.status === "new" && !r.waitlisted_at && (
                  <>
                    <a className="fb-send" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }} href={gmailLink(r, "waitlist")}
                      onClick={() => void waitlisted(r)}
                      {...(isComputer ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                      {isIphone || isComputer ? "Send waiting list email in Gmail" : "Send waiting list email"}
                    </a>
                    {(isIphone || isComputer) && (
                      <a className="fb-link" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }} href={inviteMailto(r, "waitlist")}
                        onClick={() => void waitlisted(r)}
                      >
                        Mail app
                      </a>
                    )}
                    <button type="button" className="fb-link" onClick={() => { void copy(`${r.id}-wl`, `${WAITLIST_SUBJECT}\n\n${waitlistBody(r)}`); void waitlisted(r); }}>
                      {copied === `${r.id}-wl` ? "Copied ✓" : "Copy waiting list email"}
                    </button>
                  </>
                )}
                {r.status === "new" && r.waitlisted_at && (
                  <>
                    <a className="fb-send" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }} href={gmailLink(r)}
                      {...(isComputer ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                      {isIphone || isComputer ? "Email invite in Gmail" : "Email invite"}
                    </a>
                    {(isIphone || isComputer) && (
                      <a className="fb-link" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }} href={inviteMailto(r)}>
                        Mail app
                      </a>
                    )}
                    <button type="button" className="fb-link" onClick={() => void copy(`${r.id}-msg`, `${INVITE_SUBJECT}\n\n${inviteBody(r)}`)}>
                      {copied === `${r.id}-msg` ? "Copied ✓" : "Copy invite"}
                    </button>
                  </>
                )}
                {waiting(r) && (
                  <>
                    <a className="fb-send" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }} href={gmailLink(r, "reminder")}
                      onClick={() => void reminded(r)}
                      {...(isComputer ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                      {r.reminded_at ? "Send reminder again" : isIphone || isComputer ? "Send reminder in Gmail" : "Send reminder"}
                    </a>
                    {(isIphone || isComputer) && (
                      <a className="fb-link" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }} href={inviteMailto(r, "reminder")}
                        onClick={() => void reminded(r)}
                      >
                        Mail app
                      </a>
                    )}
                    <button type="button" className="fb-link" onClick={() => { void copy(`${r.id}-rem`, `${REMINDER_SUBJECT}\n\n${reminderBody(r)}`); void reminded(r); }}>
                      {copied === `${r.id}-rem` ? "Copied ✓" : "Copy reminder"}
                    </button>
                  </>
                )}
                <button type="button" className="fb-link" onClick={() => void copy(`${r.id}-email`, r.email)}>
                  {copied === `${r.id}-email` ? "Copied ✓" : "Copy email"}
                </button>
                {r.status === "new" && (
                  <button type="button" className="fb-link" onClick={async () => (await markInvited(r.id)) && update(r.id, { status: "invited" })}>
                    Mark as invited
                  </button>
                )}
                <button
                  type="button"
                  className="fb-link fb-link--danger"
                  style={{ marginLeft: "auto" }}
                  onClick={async () => {
                    if (confirm !== r.id) return setConfirm(r.id);
                    if (await deleteTesterRequest(r.id)) update(r.id, null);
                    setConfirm("");
                  }}
                >
                  {confirm === r.id ? "Tap again to delete" : "Delete"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <style>{FB_STYLES}</style>
    </div>,
    document.body,
  );
}

/* ---------- Who's joined (moderators only) ---------- */

function activeLabel(iso: string | null): string {
  if (!iso) return "Not active yet";
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((start(new Date()) - start(new Date(iso))) / 86400000);
  if (days <= 0) return "Active today";
  if (days === 1) return "Active yesterday";
  return `Active ${days} days ago`;
}

export function MembersSheet({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<Member[] | null | "loading">("loading");
  const [filter, setFilter] = useState<"all" | "tester">("all");

  useEffect(() => {
    void listMembers().then(setRows);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const all = Array.isArray(rows) ? rows : [];
  const list = filter === "all" ? all : all.filter((m) => m.joined_with === "tester");
  const weekAgo = Date.now() - 7 * 86400000;
  const newThisWeek = all.filter((m) => new Date(m.joined_at).getTime() >= weekAgo).length;

  return createPortal(
    <div className="fb-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <style>{FB_STYLES}</style>
      <div className="fb-sheet fb-sheet--tall" role="dialog" aria-modal="true" aria-labelledby="wj-title">
        <div className="fb-inbox-head">
          <h2 id="wj-title">Who's joined</h2>
          <button type="button" className="fb-link" onClick={onClose}>Close</button>
        </div>
        <p className="fb-intro">
          Everyone with an account, newest first. Only moderators can see this. It shows first names only, never emails or anything
          from their treatment.
        </p>
        {Array.isArray(rows) && (
          <p className="fb-small" style={{ marginBottom: 12 }}>
            <strong>{all.length}</strong> {all.length === 1 ? "account" : "accounts"} · <strong>{newThisWeek}</strong> new this week
          </p>
        )}
        <div className="fb-chips" role="group" aria-label="Show">
          <button type="button" className="fb-chip" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>Everyone</button>
          <button type="button" className="fb-chip" aria-pressed={filter === "tester"} onClick={() => setFilter("tester")}>
            Testers ({all.filter((m) => m.joined_with === "tester").length})
          </button>
        </div>
        {rows === "loading" && <p className="fb-small">Loading…</p>}
        {rows === null && <p className="fb-error">Couldn't load the list. Please try again.</p>}
        {Array.isArray(rows) && !list.length && <p className="fb-small">No one here yet.</p>}
        <ul className="fb-list">
          {list.map((m, i) => (
            <li key={`${m.joined_at}-${i}`} className="fb-item">
              <p className="fb-item__meta">
                Joined {new Date(m.joined_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
              </p>
              <p style={{ margin: "2px 0 6px", fontWeight: 700, fontSize: "1.02rem", color: "#33291f" }}>{m.first_name}</p>
              <p className="fb-small" style={{ margin: 0 }}>
                {JOINED_LABEL[m.joined_with] ?? "Other"} · {activeLabel(m.last_active)} · Reminders {m.reminders_on ? "on" : "off"}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
