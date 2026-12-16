import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { DEMO } from "../lib/demo";
import { FB_STYLES } from "./Feedback";
import {
  NEWS_PICTURES,
  deleteNews,
  listNews,
  newsAudience,
  previewNews,
  saveNews,
  sendNews,
  sendNewsTest,
  type NewsEmail,
  type NewsFields,
} from "../lib/news";

/* News and tips emails (moderators): write, save, preview, test, then send to everyone who said yes. */

const EMPTY: NewsFields = { subject: "", picture: null, body: "", button_label: "", button_url: "" };
const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const STYLES = `
  .nw-input { width: 100%; box-sizing: border-box; min-height: 46px; padding: 10px 12px; border-radius: 14px; border: 1px solid rgba(160, 138, 110, 0.35); background: #fffdf9; font: inherit; font-size: 16px; color: #33291f; }
  .nw-label { display: block; margin: 16px 0 6px; font-size: 0.88rem; font-weight: 700; color: #4a3f33; }
  .nw-label em { font-style: normal; font-weight: 400; color: #8a7a68; }
  .nw-row { display: grid; grid-template-columns: 1fr 1.4fr; gap: 8px; }
  .nw-buttons { display: grid; gap: 8px; margin-top: 18px; }
  .nw-ghost { min-height: 46px; border-radius: 999px; border: 1px solid #6c7150; background: transparent; color: #4f5536; font: inherit; font-weight: 700; cursor: pointer; }
  .nw-ghost:disabled { opacity: 0.45; cursor: default; }
  .nw-preview { width: 100%; height: 620px; margin-top: 12px; border: 1px solid rgba(160, 138, 110, 0.3); border-radius: 16px; background: #f6f1e8; }
  .nw-note { margin: 10px 0 0; padding: 12px 14px; border-radius: 14px; background: #f3efe5; font-size: 0.9rem; line-height: 1.45; color: #4a3f33; }
  .nw-open { width: 100%; text-align: left; font: inherit; cursor: pointer; }
  .nw-open strong { display: block; font-size: 0.98rem; color: #33291f; }
`;

export function NewsEmailsSheet({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<NewsEmail[] | null | "loading">("loading");
  const [editing, setEditing] = useState<NewsEmail | "new" | null>(null);

  const reload = () => void listNews().then(setRows);
  useEffect(() => {
    reload();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return createPortal(
    <div className="fb-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="fb-sheet fb-sheet--tall" role="dialog" aria-modal="true" aria-labelledby="nw-title">
        <style>{FB_STYLES + STYLES}</style>
        {editing ? (
          <Editor
            email={editing === "new" ? null : editing}
            onBack={() => {
              setEditing(null);
              reload();
            }}
          />
        ) : (
          <>
            <div className="fb-inbox-head">
              <h2 id="nw-title">News emails</h2>
              <button type="button" className="fb-link" onClick={onClose}>Close</button>
            </div>
            <p className="fb-intro">
              Emails about new features and tips, sent only to people who said yes. Each one has a one-tap unsubscribe link.
              Never use these for anything about someone's treatment.
            </p>
            <button type="button" className="fb-send" onClick={() => setEditing("new")}>Write a new email</button>
            {rows === "loading" && <p className="fb-small">Loading…</p>}
            {rows === null && <p className="fb-error">Couldn't load your emails. Please try again.</p>}
            {Array.isArray(rows) && rows.length === 0 && <p className="fb-small">No emails yet. Drafts and sent emails will be kept here.</p>}
            <ul className="fb-list">
              {Array.isArray(rows) &&
                rows.map((r) => (
                  <li key={r.id} className="fb-item">
                    <button type="button" className="nw-open fb-link" style={{ padding: 0, minHeight: 0 }} onClick={() => setEditing(r)}>
                      <span className="fb-item__meta" style={{ display: "block" }}>
                        {r.status === "sent"
                          ? `Sent ${r.sent_at ? date(r.sent_at) : ""} to ${r.sent_count ?? 0} ${r.sent_count === 1 ? "person" : "people"}`
                          : r.status === "sending"
                            ? "Sending…"
                            : `Draft · ${date(r.updated_at)}`}
                      </span>
                      <strong>{r.subject || "No subject yet"}</strong>
                    </button>
                  </li>
                ))}
            </ul>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

function Editor({ email, onBack }: { email: NewsEmail | null; onBack: () => void }) {
  const [id, setId] = useState<string | null>(email?.id ?? null);
  const [f, setF] = useState<NewsFields>(email ? { subject: email.subject, picture: email.picture, body: email.body, button_label: email.button_label ?? "", button_url: email.button_url ?? "" } : EMPTY);
  const [sent, setSent] = useState(email?.status === "sent" || email?.status === "sending");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [testArmed, setTestArmed] = useState(false);
  const [audience, setAudience] = useState<{ total: number; fromApp: number; fromWaitlist: number } | null>(null);
  const [deleteArmed, setDeleteArmed] = useState(false);

  const set = (k: keyof NewsFields, v: string | null) => {
    setF((x) => ({ ...x, [k]: v }));
    setDirty(true);
    setPreview(null);
    setAudience(null);
    setTestArmed(false);
  };
  const ready = f.subject.trim() !== "" && f.body.trim() !== "";

  // Saves first if anything changed, then returns the id.
  const ensureSaved = async (): Promise<string | null> => {
    if (id && !dirty) return id;
    const res = await saveNews(id, f);
    if (typeof res === "string") {
      setMsg({ text: res, error: true });
      return null;
    }
    setId(res.id);
    setDirty(false);
    return res.id;
  };

  const run = async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    setMsg(null);
    await fn();
    setBusy("");
  };

  const save = () => run("save", async () => {
    if ((await ensureSaved()) !== null) setMsg({ text: "Saved." });
  });

  const showPreview = () => run("preview", async () => {
    const html = await previewNews(f);
    if (!html) setMsg({ text: DEMO ? "The preview works in your real app." : "Couldn't show the preview. Please try again.", error: !DEMO });
    setPreview(html);
  });

  const test = () => {
    if (!testArmed) return setTestArmed(true);
    void run("test", async () => {
      setTestArmed(false);
      const saved = await ensureSaved();
      if (!saved) return;
      const err = await sendNewsTest(saved);
      setMsg(err ? { text: err, error: true } : { text: "A test copy is on its way to your inbox." });
    });
  };

  const showAudience = () => run("audience", async () => {
    const saved = await ensureSaved();
    if (!saved) return;
    const a = await newsAudience();
    if (typeof a === "string") return setMsg({ text: a, error: true });
    setAudience(a);
  });

  const sendNow = () => run("send", async () => {
    if (!id) return;
    const res = await sendNews(id);
    setAudience(null);
    if (typeof res === "string") return setMsg({ text: res, error: true });
    setSent(true);
    setMsg({ text: `Sent to ${res.sent} ${res.sent === 1 ? "person" : "people"}.${res.failed ? ` ${res.failed} didn't send. Check your Resend dashboard.` : ""}`, error: res.failed > 0 });
  });

  const remove = () => {
    if (!id) return onBack();
    if (!deleteArmed) return setDeleteArmed(true);
    void run("delete", async () => {
      await deleteNews(id);
      onBack();
    });
  };

  return (
    <>
      <div className="fb-inbox-head">
        <h2 id="nw-title">{sent ? "Sent email" : id ? "Edit email" : "New email"}</h2>
        <button type="button" className="fb-link" onClick={onBack}>‹ Back</button>
      </div>
      {sent ? (
        <p className="fb-intro">This email has been sent, so it can't be changed. It's kept here as a record.</p>
      ) : (
        <p className="fb-intro">"Hi [first name]," at the top, the sign-off and the unsubscribe link are added for you.</p>
      )}
      <fieldset disabled={sent || !!busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        <label className="nw-label" htmlFor="nw-subject">Subject</label>
        <input id="nw-subject" className="nw-input" value={f.subject} maxLength={150} onChange={(e) => set("subject", e.target.value)} />

        <span className="nw-label">Picture <em>(optional)</em></span>
        <div className="fb-chips" role="group" aria-label="Picture">
          <button type="button" className="fb-chip" aria-pressed={!f.picture} onClick={() => set("picture", null)}>None</button>
          {NEWS_PICTURES.map((p) => (
            <button key={p.id} type="button" className="fb-chip" aria-pressed={f.picture === p.id} onClick={() => set("picture", p.id)}>{p.label}</button>
          ))}
        </div>

        <label className="nw-label" htmlFor="nw-body">Message <em>(leave a blank line between paragraphs; **like this** for bold)</em></label>
        <textarea id="nw-body" rows={10} value={f.body} maxLength={5000} onChange={(e) => set("body", e.target.value)} />

        <span className="nw-label">Button <em>(optional)</em></span>
        <div className="nw-row">
          <input className="nw-input" placeholder="Button words" aria-label="Button words" value={f.button_label ?? ""} maxLength={40} onChange={(e) => set("button_label", e.target.value)} />
          <input className="nw-input" placeholder="https://…" aria-label="Button link" inputMode="url" value={f.button_url ?? ""} onChange={(e) => set("button_url", e.target.value)} />
        </div>
      </fieldset>

      <div className="nw-buttons">
        <button type="button" className="nw-ghost" disabled={!!busy || (!preview && !ready)} onClick={() => (preview ? setPreview(null) : void showPreview())}>
          {busy === "preview" ? "One moment…" : preview ? "Hide preview" : "Preview"}
        </button>
        {!sent && (
          <>
            <button type="button" className="nw-ghost" disabled={!!busy || !dirty} onClick={() => void save()}>{busy === "save" ? "Saving…" : "Save draft"}</button>
            <button type="button" className="nw-ghost" disabled={!!busy || !ready} onClick={test}>
              {busy === "test" ? "Sending…" : testArmed ? "Tap again to send a test to yourself" : "Send me a test"}
            </button>
            {!audience && (
              <button type="button" className="fb-send" disabled={!!busy || !ready} onClick={() => void showAudience()}>
                {busy === "audience" ? "One moment…" : "Send to everyone who said yes…"}
              </button>
            )}
          </>
        )}
      </div>

      {preview && <iframe className="nw-preview" title="Email preview" srcDoc={preview} sandbox="" />}

      {audience && !sent && (
        <div className="nw-note" role="status">
          {audience.total === 0 ? (
            <p style={{ margin: 0 }}>Nobody has said yes to news emails yet, so there's no one to send this to.</p>
          ) : (
            <>
              <p style={{ margin: "0 0 10px" }}>
                This will send to <strong>{audience.total} {audience.total === 1 ? "person" : "people"}</strong>: {audience.fromApp} with an account and {audience.fromWaitlist} on the waiting list.
                It can't be undone.
              </p>
              <div className="fb-actions" style={{ marginTop: 0 }}>
                <button type="button" className="fb-send" disabled={!!busy} onClick={() => void sendNow()}>
                  {busy === "send" ? "Sending…" : `Send to ${audience.total} now`}
                </button>
                <button type="button" className="fb-link" disabled={!!busy} onClick={() => setAudience(null)}>Cancel</button>
              </div>
            </>
          )}
        </div>
      )}

      {msg && <p className={msg.error ? "fb-error" : "fb-small"} role={msg.error ? "alert" : "status"}>{msg.text}</p>}

      {!sent && (
        <div style={{ marginTop: 18, textAlign: "right" }}>
          <button type="button" className="fb-link fb-link--danger" disabled={!!busy} onClick={remove}>
            {deleteArmed ? "Tap again to delete" : id ? "Delete draft" : "Discard"}
          </button>
        </div>
      )}
    </>
  );
}
