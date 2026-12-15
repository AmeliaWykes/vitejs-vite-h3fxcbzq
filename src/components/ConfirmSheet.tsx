import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/**
 * The app's own "are you sure?" panel and short bottom messages, used instead of the
 * phone's pop-up boxes (which look out of place and are blocked in some places).
 * Mount <ConfirmHost /> once; then call askConfirm() / showMessage() from anywhere.
 */

export type ConfirmOptions = {
  title: string;
  body?: string;
  /** Text on the main button, e.g. "Remove". */
  yes?: string;
  /** Text on the second button. null = no second button (just "OK"). */
  no?: string | null;
  danger?: boolean;
};

type Ask = ConfirmOptions & { done: (ok: boolean) => void };

const ASK_EVENT = "app-confirm";
const MSG_EVENT = "app-message";

export function askConfirm(options: ConfirmOptions): Promise<boolean> {
  return new Promise((done) => {
    window.dispatchEvent(new CustomEvent<Ask>(ASK_EVENT, { detail: { ...options, done } }));
  });
}

/** Tell the person something, with a single OK button. */
export function tell(title: string, body?: string): Promise<boolean> {
  return askConfirm({ title, body, yes: "OK", no: null });
}

export function showMessage(text: string) {
  window.dispatchEvent(new CustomEvent<string>(MSG_EVENT, { detail: text }));
}

const STYLES = `
  .app-sheet-bg { position: fixed; inset: 0; z-index: 10050; background: rgba(51, 41, 31, 0.45); display: flex; align-items: flex-end; justify-content: center; animation: app-sheet-fade 0.15s ease-out; }
  .app-sheet { width: 100%; max-width: 560px; box-sizing: border-box; background: #fbf8f2; border-radius: 28px 28px 0 0; padding: 14px 20px calc(24px + env(safe-area-inset-bottom)); font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif; color: #4a3f33; animation: app-sheet-up 0.2s ease-out; }
  .app-sheet__grab { width: 42px; height: 5px; margin: 0 auto 14px; border-radius: 999px; background: #d8cfbf; }
  .app-sheet h2 { margin: 0 0 6px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.3rem; line-height: 1.3; color: #33291f; }
  .app-sheet p { margin: 0; font-size: 0.95rem; line-height: 1.55; color: #766858; white-space: pre-line; }
  .app-sheet__buttons { display: grid; gap: 8px; margin-top: 18px; }
  .app-sheet__btn { min-height: 50px; padding: 0 22px; border: none; border-radius: 999px; background: #6c7150; color: #fbf8f2; font: inherit; font-size: 0.98rem; font-weight: 700; cursor: pointer; }
  .app-sheet__btn--danger { background: #a65d68; }
  .app-sheet__btn--ghost { background: #fffdf9; color: #33291f; border: 1px solid rgba(125, 129, 93, 0.3); }
  .app-message { position: fixed; left: 50%; bottom: calc(110px + env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 10051; width: max-content; max-width: calc(100% - 40px); box-sizing: border-box; padding: 14px 20px; border-radius: 18px; background: #33291f; color: #fbf8f2; font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif; font-size: 0.95rem; font-weight: 600; line-height: 1.4; text-align: center; box-shadow: 0 18px 40px -18px rgba(51, 41, 31, 0.7); animation: app-message-in 0.2s ease-out; }
  @keyframes app-sheet-fade { from { opacity: 0; } to { opacity: 1; } }
  @keyframes app-sheet-up { from { transform: translateY(24px); } to { transform: translateY(0); } }
  @keyframes app-message-in { from { opacity: 0; transform: translate(-50%, 10px); } to { opacity: 1; transform: translate(-50%, 0); } }
`;

export function ConfirmHost() {
  const [ask, setAsk] = useState<Ask | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const onAsk = (e: Event) =>
      setAsk((current) => {
        current?.done(false);
        return (e as CustomEvent<Ask>).detail;
      });
    const onMsg = (e: Event) => setMessage((e as CustomEvent<string>).detail);
    window.addEventListener(ASK_EVENT, onAsk);
    window.addEventListener(MSG_EVENT, onMsg);
    return () => {
      window.removeEventListener(ASK_EVENT, onAsk);
      window.removeEventListener(MSG_EVENT, onMsg);
    };
  }, []);

  useEffect(() => {
    if (!message) return;
    const t = window.setTimeout(() => setMessage(null), 3500);
    return () => window.clearTimeout(t);
  }, [message]);

  useEffect(() => {
    if (!ask) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask]);

  const close = (ok: boolean) => {
    ask?.done(ok);
    setAsk(null);
  };

  if (!ask && !message) return null;
  return createPortal(
    <>
      <style>{STYLES}</style>
      {ask && (
        <div className="app-sheet-bg" onClick={() => close(false)}>
          <div
            className="app-sheet"
            role="alertdialog"
            aria-modal="true"
            aria-label={ask.title}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="app-sheet__grab" />
            <h2>{ask.title}</h2>
            {ask.body && <p>{ask.body}</p>}
            <div className="app-sheet__buttons">
              <button
                type="button"
                autoFocus
                className={`app-sheet__btn${ask.danger ? " app-sheet__btn--danger" : ""}`}
                onClick={() => close(true)}
              >
                {ask.yes ?? "Yes"}
              </button>
              {ask.no !== null && (
                <button type="button" className="app-sheet__btn app-sheet__btn--ghost" onClick={() => close(false)}>
                  {ask.no ?? "Cancel"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {message && (
        <div className="app-message" role="status">
          {message}
        </div>
      )}
    </>,
    document.body,
  );
}
export { STYLES as SHEET_STYLES };
