import { otherPersonName } from "../lib/sync";
import { useState, type FormEvent, type ReactNode } from "react";
import { DEMO } from "../lib/demo";
import { InfoLinks, InfoSheet, type InfoKind } from "./InfoSheet";
import { askConfirm, tell } from "./ConfirmSheet";
import { PASSWORD_HINT, passwordRuleProblem } from "../lib/passwordCheck";
import { useThemeChoice, type ThemeChoice } from "../lib/theme";
import { AppLockCard } from "./AppLock";
import {
  DEFAULT_SHARED,
  SHARE_SECTIONS,
  acceptRequest,
  changePassword,
  deleteMyAccount,
  downloadMyData,
  isPartnerMode,
  joinWithCode,
  logIn,
  logOut,
  makeInviteCode,
  removeLink,
  resetWithCode,
  sendResetCode,
  setSharedSections,
  signUp,
  useSync,
  type Link,
  type SectionId,
} from "../lib/sync";

const STYLES = `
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
  const [sheet, setSheet] = useState<InfoKind | null>(null);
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
    if (mode === "signup" && !agreed) return setError("Please tick the box to confirm you're 18 or over and agree to the terms and privacy policy.");
    if (mode === "signup") {
      const rule = passwordRuleProblem(password);
      if (rule) return setError(rule);
    } else if (!password) return setError("Please enter your password.");
    void run(() => (mode === "signup" ? signUp(name, email, password) : logIn(email, password)));
  };

  const recovering = mode === "forgot" || mode === "reset";

  return (
    <div className="share-card">
      {recovering ? (
        <div style={{ marginBottom: 16 }}>
          <h2>{mode === "forgot" ? "Forgotten your password?" : "Check your email"}</h2>
          <p>
            {mode === "forgot"
              ? "Enter the email you log in with and we'll send you a 6-digit code to set a new password."
              : `We've sent a 6-digit code to ${email.trim()}. It can take a minute to arrive, so check your spam folder too.`}
          </p>
        </div>
      ) : (
        <div className="share-switcher" role="group" aria-label="Log in or create an account">
          {(initialMode === "login" ? (["login", "signup"] as const) : (["signup", "login"] as const)).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>
              {m === "login" ? "Log in" : "Create account"}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={submit} noValidate>
        {mode === "signup" && (
          <label className="share-field">
            <span>Your first name</span>
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" maxLength={60} />
          </label>
        )}
        {mode !== "reset" && (
          <label className="share-field">
            <span>Email</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" />
          </label>
        )}
        {mode === "reset" && (
          <label className="share-field">
            <span>Code from the email</span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^0-9 ]/g, ""))}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              placeholder="123456"
              style={{ letterSpacing: "0.3em", fontWeight: 700 }}
            />
          </label>
        )}
        {mode !== "forgot" && (
          <label className="share-field">
            <span>{mode === "reset" ? "New password" : "Password"}</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              placeholder={mode === "login" ? "" : PASSWORD_HINT}
            />
          </label>
        )}
        {mode === "signup" && (
          <label style={{ display: "flex", gap: 10, alignItems: "flex-start", margin: "2px 0 16px", fontSize: "0.86rem", lineHeight: 1.5, color: "#5c4f40" }}>
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              style={{ width: 20, height: 20, marginTop: 1, flex: "0 0 auto", accentColor: "#6c7150" }}
            />
            <span>
              I'm 18 or over. I agree to the{" "}
              <button
                type="button"
                onClick={() => setSheet("terms")}
                style={{ border: "none", background: "none", padding: 0, font: "inherit", fontWeight: 700, color: "#6c7150", textDecoration: "underline", cursor: "pointer" }}
              >
                terms of use
              </button>{" "}
              and{" "}
              <button
                type="button"
                onClick={() => setSheet("privacy")}
                style={{ border: "none", background: "none", padding: 0, font: "inherit", fontWeight: 700, color: "#6c7150", textDecoration: "underline", cursor: "pointer" }}
              >
                privacy policy
              </button>{" "}
              and consent to IVF Support storing the health information I add, so the app can work.
            </span>
          </label>
        )}
        {sheet && <InfoSheet kind={sheet} onClose={() => setSheet(null)} />}
        <button type="submit" className="share-btn share-btn--full" disabled={busy}>
          {busy
            ? "One moment…"
            : { signup: "Create account", login: "Log in", forgot: "Email me a code", reset: "Set new password" }[mode]}
        </button>
        {error && <p className="share-error" role="alert">{error}</p>}
        {info && <p className="share-note" role="status">{info}</p>}

        {mode === "login" && (
          <button type="button" className="share-btn share-btn--text share-btn--full" style={{ marginTop: 8 }} onClick={() => setMode("forgot")}>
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
        {(mode === "signup" || mode === "login") && (
          <p className="share-note">
            {mode === "signup"
              ? "Your information is backed up to your account and stored securely in the EU."
              : "Your saved information will load onto this phone."}
          </p>
        )}
      </form>
    </div>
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
    const text = `Join me on IVF Support 💛 Open the app, tap "I'm supporting someone" (or About me, then Sharing) and enter this code: ${prettyCode(code)}`;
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
        <div className="share-card">
          <p className="share-note" style={{ marginTop: 0 }}>This isn't available in the preview. It works in your real app.</p>
        </div>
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
    min-height: 100vh; min-height: 100dvh; box-sizing: border-box;
    display: grid; align-content: center; justify-items: center;
    padding: calc(32px + env(safe-area-inset-top)) 20px calc(32px + env(safe-area-inset-bottom));
    background: radial-gradient(120% 70% at 50% 0%, #f8efe6 0%, #f3efe5 55%, #eee9dc 100%);
    font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif;
  }
  .welcome-inner { width: 100%; max-width: 420px; }
  .welcome-logo {
    width: 76px; height: 76px; margin: 0 auto 18px; display: block; border-radius: 22px;
    box-shadow: 0 16px 32px -20px rgba(51, 41, 31, 0.55);
  }
  .welcome h1 { margin: 0; text-align: center; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 2.1rem; color: #33291f; }
  .welcome-tagline { margin: 8px auto 26px; max-width: 300px; text-align: center; color: #766858; font-size: 0.98rem; line-height: 1.5; }
`;

/** Shown instead of the app when nobody is logged in on this phone. */
export function WelcomeScreen() {
  return (
    <main className="welcome share-v2">
      <style>{STYLES + WELCOME_STYLES}</style>
      <div className="welcome-inner">
        <img className="welcome-logo" src={`${import.meta.env.BASE_URL}pwa-192x192.png`} alt="" />
        <h1>IVF Support</h1>
        <p className="welcome-tagline">Your treatment, medication and appointments, in one calm place.</p>
        <AuthForms initialMode="login" />
        <WelcomeLinks />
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

export function AccountPage() {
  const [busy, setBusy] = useState(false);
  return (
    <section className="share-v2" aria-labelledby="account-title">
      <style>{STYLES}</style>
      <header>
        <p className="eyebrow">Account</p>
        <h1 id="account-title" className="page-title">Your account</h1>
        <p className="page-intro">Everything you add is backed up to this account, so it's safe if you change phones.</p>
      </header>
      {DEMO ? <div className="share-card"><p className="share-note" style={{ marginTop: 0 }}>This isn't available in the preview. It works in your real app.</p></div> : <AccountCard />}
      <NightModeCard />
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
      {!DEMO && <DeleteAccount />}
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
            void deleteMyAccount().then((err) => {
              setBusy(false);
              if (err) setError(err);
            });
          }}
        >
          <label className="share-field">
            <span>Type DELETE to confirm</span>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} />
          </label>
          <div className="share-row" style={{ marginTop: 0 }}>
            <button type="submit" className="share-btn" style={{ flex: 1, background: "#9a3d4a" }} disabled={busy}>
              {busy ? "Deleting…" : "Delete forever"}
            </button>
            <button type="button" className="share-btn share-btn--ghost" onClick={() => { setOpen(false); setTyped(""); setError(null); }}>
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
