import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { FB_STYLES } from "./Feedback";
import { InfoSheet, type InfoKind } from "./InfoSheet";
import { MARKETING_WORDING } from "../lib/marketingWording";
import {
  JOINED_LABEL,
  listMembers,
  type Member,
  PHONE_LABEL,
  ROLE_LABEL,
  deleteTesterRequest,
  listTesterRequests,
  sendBrandedEmail,
  sendFeaturesTestToMe,
  featuresEveryonePreview,
  sendFeaturesToEveryone,
  type BrandedKind,
  markInvited,
  sendTesterRequest,
  downloadTesterRequests,
  type TesterPhone,
  type TesterRequest,
  type TesterRole,
} from "../lib/testers";

/* ---------- the waiting list pop-up on the Coming soon page ---------- */

const SHARE_URL = "https://www.hatchandbloom.co.uk/";
// Deliberately says nothing about the sender, so sharing never reveals that they're in treatment.
const SHARE_TEXT = "Hatch & Bloom is a gentle companion app for IVF and IUI, coming soon. You can join the waiting list here:";

/** Opens the phone's share menu, or copies the link where there isn't one. */
async function shareHatchAndBloom(): Promise<"shared" | "copied" | "cancelled" | "failed"> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title: "Hatch & Bloom", text: SHARE_TEXT, url: SHARE_URL });
      return "shared";
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return "cancelled";
    }
  }
  try {
    await navigator.clipboard.writeText(`${SHARE_TEXT} ${SHARE_URL}`);
    return "copied";
  } catch {
    return "failed";
  }
}

function ShareWithAFriend() {
  const [note, setNote] = useState<string | null>(null);
  const onShare = async () => {
    const r = await shareHatchAndBloom();
    if (r === "shared") setNote("Thank you for sharing.");
    else if (r === "copied") setNote("Link copied. Paste it into a message to a friend.");
    else if (r === "failed") setNote("Send them to hatchandbloom.co.uk");
  };
  return (
    <div className="wl-share">
      <h3>Know someone going through IVF or IUI?</h3>
      <p>Share Hatch &amp; Bloom with them. The message just recommends the app and doesn't mention you.</p>
      <button type="button" className="wl-share-btn" onClick={onShare}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>
        Share with a friend
      </button>
      {note && <p className="wl-share-note" role="status">{note}</p>}
    </div>
  );
}

export function WaitlistDialog({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [newsEmails, setNewsEmails] = useState(false);
  const [trap, setTrap] = useState(""); // hidden from people; bots fill it in
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [sheet, setSheet] = useState<InfoKind | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !sheet && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, sheet]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (trap) return setSent(true);
    if (!name.trim()) return setError("Please add your first name.");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setError("Please check your email address.");
    if (!agreed) return setError("Please tick the box to confirm you're 18 or over.");
    setBusy(true);
    const err = await sendTesterRequest({ first_name: name, email, role: null, phone: null, message: "", marketing: newsEmails });
    setBusy(false);
    if (err) return setError(err);
    setSent(true);
  };

  return createPortal(
    <div className="wl-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="wl-box" role="dialog" aria-modal="true" aria-labelledby="wl-title">
        <button type="button" className="wl-close" aria-label="Close" onClick={onClose}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        {sent ? (
          <div aria-live="polite">
            <h2 id="wl-title">You're on the list{name.trim() ? `, ${name.trim()}` : ""}</h2>
            <p className="wl-intro">Thank you! We'll email you as soon as Hatch &amp; Bloom is ready. In the meantime, follow @hatchandbloomivf on Instagram for updates.</p>
            <ShareWithAFriend />
            <button type="button" className="lt-submit" onClick={onClose}>Done</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <h2 id="wl-title">Join the waiting list</h2>
            <p className="wl-intro">We'll email you as soon as Hatch &amp; Bloom is ready.</p>
            <label className="lt-field">
              <span>First name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" maxLength={60} autoFocus />
            </label>
            <label className="lt-field">
              <span>Email</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" maxLength={200} />
            </label>
            <label className="lt-trap" aria-hidden="true">
              Leave this empty
              <input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
            </label>
            <label className="lt-consent">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              <span>
                I'm 18 or over and happy for Hatch & Bloom to email me when the app is ready. See our{" "}
                <button type="button" onClick={(e) => { e.preventDefault(); setSheet("privacy"); }}>privacy policy</button>.
              </span>
            </label>
            <label className="lt-consent">
              <input type="checkbox" checked={newsEmails} onChange={(e) => setNewsEmails(e.target.checked)} />
              <span>{MARKETING_WORDING}</span>
            </label>
            <button type="submit" className="lt-submit" disabled={busy}>{busy ? "One moment…" : "Join the waiting list"}</button>
            {error && <p className="lt-error" role="alert">{error}</p>}
          </form>
        )}
      </div>
      {sheet && <InfoSheet kind={sheet} onClose={() => setSheet(null)} />}
    </div>,
    document.body,
  );
}

/** The small card on the Coming soon page that opens the pop-up. */
export function WaitlistCard({ onOpen }: { onOpen: () => void }) {
  return (
    <section className="landing-test" aria-labelledby="landing-test-title">
      <h2 id="landing-test-title">Join the waiting list</h2>
      <p>Hatch &amp; Bloom is coming soon. Leave your name and email and we'll let you know as soon as it's ready to download.</p>
      <button type="button" className="lt-submit" onClick={onOpen}>Join the waiting list</button>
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
  .wl-backdrop { position: fixed; inset: 0; z-index: 9000; background: rgba(51, 41, 31, 0.45); display: flex; align-items: center; justify-content: center; padding: 16px; }
  .wl-box { position: relative; width: 100%; max-width: 420px; max-height: calc(100dvh - 32px); overflow-y: auto; box-sizing: border-box; padding: 26px 22px 22px; border-radius: 24px; background: #fbf8f2; text-align: left; font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif; box-shadow: 0 30px 60px -30px rgba(51, 41, 31, 0.5); }
  .wl-box h2 { margin: 0 36px 6px 0; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.45rem; color: #33291f; }
  .wl-share { margin: 0 0 16px; padding: 16px 16px 14px; border-radius: 18px; background: #f1e1dc; }
  .wl-share h3 { margin: 0 0 4px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.1rem; color: #33291f; }
  .wl-share > p { margin: 0 0 12px; font-size: 0.9rem; line-height: 1.45; color: #4a4036; }
  .wl-share-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 46px; border-radius: 999px; border: 1.5px solid #a65d68; background: #fffdf9; color: #8e4a55; font: inherit; font-weight: 700; cursor: pointer; }
  .wl-share-note { margin: 10px 0 0 !important; font-size: 0.88rem; color: #4f5536; text-align: center; }
  .wl-intro { margin: 0 0 16px; font-size: 0.95rem; line-height: 1.5; color: #4a4036; }
  .wl-close { position: absolute; top: 14px; right: 14px; width: 38px; height: 38px; display: grid; place-items: center; border-radius: 50%; border: 1px solid rgba(125, 129, 93, 0.25); background: #fffdf9; color: #33291f; cursor: pointer; }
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
  // Branded emails send straight away, so the first tap asks to tap again.
  const [armed, setArmed] = useState("");
  const [sending, setSending] = useState("");
  const [sendError, setSendError] = useState<{ id: string; text: string } | null>(null);
  const sendEmail = async (r: TesterRequest, kind: BrandedKind) => {
    const key = `${r.id}-${kind}`;
    if (sending) return;
    if (armed !== key) return setArmed(key);
    setArmed("");
    setSendError(null);
    setSending(key);
    const err = await sendBrandedEmail(r.id, kind);
    setSending("");
    if (err) return setSendError({ id: r.id, text: err });
    const at = new Date().toISOString();
    update(r.id, kind === "invite" ? { status: "invited" } : kind === "reminder" ? { reminded_at: at } : { waitlisted_at: at });
  };
  const sendLabel = (r: TesterRequest, kind: BrandedKind, label: string) =>
    sending === `${r.id}-${kind}` ? "Sending…" : armed === `${r.id}-${kind}` ? "Tap again to send" : label;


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
          <h2 id="tr-title">Waiting list</h2>
          <button type="button" className="fb-link" onClick={onClose}>Close</button>
        </div>
        <p className="fb-intro">
          People who joined the waiting list on the website. Only moderators can see this. Each button sends a
          branded email from hello@hatchandbloom.co.uk straight away. Tap once, then tap again to send.
        </p>
        {Array.isArray(rows) && rows.length > 0 && (
          <button type="button" className="fb-link" style={{ margin: "0 0 12px" }} onClick={() => downloadTesterRequests(rows)}>
            Download everyone as a spreadsheet ({rows.length})
          </button>
        )}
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
                    {[r.role ? ROLE_LABEL[r.role] : "", r.phone ? PHONE_LABEL[r.phone] : ""].filter(Boolean).join(" · ")}
                  </dd>
                </div>
                {r.message && (
                  <div>
                    <dd>“{r.message}”</dd>
                  </div>
                )}
              </dl>
              {r.status === "new" && (
                <div className="tr-buttons">
                  <button type="button" className={r.waitlisted_at ? "tr-btn tr-btn--outline" : "tr-btn"} onClick={() => void sendEmail(r, "waitlist")}>
                    {sendLabel(r, "waitlist", r.waitlisted_at ? "Send waiting list email again" : "Send waiting list email")}
                  </button>
                  <button type="button" className={r.waitlisted_at ? "tr-btn" : "tr-btn tr-btn--outline"} onClick={() => void sendEmail(r, "invite")}>
                    {sendLabel(r, "invite", "Send invite email")}
                  </button>
                </div>
              )}
              {sendError?.id === r.id && (
                <p className="fb-error" role="alert" style={{ margin: "8px 0 0" }}>{sendError.text}</p>
              )}
              {waiting(r) && (
                <div className="tr-buttons">
                  <button type="button" className="tr-btn tr-btn--outline" onClick={() => void sendEmail(r, "reminder")}>
                    {sendLabel(r, "reminder", r.reminded_at ? "Send reminder again" : "Send reminder email")}
                  </button>
                </div>
              )}
              <div className="tr-foot">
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
      <style>{FB_STYLES + TR_STYLES}</style>
    </div>,
    document.body,
  );
}

const TR_STYLES = `
  .tr-buttons { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
  .tr-btn { flex: 1 1 200px; display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 0 18px;
    border-radius: 999px; background: #6c7150; color: #fbf8f2; border: 1.5px solid #6c7150; font-weight: 700; font-size: 0.95rem;
    text-decoration: none; text-align: center; }
  .tr-btn { font-family: inherit; cursor: pointer; }
  .tr-btn--outline { background: transparent; color: #4f5536; }
  .tr-foot { display: flex; align-items: center; gap: 8px; margin-top: 8px; padding-top: 6px; border-top: 1px solid #efe7da; }
  .tr-foot .fb-link { padding: 0; }
`;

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
  // The test email sends straight away, so the first tap asks to tap again.
  const [testState, setTestState] = useState<"" | "armed" | "sending" | "sent">("");
  const [testError, setTestError] = useState("");
  const sendTest = async () => {
    if (testState === "sending") return;
    if (testState !== "armed") return setTestState("armed");
    setTestError("");
    setTestState("sending");
    const err = await sendFeaturesTestToMe();
    if (err) {
      setTestError(err);
      return setTestState("");
    }
    setTestState("sent");
  };
  // Sending to everyone: first show who it's going to, then a final tap sends it.
  const [allNames, setAllNames] = useState<string[] | null>(null);
  const [allState, setAllState] = useState<"" | "loading" | "sending" | "done">("");
  const [allResult, setAllResult] = useState("");
  const showEveryone = async () => {
    setAllResult("");
    setAllState("loading");
    const names = await featuresEveryonePreview();
    setAllState("");
    if (!names) return setAllResult("Couldn't load the list. Please try again.");
    setAllNames(names);
  };
  const sendEveryone = async () => {
    if (allState === "sending") return;
    setAllState("sending");
    const r = await sendFeaturesToEveryone();
    setAllNames(null);
    setAllState("done");
    if (typeof r === "string") return setAllResult(r);
    setAllResult(
      `Sent to ${r.sent} ${r.sent === 1 ? "person" : "people"}.` + (r.failed.length ? ` It didn't send to: ${r.failed.join(", ")}.` : ""),
    );
  };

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
        <div style={{ marginBottom: 14, padding: "12px 14px", borderRadius: 14, background: "#f6f1e8", border: "1px solid #ece3d6" }}>
          <p className="fb-small" style={{ margin: "0 0 8px" }}>
            <strong>"Things you might have missed" email.</strong> Send a test copy to your own email to check it first.
          </p>
          <button type="button" className="fb-chip" onClick={sendTest} disabled={testState === "sending"}>
            {testState === "sending" ? "Sending…" : testState === "armed" ? "Tap again to send" : testState === "sent" ? "Sent. Send another" : "Send me a test copy"}
          </button>
          {testError && <p className="fb-error" style={{ margin: "8px 0 0" }}>{testError}</p>}
          <div style={{ borderTop: "1px solid #ece3d6", margin: "12px 0 0", paddingTop: 12 }}>
            {!allNames && allState !== "done" && (
              <button type="button" className="fb-chip" onClick={showEveryone} disabled={allState === "loading"}>
                {allState === "loading" ? "Checking who…" : "Send to everyone…"}
              </button>
            )}
            {allNames && (
              <>
                <p className="fb-small" style={{ margin: "0 0 8px" }}>
                  This will send to <strong>{allNames.length} {allNames.length === 1 ? "person" : "people"}</strong>: {allNames.join(", ")}.
                  Not linked partners, not you, and not the Tester login.
                </p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button type="button" className="fb-chip" aria-pressed="true" onClick={sendEveryone} disabled={allState === "sending" || !allNames.length}>
                    {allState === "sending" ? "Sending… please keep this open" : `Send to ${allNames.length} now`}
                  </button>
                  {allState !== "sending" && (
                    <button type="button" className="fb-chip" onClick={() => setAllNames(null)}>Cancel</button>
                  )}
                </div>
              </>
            )}
            {allResult && <p className="fb-small" style={{ margin: "8px 0 0" }}>{allResult}</p>}
          </div>
        </div>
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
