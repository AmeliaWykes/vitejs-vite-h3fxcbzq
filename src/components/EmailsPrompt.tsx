import { useEffect, useState } from "react";
import { DEMO, demoMode } from "../lib/demo";
import { duePrompt } from "../lib/feedback";
import { needsMarketingQuestion, setMarketingOptIn } from "../lib/sync";
import { FB_STYLES } from "./Feedback";
import { Icon } from "./Icon";

/**
 * Asked once, on Home, to people who had an account before the news emails box
 * was added at sign-up. Their answer (and these exact words) is saved as a record.
 */
const TITLE = "Would you like news and tips by email?";
const TEXT = "Occasional emails about new features and ideas that might help. You can stop at any time in Account.";
const WORDING = `${TITLE} ${TEXT}`;
const LOCAL_KEY = "hb-emails-question";

function closedHere() {
  try {
    return localStorage.getItem(LOCAL_KEY) === "1";
  } catch {
    return false;
  }
}

function closeHere() {
  try {
    localStorage.setItem(LOCAL_KEY, "1");
  } catch {
    /* private mode */
  }
}

export function HomeEmailsPrompt() {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<null | boolean>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // One card at a time: wait while the feedback question is showing.
    if (closedHere() || duePrompt()) return;
    if (DEMO) {
      setShow(demoMode() === "login");
      return;
    }
    let live = true;
    void needsMarketingQuestion().then((yes) => live && setShow(yes));
    return () => {
      live = false;
    };
  }, []);

  if (!show) return null;

  const answer = async (yes: boolean) => {
    setError(null);
    if (!DEMO) {
      setBusy(true);
      const err = await setMarketingOptIn(yes, WORDING);
      setBusy(false);
      if (err) return setError(err);
    } else {
      try {
        if (yes) localStorage.setItem("hb-demo-marketing", "1");
        else localStorage.removeItem("hb-demo-marketing");
      } catch {
        /* ignore */
      }
    }
    closeHere();
    setDone(yes);
    window.setTimeout(() => setShow(false), 4000);
  };

  const close = () => {
    closeHere();
    setShow(false);
  };

  return (
    <>
      <div className="fb-prompt" role="region" aria-label="Emails from us">
        <span className="fb-prompt__icon" aria-hidden="true"><Icon name="envelope" size={18} color="inherit" /></span>
        <div className="fb-prompt__body" aria-live="polite">
          {done === null ? (
            <>
              <p className="fb-prompt__title">{TITLE}</p>
              <p className="fb-prompt__text">{TEXT}</p>
              <div className="fb-prompt__actions">
                <button type="button" className="fb-prompt__go" disabled={busy} onClick={() => void answer(true)}>Yes please</button>
                <button type="button" className="fb-prompt__later" disabled={busy} onClick={() => void answer(false)}>No thanks</button>
              </div>
              {error && <p className="fb-prompt__text" role="alert" style={{ color: "#9a3d4a", marginTop: 8 }}>{error}</p>}
            </>
          ) : (
            <>
              <p className="fb-prompt__title">{done ? "Thank you, you're signed up" : "No problem"}</p>
              <p className="fb-prompt__text">You can change this any time in Account, under Emails from us.</p>
            </>
          )}
        </div>
        {done === null && (
          <button type="button" className="fb-prompt__close" aria-label="Close" onClick={close}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        )}
      </div>
      <style>{FB_STYLES}</style>
    </>
  );
}
