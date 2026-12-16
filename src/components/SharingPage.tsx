import { PlanCard } from "./Plan";
import { FeedbackCard, MOD_PAGE_HASH, ModeratorPage } from "./Feedback";
import { LeavingReasons } from "./Leaving";
import { sendLeavingReasons, type LeavingId } from "../lib/leaving";
import { TESTER_FORM_STYLES, WaitlistCard, WaitlistDialog } from "./Testers";
import { otherPersonName } from "../lib/sync";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { DEMO, demoAsPartner, demoLogIn, demoPartner, demoSignUp, demoStartAgain, setDemoAsPartner, setDemoPartner } from "../lib/demo";
import { InfoLinks, InfoSheet, type InfoKind } from "./InfoSheet";
import { askConfirm, tell } from "./ConfirmSheet";
import { PASSWORD_HINT, passwordRuleProblem } from "../lib/passwordCheck";
import { useThemeChoice, type ThemeChoice } from "../lib/theme";
import { AppLockCard } from "./AppLock";
import { Icon } from "./Icon";
import { MARKETING_WORDING } from "../lib/marketingWording";
import {
  DEFAULT_SHARED,
  SHARE_SECTIONS,
  acceptRequest,
  changePassword,
  deleteMyAccount,
  downloadMyData,
  getMarketingOptIn,
  isPartnerMode,
  joinWithCode,
  logIn,
  logOut,
  makeInviteCode,
  removeLink,
  resetWithCode,
  sendResetCode,
  setMarketingOptIn,
  setSharedSections,
  signUp,
  useSync,
  type Link,
  type SectionId,
} from "../lib/sync";

const STYLES = `
  .share-circle { display: flex !important; align-items: center; gap: 12px; margin-top: 16px; text-decoration: none; color: inherit; }
  .share-circle__icon { flex: none; width: 42px; height: 42px; display: grid; place-items: center; border-radius: 50%; background: #e9eddc; color: #4f5536; }
  .share-circle__text { flex: 1; min-width: 0; display: grid; gap: 2px; }
  .share-circle__text strong { font-size: 1rem; color: #33291f; }
  .share-circle__text span { font-size: 0.86rem; line-height: 1.4; color: #7a6c5c; }
  .share-circle__arrow { color: #6c7150; font-size: 1.4rem; }
  .share-v2 { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .share-v2 .eyebrow { color: #9f6d47; font-weight: 700; letter-spacing: 0.16em; font-size: 0.72rem; text-transform: uppercase; margin: 0; }
  .share-v2 .page-title { font-family: "DM Serif Text", Georgia, serif; font-size: 2rem; line-height: 1.15; color: #33291f; margin: 6px 0 6px; font-weight: 400; }
  .share-v2 .page-intro { margin: 0; color: #766858; font-size: 0.98rem; line-height: 1.55; }
  .share-card {
    background: #fffdf9; border: 1px solid rgba(125, 129, 93, 0.16); border-radius: 24px;
    padding: 20px; box-shadow: 0 12px 28px -24px rgba(51, 41, 31, 0.45);
  }
  .share-card h2 { font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.3rem; color: #33291f; margin: 0 0 6px; }
  .share-card p { margin: 0; color: #766858; font-size: 0.93rem; line-height: 1.55; }
  .share-card--blush { background: #fbf1ee; border-color: rgba(181, 99, 111, 0.18); }
  .share-card--sage { background: #f2f3ea; }
  .share-switcher { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border-radius: 999px; background: #f3efe5; margin-bottom: 18px; }
  .share-switcher button { min-height: 38px; border: none; border-radius: 999px; background: transparent; font: inherit; font-weight: 700; font-size: 0.9rem; color: #766858; cursor: pointer; }
  .share-switcher button[aria-pressed="true"] { background: #33291f; color: #fbf8f2; }
  .share-field { display: grid; gap: 6px; margin-bottom: 14px; }
  .share-field span { font-size: 0.86rem; font-weight: 700; color: #33291f; }
  .share-field input {
    min-height: 48px; padding: 0 16px; border-radius: 16px; border: 1px solid rgba(125, 129, 93, 0.28);
    background: #fffdf9; font: inherit; font-size: 1rem; color: #33291f; box-sizing: border-box; width: 100%;
  }
  .share-field input:focus { outline: 2px solid rgba(125, 129, 93, 0.45); outline-offset: 1px; }
  .share-btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; padding: 0 22px;
    border-radius: 999px; border: none; background: #33291f; color: #fbf8f2; font: inherit; font-weight: 700; font-size: 0.98rem; cursor: pointer;
  }
  .share-btn:disabled { opacity: 0.55; cursor: default; }
  .share-btn--full { width: 100%; }
  .share-btn--sage { background: #6c7150; }
  .share-btn--ghost { background: #fffdf9; color: #33291f; border: 1px solid rgba(125, 129, 93, 0.3); }
  .share-btn--text { background: none; color: #a65d68; padding: 0 6px; min-height: 40px; }
  .share-row { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 14px; }
  .share-error { margin-top: 12px !important; padding: 10px 14px; border-radius: 14px; background: #fbeeee; color: #9a3d4a !important; font-weight: 600; }
  .share-note { margin-top: 12px !important; font-size: 0.82rem !important; color: #776a5a !important; }
  .share-code {
    margin: 16px 0 6px; padding: 18px 12px; border-radius: 20px; background: #f3efe5; text-align: center;
    font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif; font-size: 2rem; font-weight: 700; letter-spacing: 0.14em; color: #33291f;
  }
  .share-account { display: flex; align-items: center; gap: 14px; }
  .share-avatar { flex: 0 0 auto; width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; background: #f6e6e2; color: #a65d68; font-family: "DM Serif Text", Georgia, serif; font-size: 1.25rem; }
  .share-account-text { flex: 1; min-width: 0; }
  .share-account-text strong { display: block; color: #33291f; font-size: 1rem; }
  .share-account-text span { display: block; color: #766858; font-size: 0.85rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .share-status { display: inline-flex; align-items: center; gap: 6px; margin-top: 2px; font-size: 0.78rem !important; color: #6c7150 !important; }
  .share-status::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
  .share-list { list-style: none; margin: 14px 0 0; padding: 0; display: grid; }
  .share-item { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-top: 1px solid rgba(125, 129, 93, 0.14); }
  .share-item:first-child { border-top: none; }
  .share-item-text { flex: 1; min-width: 0; }
  .share-item-text strong { display: block; font-size: 0.95rem; color: #33291f; }
  .share-item-text span { display: block; font-size: 0.82rem; color: #776a5a; }
  .share-switch { position: relative; flex: 0 0 auto; width: 50px; height: 30px; border-radius: 999px; border: none; background: #ddd6c9; cursor: pointer; transition: background 0.2s; padding: 0; }
  .share-switch::after { content: ""; position: absolute; top: 3px; left: 3px; width: 24px; height: 24px; border-radius: 50%; background: #fffdf9; box-shadow: 0 2px 6px rgba(51, 41, 31, 0.25); transition: transform 0.2s; }
  .share-switch[aria-checked="true"] { background: #6c7150; }
  .share-switch[aria-checked="true"]::after { transform: translateX(20px); }
  .share-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
  .share-chip { padding: 6px 12px; border-radius: 999px; background: #eceee2; color: #4f543a; font-size: 0.83rem; font-weight: 700; }
  .share-chip--link { border: none; font-family: inherit; cursor: pointer; }
  .share-chip--link:active { transform: scale(0.97); }
  .share-heart { display: inline-grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: #f6e6e2; margin-bottom: 10px; }

  /* Log in / create account */
  .auth-card { padding: 22px 20px 20px; border-radius: 28px; box-shadow: 0 22px 44px -30px rgba(51, 41, 31, 0.55); }
  .auth-card .share-switcher { background: #f1ece1; margin-bottom: 20px; }
  .auth-card .share-switcher button[aria-pressed="true"] { background: #fffdf9; color: #33291f; box-shadow: 0 4px 12px -6px rgba(51, 41, 31, 0.35); }
  .auth-head { margin-bottom: 18px; }
  .auth-head h2 { font-size: 1.45rem; margin-bottom: 4px; }
  .share-field .auth-input { position: relative; display: block; font-weight: 400; font-size: 1rem; }
  .auth-input > svg { position: absolute; left: 15px; top: 50%; transform: translateY(-50%); pointer-events: none; }
  .share-field .auth-input input { padding-left: 46px; background: #fbf8f2; border-color: rgba(125, 129, 93, 0.22); }
  .share-field .auth-input input:focus { background: #fffdf9; outline: none; border-color: #8f9b5d; box-shadow: 0 0 0 3px rgba(143, 155, 93, 0.18); }
  .share-field .auth-input--eye input { padding-right: 52px; }
  .auth-eye {
    position: absolute; right: 6px; top: 50%; transform: translateY(-50%); width: 40px; height: 40px;
    display: grid; place-items: center; border: none; border-radius: 12px; background: none; color: #8a7c6b; cursor: pointer;
  }
  .auth-hint { font-size: 0.78rem !important; font-weight: 500 !important; color: #8a7c6b !important; }
  .auth-consent {
    display: flex; gap: 12px; align-items: flex-start; margin: 4px 0 18px; padding: 12px 14px; border-radius: 16px;
    background: #f4f2ea; font-size: 0.84rem; line-height: 1.5; color: #5c4f40; cursor: pointer;
  }
  .auth-consent input { width: 20px; height: 20px; margin: 1px 0 0; flex: 0 0 auto; accent-color: #6c7150; }
  .auth-consent button { border: none; background: none; padding: 0; font: inherit; font-weight: 700; color: #6c7150; text-decoration: underline; cursor: pointer; }
  .auth-consent--news { margin-top: -8px; background: transparent; border: 1px solid rgba(160, 138, 110, 0.25); }
  .auth-submit { min-height: 52px; background: #6c7150; box-shadow: 0 12px 22px -14px rgba(79, 84, 58, 0.9); }
  .auth-forgot { display: block; margin: 6px auto 0; }
  .auth-trust { list-style: none; margin: 18px 0 0; padding: 0; display: flex; justify-content: center; flex-wrap: wrap; gap: 8px 16px; }
  .auth-trust li { display: inline-flex; align-items: center; gap: 6px; font-size: 0.8rem; font-weight: 600; color: #766858; }
`;

function Heart() {
  return (
    <span className="share-heart" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22">
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="#d77b8f" />
      </svg>
    </span>
  );
}

function prettyCode(code: string) {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

function SectionToggles({ value, onChange }: { value: SectionId[]; onChange: (next: SectionId[]) => void }) {
  return (
    <ul className="share-list">
      {SHARE_SECTIONS.map((s) => {
        const on = value.includes(s.id);
        return (
          <li key={s.id} className="share-item">
            <div className="share-item-text">
              <strong>{s.label}</strong>
              <span>{s.detail}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label={`Share ${s.label}`}
              className="share-switch"
              onClick={() => onChange(on ? value.filter((x) => x !== s.id) : [...value, s.id])}
            />
          </li>
        );
      })}
    </ul>
  );
}

type AuthMode = "signup" | "login" | "forgot" | "reset";

function AuthForms({ initialMode = "signup" }: { initialMode?: "signup" | "login" }) {
  const [mode, setModeRaw] = useState<AuthMode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [newsEmails, setNewsEmails] = useState(false);
  const [accessCode, setAccessCode] = useState("");
  const [sheet, setSheet] = useState<InfoKind | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const setMode = (m: AuthMode) => {
    setModeRaw(m);
    setError(null);
    setInfo(null);
  };

  const run = async (fn: () => Promise<string | null>, onOk?: () => void) => {
    setBusy(true);
    setError(null);
    setInfo(null);
    const err = await fn();
    setBusy(false);
    if (err) setError(err);
    else onOk?.();
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (DEMO) {
      // Preview: any email and password work. Nothing is sent anywhere.
      if (mode === "signup") {
        if (!name.trim()) return setError("Please add your first name, so the person you link with knows it's you.");
        if (!accessCode.trim()) return setError(CODE_NEEDED);
        if (!agreed) return setError("Please tick the box to confirm you're 18 or over and agree to the terms and privacy policy.");
        return demoSignUp(name, newsEmails);
      }
      if (mode === "login") return demoLogIn();
      return setInfo("Resetting a password isn't available in the preview. It works in your real app.");
    }
    if (mode === "forgot") {
      if (!email.includes("@")) return setError("Please enter the email you log in with.");
      return void run(() => sendResetCode(email), () => {
        setPassword("");
        setCode("");
        setModeRaw("reset");
      });
    }
    if (mode === "reset") {
      if (code.replace(/\s/g, "").length < 6) return setError("Please enter the 6-digit code from the email.");
      const rule = passwordRuleProblem(password);
      if (rule) return setError(rule);
      return void run(() => resetWithCode(email, code, password));
    }
    if (mode === "signup" && !name.trim()) return setError("Please add your first name, so the person you link with knows it's you.");
    if (mode === "signup" && !accessCode.trim()) return setError(CODE_NEEDED);
    if (mode === "signup" && !agreed) return setError("Please tick the box to confirm you're 18 or over and agree to the terms and privacy policy.");
    if (mode === "signup") {
      const rule = passwordRuleProblem(password);
      if (rule) return setError(rule);
    } else if (!password) return setError("Please enter your password.");
    void run(() => (mode === "signup" ? signUp(name, email, password, accessCode, newsEmails) : logIn(email, password)));
  };

  const recovering = mode === "forgot" || mode === "reset";

  const eye = (
    <button
      type="button"
      className="auth-eye"
      aria-label={showPassword ? "Hide password" : "Show password"}
      aria-pressed={showPassword}
      onClick={() => setShowPassword((v) => !v)}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
        <circle cx="12" cy="12" r="2.8" />
        {showPassword && <path d="M4 20 20 4" />}
      </svg>
    </button>
  );
  const heads: Record<AuthMode, [string, string]> = {
    login: ["Welcome back", "Log in to pick up where you left off."],
    signup: ["Create your account", "It only takes a minute, and your information is backed up safely."],
    forgot: ["Forgotten your password?", "Enter the email you log in with and we'll send you a 6-digit code to set a new password."],
    reset: ["Check your email", `We've sent a 6-digit code to ${email.trim()}. It can take a minute to arrive, so check your spam folder too.`],
  };

  return (
    <div className="share-card auth-card">
      {!recovering && (
        <div className="share-switcher" role="group" aria-label="Log in or create an account">
          {(initialMode === "login" ? (["login", "signup"] as const) : (["signup", "login"] as const)).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {m === "login" ? "Log in" : "Create account"}
            </button>
          ))}
        </div>
      )}
      <div className="auth-head">
        <h2>{heads[mode][0]}</h2>
        <p>{heads[mode][1]}</p>
      </div>
      <form onSubmit={submit} noValidate>
        {mode === "signup" && (
          <label className="share-field">
            <span>Your first name</span>
            <span className="auth-input">
              <Icon name="people" size={19} color="#8a7c6b" />
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" maxLength={60} placeholder="e.g. Sam" />
            </span>
          </label>
        )}
        {mode === "signup" && (
          <label className="share-field">
            <span>Tester or partner code</span>
            <span className="auth-input">
              <Icon name="lock" size={19} color="#8a7c6b" />
              <input
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={40}
                placeholder="From the person who invited you"
              />
            </span>
            <span className="auth-hint">Hatch & Bloom is being tested before launch, so you need a code to join.</span>
          </label>
        )}
        {mode !== "reset" && (
          <label className="share-field">
            <span>Email</span>
            <span className="auth-input">
              <Icon name="envelope" size={19} color="#8a7c6b" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" placeholder="you@example.com" />
            </span>
          </label>
        )}
        {mode === "reset" && (
          <label className="share-field">
            <span>Code from the email</span>
            <span className="auth-input">
              <Icon name="envelope" size={19} color="#8a7c6b" />
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/[^0-9 ]/g, ""))}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                placeholder="123456"
                style={{ letterSpacing: "0.3em", fontWeight: 700 }}
              />
            </span>
          </label>
        )}
        {mode !== "forgot" && (
          <div className="share-field">
            <label htmlFor="auth-password"><span>{mode === "reset" ? "New password" : "Password"}</span></label>
            <span className="auth-input auth-input--eye">
              <Icon name="lock" size={19} color="#8a7c6b" />
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
              />
              {eye}
            </span>
            {mode !== "login" && <span className="auth-hint">{PASSWORD_HINT}</span>}
          </div>
        )}
        {mode === "signup" && (
          <label className="auth-consent">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span>
              I'm 18 or over. I agree to the{" "}
              <button type="button" onClick={(e) => { e.preventDefault(); setSheet("terms"); }}>terms of use</button> and{" "}
              <button type="button" onClick={(e) => { e.preventDefault(); setSheet("privacy"); }}>privacy policy</button>, and consent to
              Hatch & Bloom storing the health information I add, so the app can work.
            </span>
          </label>
        )}
        {mode === "signup" && (
          <label className="auth-consent auth-consent--news">
            <input type="checkbox" checked={newsEmails} onChange={(e) => setNewsEmails(e.target.checked)} />
            <span>{MARKETING_WORDING}</span>
          </label>
        )}
        {sheet && <InfoSheet kind={sheet} onClose={() => setSheet(null)} />}
        <button type="submit" className="share-btn share-btn--full auth-submit" disabled={busy}>
          {busy
            ? "One moment…"
            : { signup: "Create account", login: "Log in", forgot: "Email me a code", reset: "Set new password" }[mode]}
        </button>
        {error && <p className="share-error" role="alert">{error}</p>}
        {info && <p className="share-note" role="status">{info}</p>}

        {mode === "login" && (
          <button type="button" className="share-btn share-btn--text auth-forgot" onClick={() => setMode("forgot")}>
            Forgotten your password?
          </button>
        )}
        {mode === "reset" && (
          <button
            type="button"
            className="share-btn share-btn--text share-btn--full"
            style={{ marginTop: 8 }}
            disabled={busy}
            onClick={() => void run(() => sendResetCode(email), () => setInfo("We've sent a new code."))}
          >
            Send a new code
          </button>
        )}
        {recovering && (
          <button type="button" className="share-btn share-btn--text share-btn--full" onClick={() => setMode("login")}>
            Back to log in
          </button>
        )}
      </form>
    </div>
  );
}

const CODE_NEEDED = "Please enter the tester or partner code you were given. Hatch & Bloom isn't open to everyone yet.";

/** Small reassurances under the login card. */
function AuthTrust() {
  return (
    <ul className="auth-trust">
      <li><Icon name="lock" size={15} color="#6c7150" /> Private and secure</li>
      <li><Icon name="leaf" size={15} color="#6c7150" /> Stored in the EU</li>
      <li><Icon name="heart" size={15} color="#b5636f" /> You choose what's shared</li>
    </ul>
  );
}

function ChangePassword() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  if (!open) {
    return (
      <>
        <button type="button" className="share-btn share-btn--ghost share-btn--full" onClick={() => { setOpen(true); setMsg(null); }}>
          Change password
        </button>
        {msg && <p className="share-note" role="status" style={{ marginTop: 4 }}>{msg.text}</p>}
      </>
    );
  }
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const rule = passwordRuleProblem(password);
    if (rule) return setMsg({ text: rule, error: true });
    setBusy(true);
    const err = await changePassword(password);
    setBusy(false);
    if (err) return setMsg({ text: err, error: true });
    setPassword("");
    setOpen(false);
    setMsg({ text: "Password changed." });
  };
  return (
    <form onSubmit={save} noValidate style={{ marginTop: 14 }}>
      <label className="share-field">
        <span>New password</span>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" placeholder={PASSWORD_HINT} />
      </label>
      <div className="share-row" style={{ marginTop: 0 }}>
        <button type="submit" className="share-btn" disabled={busy} style={{ flex: 1 }}>
          {busy ? "One moment…" : "Save password"}
        </button>
        <button type="button" className="share-btn share-btn--ghost" onClick={() => { setOpen(false); setPassword(""); setMsg(null); }}>
          Cancel
        </button>
      </div>
      {msg?.error && <p className="share-error" role="alert">{msg.text}</p>}
    </form>
  );
}

function AccountCard() {
  const s = useSync();
  const email = s.session?.user.email ?? "";
  const name = s.myName || email.split("@")[0];
  const status =
    s.status === "offline"
      ? "Offline: changes will sync when you're back online"
      : s.status === "error"
        ? "Couldn't sync just now. We'll keep trying."
        : s.status === "syncing"
          ? "Syncing…"
          : "Backed up and in sync";
  return (
    <div className="share-card">
      <div className="share-account">
        <span className="share-avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
        <div className="share-account-text">
          <strong>{name}</strong>
          <span>{email}</span>
          <p className="share-status">{status}</p>
        </div>
      </div>
    </div>
  );
}

function Busy({ children }: { children: (run: (fn: () => Promise<string | null>) => void, busy: boolean, error: string | null) => ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<string | null>) => {
    setBusy(true);
    setError(null);
    void fn().then((err) => {
      setBusy(false);
      setError(err);
    });
  };
  return <>{children(run, busy, error)}</>;
}

function InviteCard() {
  const s = useSync();
  const [copied, setCopied] = useState(false);
  const code = s.inviteCode;
  const share = async () => {
    if (!code) return;
    const text = `Join me on Hatch & Bloom 💛 Open the app, tap "I'm supporting someone" (or About me, then Sharing) and enter this code: ${prettyCode(code)}`;
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // share sheet closed
    }
  };
  return (
    <Busy>
      {(run, busy, error) => (
        <div className="share-card share-card--blush">
          <Heart />
          <h2>Invite someone</h2>
          <p>Send them a code to type into the app on their phone. You'll get a request to accept before they can see anything.</p>
          {code ? (
            <>
              <div className="share-code" aria-label={`Your code is ${code.split("").join(" ")}`}>{prettyCode(code)}</div>
              <p className="share-note" style={{ textAlign: "center", marginTop: 0 }}>
                Works for 7 days, until {new Date(s.inviteExpires!).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}
              </p>
              <div className="share-row">
                <button type="button" className="share-btn" style={{ flex: 1 }} onClick={() => void share()}>
                  {copied ? "Copied ✓" : "Send code"}
                </button>
                <button
                  type="button"
                  className="share-btn share-btn--ghost"
                  disabled={busy}
                  onClick={() => run(async () => (await makeInviteCode()).error ?? null)}
                >
                  New code
                </button>
              </div>
            </>
          ) : (
            <div className="share-row">
              <button
                type="button"
                className="share-btn share-btn--full"
                disabled={busy}
                onClick={() => run(async () => (await makeInviteCode()).error ?? null)}
              >
                {busy ? "One moment…" : "Get a code"}
              </button>
            </div>
          )}
          {error && <p className="share-error" role="alert">{error}</p>}
        </div>
      )}
    </Busy>
  );
}

function JoinCard() {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (code.replace(/[^a-z0-9]/gi, "").length < 8) return setError("The code has 8 letters and numbers, like ABCD-2345.");
    const ok = await askConfirm({
      title: "Join them?",
      body: "Once they accept, this phone will show the information they choose to share with you, instead of anything you've added yourself.",
      yes: "Send request",
    });
    if (!ok) return;
    setBusy(true);
    setError(null);
    const res = await joinWithCode(code);
    setBusy(false);
    if (res.error) setError(res.error);
  };
  return (
    <div className="share-card share-card--sage">
      <h2>Got a code?</h2>
      <p>If someone has sent you a code, type it in here to ask to join them.</p>
      <form onSubmit={submit} style={{ marginTop: 14 }}>
        <label className="share-field">
          <span>Code</span>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="ABCD-2345"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={12}
            style={{ letterSpacing: "0.12em", fontWeight: 700 }}
          />
        </label>
        <button type="submit" className="share-btn share-btn--sage share-btn--full" disabled={busy}>
          {busy ? "One moment…" : "Ask to join"}
        </button>
        {error && <p className="share-error" role="alert">{error}</p>}
      </form>
    </div>
  );
}

function RequestCard({ link }: { link: Link }) {
  const [sections, setSections] = useState<SectionId[]>(DEFAULT_SHARED);
  return (
    <Busy>
      {(run, busy, error) => (
        <div className="share-card share-card--blush">
          <Heart />
          <h2>{link.name} wants to join you</h2>
          <p>Choose what {link.name} can see. They can also add things in these sections. You can change this at any time.</p>
          <SectionToggles value={sections} onChange={setSections} />
          <div className="share-row">
            <button type="button" className="share-btn" style={{ flex: 2 }} disabled={busy} onClick={() => run(() => acceptRequest(link, sections))}>
              Accept
            </button>
            <button
              type="button"
              className="share-btn share-btn--ghost"
              style={{ flex: 1 }}
              disabled={busy}
              onClick={async () => {
                if (await askConfirm({ title: `Decline ${link.name}'s request?`, yes: "Decline", danger: true })) run(() => removeLink(link));
              }}
            >
              Decline
            </button>
          </div>
          {error && <p className="share-error" role="alert">{error}</p>}
        </div>
      )}
    </Busy>
  );
}

function LinkedPartnerCard({ link }: { link: Link }) {
  const s = useSync();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="share-card">
      <Heart />
      <h2>Sharing with {link.name}</h2>
      <p>{link.name} can see and add to the sections switched on below, and leave you notes on your home page.</p>
      <SectionToggles
        value={s.sections}
        onChange={(next) => {
          setError(null);
          void setSharedSections(next).then(setError);
        }}
      />
      {error && <p className="share-error" role="alert">{error}</p>}
      <div className="share-row">
        <button
          type="button"
          className="share-btn share-btn--text"
          onClick={async () => {
            if (
              await askConfirm({
                title: `Stop sharing with ${link.name}?`,
                body: "They won't see any of your information any more.",
                yes: "Stop sharing",
                danger: true,
              })
            ) {
              void removeLink(link).then(setError);
            }
          }}
        >
          Stop sharing with {link.name}
        </button>
      </div>
    </div>
  );
}

function JoinedCard({ link, onOpenSection }: { link: Link; onOpenSection?: (section: SectionId) => void }) {
  const s = useSync();
  const pending = link.status === "pending";
  const shared = SHARE_SECTIONS.filter((x) => s.sections.includes(x.id));
  return (
    <div className={`share-card ${pending ? "share-card--sage" : "share-card--blush"}`}>
      <Heart />
      <h2>{pending ? `Waiting for ${link.name}` : `You're supporting ${link.name}`}</h2>
      {pending ? (
        <p>We've sent {link.name} your request. Once they accept, their shared information will appear in the app.</p>
      ) : shared.length ? (
        <>
          <p>{link.name} is sharing these with you. Tap one to open it. You can add things to them too.</p>
          <div className="share-chips">
            {shared.map((x) => (
              <button key={x.id} type="button" className="share-chip share-chip--link" onClick={() => onOpenSection?.(x.id)}>
                {x.label} ›
              </button>
            ))}
            <span className="share-chip" style={{ background: "#f6e6e2", color: "#a65d68" }}>Support notes</span>
          </div>
        </>
      ) : (
        <p>{link.name} hasn't switched on any sections yet. You can still leave them a note on the home page.</p>
      )}
      <div className="share-row">
        <button
          type="button"
          className="share-btn share-btn--text"
          onClick={async () => {
            const ok = await askConfirm(
              pending
                ? { title: "Cancel your request?", yes: "Cancel request", no: "Keep it", danger: true }
                : { title: `Unlink from ${link.name}?`, body: "Their information will be removed from this phone.", yes: "Unlink", danger: true },
            );
            if (ok) void removeLink(link);
          }}
        >
          {pending ? "Cancel request" : `Unlink from ${link.name}`}
        </button>
      </div>
    </div>
  );
}

/** Preview only: pretend to link with someone, so the partner features can be seen. */
function DemoPartnerCard() {
  const current = demoPartner();
  const [name, setName] = useState("");
  return (
    <div className="share-card">
      <p className="share-note" style={{ marginTop: 0 }}>
        Preview: real linking works in your app. Here you can pretend to link with someone, to see the partner features.
      </p>
      {current ? (
        <>
          <p style={{ margin: "12px 0", fontWeight: 700, color: "#33291f" }}>You're linked with {current} (pretend).</p>
          <button type="button" className="share-btn share-btn--sage share-btn--full" onClick={() => setDemoAsPartner(!demoAsPartner())}>
            {demoAsPartner() ? "Back to your side" : `See ${current}'s side of the app`}
          </button>
          <button type="button" className="share-btn share-btn--full" style={{ marginTop: 10 }} onClick={() => setDemoPartner("")}>Unlink {current}</button>
        </>
      ) : (
        <form
          style={{ marginTop: 12 }}
          onSubmit={(e) => {
            e.preventDefault();
            setDemoPartner(name.trim() || "Sam");
          }}
        >
          <label className="share-field">
            <span>Their first name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Sam" maxLength={30} />
          </label>
          <button type="submit" className="share-btn share-btn--sage share-btn--full">Link a pretend partner</button>
        </form>
      )}
    </div>
  );
}

export default function SharingPage({ onOpenSection }: { onOpenSection?: (section: SectionId) => void }) {
  const s = useSync();
  const requests = s.partners.filter((l) => l.status === "pending");
  const linked = s.partners.filter((l) => l.status === "accepted");

  return (
    <section className="share-v2" aria-labelledby="share-title">
      <style>{STYLES}</style>
      <header>
        <p className="eyebrow">Sharing</p>
        <h1 id="share-title" className="page-title">
          {isPartnerMode(s) ? "Your link" : "Share with someone"}
        </h1>
        <p className="page-intro">
          {s.session
            ? "Keep each other up to date. You choose exactly what's shared."
            : "Create an account to back up your information and invite your partner, a friend or family member. You choose exactly what they can see."}
        </p>
      </header>

      {DEMO ? (
        <DemoPartnerCard />
      ) : !s.ready ? null : !s.session ? (
        <AuthForms />
      ) : (
        <>
          {s.joined ? (
            <JoinedCard link={s.joined} onOpenSection={onOpenSection} />
          ) : (
            <>
              {requests.map((l) => (
                <RequestCard key={l.id} link={l} />
              ))}
              {linked.map((l) => (
                <LinkedPartnerCard key={l.id} link={l} />
              ))}
              {!linked.length && !requests.length && (
                <>
                  <InviteCard />
                  <JoinCard />
                </>
              )}
            </>
          )}
        </>
      )}

      <a className="share-card share-circle" href="#/circle">
        <span className="share-circle__icon" aria-hidden="true"><Icon name="people" size={20} color="inherit" /></span>
        <span className="share-circle__text">
          <strong>Support circle</strong>
          <span>Keep family and friends updated by WhatsApp or text. They don't need the app.</span>
        </span>
        <span aria-hidden="true" className="share-circle__arrow">›</span>
      </a>
    </section>
  );
}

/** Shown on a partner's phone in place of a section that hasn't been shared. */
export function NotShared({ what, name }: { what: string; name: string }) {
  return (
    <div className="share-v2">
      <style>{STYLES}</style>
      <div className="share-card" style={{ textAlign: "center", padding: "32px 22px" }}>
        <span className="share-heart" aria-hidden="true" style={{ background: "#f3efe5" }}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#8a7c6b" strokeWidth="1.8" strokeLinecap="round">
            <rect x="5" y="11" width="14" height="9" rx="2.5" />
            <path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" />
          </svg>
        </span>
        <h2>Not shared yet</h2>
        <p>{name} hasn't shared {what} with you. They can switch it on in Sharing.</p>
      </div>
    </div>
  );
}

const WELCOME_STYLES = `
  .welcome {
    position: fixed; inset: 0; z-index: 50; overflow-y: auto; -webkit-overflow-scrolling: touch;
    display: flex; flex-direction: column; box-sizing: border-box;
    padding: calc(28px + env(safe-area-inset-top)) 16px calc(28px + env(safe-area-inset-bottom));
    background: #f6f1e8;
    font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif;
  }
  .welcome-inner { width: 100%; max-width: 420px; margin: auto; }
  .welcome-inner--wide { max-width: 1080px; }
  .welcome-logo {
    width: 72px; height: 72px; margin: 0 auto 14px; display: block; border-radius: 22px;
    box-shadow: 0 18px 34px -20px rgba(51, 41, 31, 0.6);
  }
  .welcome h1 { margin: 0; text-align: center; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 2.2rem; color: #33291f; }
  .welcome-tagline { margin: 6px auto 22px; max-width: 290px; text-align: center; color: #766858; font-size: 0.96rem; line-height: 1.5; }
`;

const LANDING_STYLES = `
  .landing { color: #33291f; text-align: center; }
  .lp-hero { max-width: 560px; margin: 0 auto; padding: 12px 0 8px; }
  .landing-kicker { margin: 4px 0 6px; font-size: 0.78rem; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #a65d68; }
  .landing h1 { font-size: 2.4rem; }
  .lp-hero .welcome-tagline { max-width: 340px; font-size: 1.05rem; margin-bottom: 22px; }
  .lp-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
  .lp-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 24px; border-radius: 999px; font: inherit; font-weight: 700; text-decoration: none; cursor: pointer; }
  .lp-btn--main { border: 0; background: #4f5536; color: #fbf8f2; }
  .lp-btn--ghost { border: 1px solid rgba(79, 85, 54, 0.35); background: transparent; color: #4f5536; }
  .lp-section { margin: 44px 0 0; }
  .lp-section > h2, .lp-name h2 { margin: 0 0 12px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.6rem; color: #33291f; }
  .landing-peek {
    --shot: min(260px, 70vw);
    margin: 0 -16px; display: flex;
    /* Side padding so the first and last screens sit in the middle. */
    padding: 4px calc((100% + 32px - var(--shot)) / 2) 14px; gap: 14px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
  .landing-peek::-webkit-scrollbar { display: none; }
  .landing-shot { flex: 0 0 var(--shot); scroll-snap-align: center; margin: 0; }
  .landing-phone { background: #33291f; border-radius: 32px; padding: 7px; box-shadow: 0 22px 40px -28px rgba(51, 41, 31, 0.6); }
  .landing-phone img { display: block; width: 100%; aspect-ratio: 9 / 15; object-fit: cover; object-position: top; border-radius: 26px; background: #f3efe5; }
  .landing-shot figcaption { margin-top: 12px; font-size: 0.92rem; line-height: 1.45; color: #5c5247; }
  .landing-shot figcaption strong { display: block; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.15rem; color: #4f5536; margin-bottom: 2px; }
  .landing-hint { margin: 4px 0 0; font-size: 0.82rem; color: #766858; }
  .lp-two { display: grid; gap: 36px; text-align: left; }
  .lp-name p { margin: 0 0 10px; font-size: 1rem; line-height: 1.6; color: #4a4036; }
  .lp-name strong { color: #4f5536; }
  .lp-expect { list-style: none; margin: 20px 0 0; padding: 18px 0 0; border-top: 1px solid rgba(125, 129, 93, 0.2); }
  .lp-expect li { display: flex; gap: 10px; align-items: flex-start; margin: 0 0 10px; font-size: 0.95rem; line-height: 1.45; color: #4a4036; }
  .lp-expect li svg { flex: none; margin-top: 2px; }
  .lp-two .landing-test { margin: 0; }
  .lp-foot { margin: 40px 0 0; padding: 22px 0 0; border-top: 1px solid rgba(125, 129, 93, 0.2); font-size: 0.92rem; color: #5c5247; }
  .lp-foot a { color: #4f5536; font-weight: 700; }
  .welcome-back { display: inline-flex; align-items: center; min-height: 44px; margin: -8px 0 6px; padding: 0 4px; border: 0; background: none; color: #6c7150; font: inherit; font-weight: 600; cursor: pointer; }
  @media (min-width: 900px) {
    .welcome { padding-left: 32px; padding-right: 32px; }
    .landing h1 { font-size: 3.2rem; }
    .lp-hero { padding-top: 28px; }
    .lp-hero .welcome-tagline { max-width: 520px; font-size: 1.15rem; }
    .lp-section { margin-top: 64px; }
    .landing-peek { display: grid; grid-template-columns: repeat(4, 1fr); gap: 28px; margin: 0; padding: 0; overflow: visible; }
    .landing-shot { flex: none; }
    .landing-hint--swipe { display: none; }
    .lp-two { grid-template-columns: 1fr 1fr; gap: 56px; align-items: start; }
  }
`;

const PEEK = [
  { img: "home", title: "Everything in one place", text: "Where you are in treatment, what's coming up, and notes from the people supporting you." },
  { img: "medication", title: "Every dose, calmly", text: "Reminders, a tick when it's done, and a nudge before you run low." },
  { img: "appointments", title: "Plans you can find", text: "Clinic visits, checklists and the questions you want to ask, all together." },
  { img: "partner", title: "Bring your people along", text: "A partner, friend or family member can follow along and help, from their own phone." },
];

const EXPECT = [
  "Gentle, clear and free of jargon",
  "For couples, same-sex couples, solo parents and supporters",
  "Your information stays private, and you can delete it any time",
  "Supports your clinic plan, never replaces it",
];

const TESTER_KEY = "hb-tester-login";

function wantsLogin() {
  if (window.location.hash === "#login") return true;
  try {
    return localStorage.getItem(TESTER_KEY) === "1";
  } catch {
    return false;
  }
}

/** The public "Coming soon" page people see before launch. */
function ComingSoon({ onTester }: { onTester: () => void }) {
  const base = import.meta.env.BASE_URL;
  const [joining, setJoining] = useState(false);
  const toForm = () => setJoining(true);
  return (
    <div className="landing">
      {joining && <WaitlistDialog onClose={() => setJoining(false)} />}
      <header className="lp-hero">
        <img className="welcome-logo" src={`${base}pwa-192x192.png`} alt="" />
        <p className="landing-kicker">Coming soon</p>
        <h1>Hatch & Bloom</h1>
        <p className="welcome-tagline">A calm IVF companion for you and the people beside you.</p>
        <div className="lp-actions">
          <button type="button" className="lp-btn lp-btn--main" onClick={toForm}>Join the waiting list</button>
          <button type="button" className="lp-btn lp-btn--ghost" onClick={onTester}>Tester log in</button>
        </div>
      </header>

      <section className="lp-section" aria-label="A first look at the app">
        <div className="landing-peek">
          {PEEK.map((p) => (
            <figure className="landing-shot" key={p.img}>
              <div className="landing-phone">
                <img src={`${base}landing/${p.img}.jpg`} alt={`The ${p.title.toLowerCase()} screen, with sample information`} loading="lazy" />
              </div>
              <figcaption>
                <strong>{p.title}</strong>
                {p.text}
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="landing-hint">
          <span className="landing-hint--swipe">Swipe to see more. </span>Screens show made-up sample information.
        </p>
      </section>

      <div className="lp-section lp-two">
        <section className="lp-name" aria-labelledby="landing-name-title">
          <h2 id="landing-name-title">Why "Hatch & Bloom"?</h2>
          <p>
            <strong>Hatch</strong> is for the eggs and embryos at the heart of treatment, and all the small, hopeful beginnings along the way.
          </p>
          <p>
            <strong>Bloom</strong> is about nurturing. Every bloom starts as a seed that needs time, patience and care, and so do you, your hope and the people beside you, however your story unfolds.
          </p>
          <p>Together, they're a gentle reminder that you don't have to do this alone.</p>
          <ul className="lp-expect" aria-label="What to expect">
            {EXPECT.map((t) => (
              <li key={t}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6c7150" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M8 12.5l2.5 2.5L16 9.5" />
                </svg>
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </section>
        <div id="waiting-list" style={{ scrollMarginTop: 16 }}>
          <WaitlistCard onOpen={toForm} />
        </div>
      </div>

      <footer className="lp-foot">
        Follow{" "}
        <a href="https://www.instagram.com/hatchandbloomivf/" target="_blank" rel="noopener noreferrer">@hatchandbloomivf</a>{" "}
        on Instagram for launch news
        <WelcomeLinks />
      </footer>
    </div>
  );
}

/** Shown instead of the app when nobody is logged in on this phone. */
export function WelcomeScreen() {
  const [login, setLogin] = useState(wantsLogin);
  const showLogin = (on: boolean) => {
    try {
      if (on) localStorage.setItem(TESTER_KEY, "1");
      else localStorage.removeItem(TESTER_KEY);
    } catch {
      /* private browsing: just don't remember */
    }
    setLogin(on);
    document.querySelector(".welcome")?.scrollTo(0, 0);
  };
  return (
    <main className="welcome share-v2">
      <style>{STYLES + WELCOME_STYLES + LANDING_STYLES + TESTER_FORM_STYLES}</style>
      <div className={`welcome-inner${login ? "" : " welcome-inner--wide"}`}>
        {!login ? (
          <ComingSoon onTester={() => showLogin(true)} />
        ) : (
          <>
            <button type="button" className="welcome-back" onClick={() => showLogin(false)}>‹ Back</button>
            <img className="welcome-logo" src={`${import.meta.env.BASE_URL}pwa-192x192.png`} alt="" />
            <h1>Hatch & Bloom</h1>
            <p className="welcome-tagline">Your treatment, medication and appointments, in one calm place.</p>
            {DEMO && (
              <p role="note" style={{ margin: "0 0 16px", padding: "10px 14px", borderRadius: 14, background: "#33291f", color: "#fbf8f2", fontSize: "0.86rem", lineHeight: 1.5, textAlign: "center" }}>
                Preview: any email and password will work. <strong>Create account</strong> runs the sign-up for a new person (any code works).{" "}
                <strong>Log in</strong> opens the app with sample information.
              </p>
            )}
            <AuthForms initialMode="login" />
            <AuthTrust />
            <WelcomeLinks />
          </>
        )}
      </div>
    </main>
  );
}

/** Account page: who's logged in, change password, log out. */
const THEME_OPTIONS: { id: ThemeChoice; label: string; sub: string }[] = [
  { id: "auto", label: "Match my phone", sub: "Dark when your phone is in dark mode" },
  { id: "light", label: "Always light", sub: "" },
  { id: "dark", label: "Always dark", sub: "Easier on the eyes for late injections" },
];

function NightModeCard() {
  const [choice, setChoice] = useThemeChoice();
  return (
    <div className="share-card">
      <h2>Night mode</h2>
      <p style={{ marginBottom: 12 }}>A darker look that's gentler on your eyes in the evening. This only changes this phone.</p>
      <div role="radiogroup" aria-label="Night mode" style={{ display: "grid", gap: 8 }}>
        {THEME_OPTIONS.map((o) => {
          const on = choice === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setChoice(o.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                width: "100%",
                minHeight: 52,
                padding: "10px 14px",
                borderRadius: 16,
                border: on ? "1.5px solid #6c7150" : "1px solid rgba(125,129,93,0.25)",
                background: on ? "#eef0e3" : "#fffdf9",
                font: "inherit",
                textAlign: "left",
                cursor: "pointer",
              }}
            >
              <span
                aria-hidden="true"
                style={{ flex: "0 0 auto", width: 20, height: 20, borderRadius: 999, border: on ? "6px solid #6c7150" : "2px solid #a9b08a", background: "#fffdf9", boxSizing: "border-box" }}
              />
              <span style={{ flex: 1 }}>
                <strong style={{ display: "block", fontSize: 15, color: "#33291f" }}>{o.label}</strong>
                {o.sub && <span style={{ display: "block", fontSize: 13, color: "#6f6457" }}>{o.sub}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function EmailsCard() {
  const [on, setOn] = useState<boolean | null>(() => {
    if (!DEMO) return null;
    try {
      return localStorage.getItem("hb-demo-marketing") === "1";
    } catch {
      return false;
    }
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (DEMO) return;
    let live = true;
    void getMarketingOptIn().then((v) => live && setOn(v));
    return () => {
      live = false;
    };
  }, []);
  if (on === null) return null;
  const toggle = async () => {
    const next = !on;
    setError(null);
    if (DEMO) {
      try {
        if (next) localStorage.setItem("hb-demo-marketing", "1");
        else localStorage.removeItem("hb-demo-marketing");
      } catch {
        /* ignore */
      }
      return setOn(next);
    }
    setBusy(true);
    const err = await setMarketingOptIn(next);
    setBusy(false);
    if (err) return setError(err);
    setOn(next);
  };
  return (
    <div className="share-card">
      <h2>Emails from us</h2>
      <ul className="share-list">
        <li className="share-item">
          <div className="share-item-text">
            <strong>News and tips</strong>
            <span>Occasional emails about new features and ideas that might help. Emails about your account still come either way.</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label="News and tips emails"
            className="share-switch"
            disabled={busy}
            onClick={() => void toggle()}
          />
        </li>
      </ul>
      {error && <p className="share-error" role="alert">{error}</p>}
    </div>
  );
}

export function AccountPage() {
  const [busy, setBusy] = useState(false);
  const [modPage, setModPage] = useState(() => window.location.hash.startsWith(MOD_PAGE_HASH));
  useEffect(() => {
    const onHash = () => setModPage(window.location.hash.startsWith(MOD_PAGE_HASH));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  if (modPage)
    return (
      <section className="share-v2">
        <style>{STYLES}</style>
        <ModeratorPage />
      </section>
    );
  return (
    <section className="share-v2" aria-labelledby="account-title">
      <style>{STYLES}</style>
      <header>
        <p className="eyebrow">Account</p>
        <h1 id="account-title" className="page-title">Your account</h1>
        <p className="page-intro">Everything you add is backed up to this account, so it's safe if you change phones.</p>
      </header>
      {DEMO ? <div className="share-card"><p className="share-note" style={{ marginTop: 0 }}>This isn't available in the preview. It works in your real app.</p></div> : <AccountCard />}
      <PlanCard />
      <NightModeCard />
      <EmailsCard />
      <AppLockCard />
      <div className="share-card">
        <h2>Password</h2>
        <p style={{ marginBottom: 14 }}>Change the password you use to log in.</p>
        <ChangePassword />
      </div>
      <div className="share-card">
        <h2>Your information</h2>
        <p style={{ marginBottom: 14 }}>
          Download a copy of everything saved to your account, as a file you can keep or send to someone else.
        </p>
        <button
          type="button"
          className="share-btn share-btn--ghost share-btn--full"
          disabled={DEMO || busy}
          onClick={() => {
            setBusy(true);
            void downloadMyData().then((err) => {
              setBusy(false);
              if (err) void tell("Download didn't work", err);
            });
          }}
        >
          Download my data
        </button>
      </div>
      <FeedbackCard linkedName={otherPersonName() || undefined} />
      <div className="share-card">
        <h2>Log out</h2>
        <p style={{ marginBottom: 14 }}>
          Your information is removed from this phone and comes back when you log in again. Reminders stop on this phone
          until you switch them back on.
        </p>
        <button
          type="button"
          className="share-btn share-btn--ghost share-btn--full"
          style={{ color: "#a65d68" }}
          disabled={busy}
          onClick={async () => {
            if (!(await askConfirm({ title: "Log out on this phone?", yes: "Log out" }))) return;
            setBusy(true);
            void logOut().then((err) => {
              setBusy(false);
              if (err) void tell("Not logged out yet", err);
            });
          }}
        >
          {busy ? "One moment…" : "Log out"}
        </button>
      </div>
      <DeleteAccount />
      <WelcomeLinks />
      <p className="share-note" style={{ textAlign: "center", marginTop: 0 }}>
        {typeof __APP_BUILD__ !== "undefined" && __APP_BUILD__
          ? `App version: ${new Date(__APP_BUILD__).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`
          : "App version: preview"}
      </p>
    </section>
  );
}

function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reasons, setReasons] = useState<LeavingId[]>([]);
  const [otherReason, setOtherReason] = useState("");
  const [reasonsSent, setReasonsSent] = useState(false);
  const s = useSync();
  const linked = s.partners.some((l) => l.status === "accepted") || s.joined?.status === "accepted";
  return (
    <div className="share-card" style={{ borderColor: "rgba(166, 93, 104, 0.25)" }}>
      <h2>Delete my account</h2>
      <p style={{ marginBottom: 14 }}>
        Permanently deletes your account and everything saved to it: your details, medication, appointments, results,
        embryos, expenses and notes.{linked ? ` Sharing with ${otherPersonName() || "them"} stops straight away.` : ""} This can't be
        undone, so you may want to download your data first.
      </p>
      {!open ? (
        <button type="button" className="share-btn share-btn--ghost share-btn--full" style={{ color: "#9a3d4a" }} onClick={() => setOpen(true)}>
          Delete my account…
        </button>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (typed.trim().toUpperCase() !== "DELETE") return setError('Please type DELETE to confirm.');
            setBusy(true);
            setError(null);
            // Reasons are sent once, even if deleting needs a second try.
            void (reasonsSent ? Promise.resolve() : sendLeavingReasons(reasons, otherReason, s.joined?.status === "accepted" ? "supporter" : "owner"))
              .then(() => {
                setReasonsSent(true);
                // Preview: nothing real to delete, so just start the preview again.
                if (DEMO) {
                  demoStartAgain();
                  return null;
                }
                return deleteMyAccount();
              })
              .then((err) => {
              setBusy(false);
              if (err) setError(err);
            });
          }}
        >
          <LeavingReasons value={reasons} onChange={setReasons} other={otherReason} onOther={setOtherReason} />
          <label className="share-field">
            <span>Type DELETE to confirm</span>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} />
          </label>
          <div className="share-row" style={{ marginTop: 0 }}>
            <button type="submit" className="share-btn" style={{ flex: 1, background: "#9a3d4a" }} disabled={busy}>
              {busy ? "Deleting…" : "Delete forever"}
            </button>
            <button type="button" className="share-btn share-btn--ghost" onClick={() => { setOpen(false); setTyped(""); setError(null); setReasons([]); setOtherReason(""); }}>
              Cancel
            </button>
          </div>
          {error && <p className="share-error" role="alert">{error}</p>}
        </form>
      )}
    </div>
  );
}

function WelcomeLinks() {
  const [sheet, setSheet] = useState<InfoKind | null>(null);
  return (
    <>
      <InfoLinks onOpen={setSheet} style={{ marginTop: 16 }} />
      {sheet && <InfoSheet kind={sheet} onClose={() => setSheet(null)} />}
    </>
  );
}
