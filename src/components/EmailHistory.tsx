import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { FB_STYLES } from "./Feedback";
import { KIND_LABEL, listEmailLog, refreshEmailStatuses, type EmailLogRow, type EmailStatus } from "../lib/emailHistory";

/* Email history (moderators): what's been sent to whom, whether it arrived, and whether they tapped a link. */

const when = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const STATUS: Record<EmailStatus, { label: string; cls: string }> = {
  sending: { label: "Sending", cls: "" },
  sent: { label: "Sent", cls: "" },
  delivered: { label: "Delivered", cls: "eh-pill--ok" },
  delayed: { label: "Delayed", cls: "eh-pill--warn" },
  bounced: { label: "Didn't arrive", cls: "eh-pill--bad" },
  complained: { label: "Marked as junk", cls: "eh-pill--bad" },
  failed: { label: "Didn't send", cls: "eh-pill--bad" },
};

const titleOf = (r: EmailLogRow) => (r.kind === "news" ? r.subject : KIND_LABEL[r.kind]);
const groupKey = (r: EmailLogRow) => (r.kind === "news" ? `news:${r.news_id ?? r.subject}` : r.kind);
const isBad = (s: EmailStatus) => s === "bounced" || s === "complained" || s === "failed";

const STYLES = `
  .eh-search { width: 100%; box-sizing: border-box; min-height: 46px; margin: 4px 0 6px; padding: 10px 14px; border-radius: 14px; border: 1px solid rgba(160, 138, 110, 0.35); background: #fffdf9; font: inherit; font-size: 16px; color: #33291f; }
  .eh-open { display: block; width: 100%; padding: 0; border: 0; background: none; text-align: left; font: inherit; color: inherit; cursor: pointer; }
  .eh-open strong { display: block; font-size: 0.98rem; color: #33291f; }
  .eh-sub { display: block; margin-top: 3px; font-size: 0.86rem; color: #7a6d60; line-height: 1.4; }
  .eh-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .eh-pill { display: inline-block; padding: 3px 10px; border-radius: 999px; background: #efe9de; color: #5c4f40; font-size: 0.78rem; font-weight: 700; }
  .eh-pill--ok { background: #e6ead8; color: #4f5536; }
  .eh-pill--warn { background: #f6ead3; color: #8a6420; }
  .eh-pill--bad { background: #f6dfdf; color: #9a3f4a; }
  .eh-pill--tap { background: #f3e3e6; color: #a65d68; }
  .eh-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 6px 0 14px; }
  .eh-stat { padding: 10px 6px; border-radius: 14px; background: #f6f1e8; text-align: center; }
  .eh-stat b { display: block; font-size: 1.2rem; color: #33291f; }
  .eh-stat span { font-size: 0.74rem; color: #7a6d60; }
  .fb-inbox-head .fb-link { white-space: nowrap; flex: none; }
  .eh-help { margin: 18px 0 0; font-size: 0.82rem; line-height: 1.5; color: #8a7a68; }
`;

function Pills({ r }: { r: EmailLogRow }) {
  const s = STATUS[r.status];
  return (
    <span className="eh-tags">
      <span className={`eh-pill ${s.cls}`}>{r.from_records ? "Sent" : s.label}</span>
      {r.clicked_at && <span className="eh-pill eh-pill--tap">Tapped a link {when(r.clicked_at)}</span>}
    </span>
  );
}

type View = { tab: "people" } | { tab: "emails" } | { tab: "person"; email: string } | { tab: "email"; key: string };

export function EmailHistorySheet({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<EmailLogRow[] | null | "loading">("loading");
  const [view, setView] = useState<View>({ tab: "people" });
  const [search, setSearch] = useState("");

  useEffect(() => {
    let live = true;
    void listEmailLog().then((r) => live && setRows(r));
    // Check for delivery updates in the background, then show them.
    void refreshEmailStatuses().then(() => listEmailLog()).then((r) => live && r && setRows(r));
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      live = false;
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const list = Array.isArray(rows) ? rows : [];
  const people = useMemo(() => {
    const m = new Map<string, { email: string; name: string; rows: EmailLogRow[] }>();
    for (const r of list) {
      const k = r.to_email.toLowerCase();
      const p = m.get(k) ?? { email: r.to_email, name: "", rows: [] };
      if (!p.name && r.first_name) p.name = r.first_name;
      p.rows.push(r);
      m.set(k, p);
    }
    return [...m.values()];
  }, [list]);
  const emails = useMemo(() => {
    const m = new Map<string, { key: string; title: string; kind: string; rows: EmailLogRow[] }>();
    for (const r of list) {
      const k = groupKey(r);
      const g = m.get(k) ?? { key: k, title: titleOf(r), kind: r.kind, rows: [] };
      g.rows.push(r);
      m.set(k, g);
    }
    return [...m.values()];
  }, [list]);

  const q = search.trim().toLowerCase();
  const back = (tab: "people" | "emails") => (
    <button type="button" className="fb-link" onClick={() => setView({ tab })}>‹ Back</button>
  );

  let content;
  if (view.tab === "person") {
    const p = people.find((x) => x.email.toLowerCase() === view.email);
    content = (
      <>
        <div className="fb-inbox-head">
          <h2 id="eh-title">{p?.name || "No name"}</h2>
          {back("people")}
        </div>
        <p className="fb-intro" style={{ wordBreak: "break-all" }}>{p?.email}</p>
        <ul className="fb-list">
          {(p?.rows ?? []).map((r) => (
            <li key={r.id} className="fb-item">
              <strong style={{ display: "block", color: "#33291f" }}>{titleOf(r)}</strong>
              <span className="eh-sub">{r.kind === "news" ? "News email · " : ""}{when(r.sent_at)}</span>
              <Pills r={r} />
            </li>
          ))}
        </ul>
      </>
    );
  } else if (view.tab === "email") {
    const g = emails.find((x) => x.key === view.key);
    const rs = g?.rows ?? [];
    const delivered = rs.filter((r) => r.status === "delivered").length;
    const bad = rs.filter((r) => isBad(r.status)).length;
    const tapped = rs.filter((r) => r.clicked_at).length;
    content = (
      <>
        <div className="fb-inbox-head">
          <h2 id="eh-title">{g?.title}</h2>
          {back("emails")}
        </div>
        <div className="eh-stats">
          <div className="eh-stat"><b>{rs.length}</b><span>Sent</span></div>
          <div className="eh-stat"><b>{delivered}</b><span>Delivered</span></div>
          <div className="eh-stat"><b>{bad}</b><span>Didn't arrive</span></div>
          <div className="eh-stat"><b>{tapped}</b><span>Tapped a link</span></div>
        </div>
        <ul className="fb-list">
          {rs.map((r) => (
            <li key={r.id} className="fb-item">
              <button type="button" className="eh-open" onClick={() => setView({ tab: "person", email: r.to_email.toLowerCase() })}>
                <strong>{r.first_name || "No name"}</strong>
                <span className="eh-sub" style={{ wordBreak: "break-all" }}>{r.to_email} · {when(r.sent_at)}</span>
              </button>
              <Pills r={r} />
            </li>
          ))}
        </ul>
      </>
    );
  } else {
    const shownPeople = people.filter((p) => !q || p.email.toLowerCase().includes(q) || p.name.toLowerCase().includes(q));
    const shownEmails = emails.filter((g) => !q || g.title.toLowerCase().includes(q));
    content = (
      <>
        <div className="fb-inbox-head">
          <h2 id="eh-title">Email history</h2>
          <button type="button" className="fb-link" onClick={onClose}>Close</button>
        </div>
        <p className="fb-intro">Every email the app has sent, whether it arrived, and whether they tapped a link in it.</p>
        <div className="fb-chips" role="group" aria-label="Show">
          <button type="button" className="fb-chip" aria-pressed={view.tab === "people"} onClick={() => setView({ tab: "people" })}>
            By person ({people.length})
          </button>
          <button type="button" className="fb-chip" aria-pressed={view.tab === "emails"} onClick={() => setView({ tab: "emails" })}>
            By email ({emails.length})
          </button>
        </div>
        <input
          className="eh-search"
          type="search"
          placeholder={view.tab === "people" ? "Search by name or email" : "Search emails"}
          aria-label="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {rows === "loading" && <p className="fb-small">Loading…</p>}
        {rows === null && <p className="fb-error">Couldn't load the history. Please try again.</p>}
        {Array.isArray(rows) && rows.length === 0 && <p className="fb-small">Nothing yet. Emails will show here as they're sent.</p>}
        <ul className="fb-list">
          {view.tab === "people"
            ? shownPeople.map((p) => {
                const last = p.rows[0];
                const bad = p.rows.some((r) => isBad(r.status));
                return (
                  <li key={p.email} className="fb-item">
                    <button type="button" className="eh-open" onClick={() => setView({ tab: "person", email: p.email.toLowerCase() })}>
                      <strong>{p.name || "No name"}</strong>
                      <span className="eh-sub" style={{ wordBreak: "break-all" }}>{p.email}</span>
                      <span className="eh-sub">
                        {p.rows.length} {p.rows.length === 1 ? "email" : "emails"} · last: {titleOf(last)}, {day(last.sent_at)}
                      </span>
                      {bad && (
                        <span className="eh-tags"><span className="eh-pill eh-pill--bad">An email didn't arrive</span></span>
                      )}
                    </button>
                  </li>
                );
              })
            : shownEmails.map((g) => {
                const tapped = g.rows.filter((r) => r.clicked_at).length;
                const bad = g.rows.filter((r) => isBad(r.status)).length;
                return (
                  <li key={g.key} className="fb-item">
                    <button type="button" className="eh-open" onClick={() => setView({ tab: "email", key: g.key })}>
                      <strong>{g.title}</strong>
                      <span className="eh-sub">
                        {g.kind === "news" ? "News email · " : ""}
                        {g.rows.length} sent · {tapped} tapped a link{bad ? ` · ${bad} didn't arrive` : ""}
                      </span>
                      <span className="eh-sub">Last sent {day(g.rows[0].sent_at)}</span>
                    </button>
                  </li>
                );
              })}
        </ul>
        <p className="eh-help">
          Delivered means it reached their inbox (it may still be in junk). Emails sent before this page was added only show
          as Sent. We don't track whether emails are opened.
        </p>
      </>
    );
  }

  return createPortal(
    <div className="fb-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="fb-sheet fb-sheet--tall" role="dialog" aria-modal="true" aria-labelledby="eh-title">
        <style>{FB_STYLES + STYLES}</style>
        {content}
      </div>
    </div>,
    document.body,
  );
}
