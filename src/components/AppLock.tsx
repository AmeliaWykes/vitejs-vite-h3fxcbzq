import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { askConfirm, showMessage } from "./ConfirmSheet";
import { checkPin, LOCK_AFTER_MS, lockIsOn, onLockChange, setPin, turnOffLock } from "../lib/appLock";
import { logOut } from "../lib/sync";
import { DEMO } from "../lib/demo";

const PIN_LENGTH = 4;

const css = `
  .pinpad { display: grid; justify-items: center; gap: 18px; font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif; }
  .pinpad__dots { display: flex; gap: 16px; height: 18px; }
  .pinpad__dot { width: 14px; height: 14px; border-radius: 999px; border: 2px solid #6c7150; box-sizing: border-box; }
  .pinpad__dot--on { background: #6c7150; }
  .pinpad__dots--shake { animation: pin-shake 0.35s; }
  .pinpad__keys { display: grid; grid-template-columns: repeat(3, 72px); gap: 14px; }
  .pinpad__key { width: 72px; height: 72px; border-radius: 999px; border: 1px solid rgba(125,129,93,0.22); background: #fffdf9; color: #33291f; font: inherit; font-size: 1.6rem; font-weight: 500; cursor: pointer; }
  .pinpad__key:active { background: #eef0e3; }
  .pinpad__key--plain { border: none; background: none; font-size: 0.95rem; font-weight: 700; color: #5f6447; }
  .pinpad__msg { min-height: 22px; margin: 0; font-size: 0.92rem; color: #a65d68; text-align: center; }
  @keyframes pin-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-8px); } 75% { transform: translateX(8px); } }
  .applock { position: fixed; inset: 0; z-index: 10060; display: grid; place-items: center; background: #f3efe5; padding: 24px; padding-top: calc(24px + env(safe-area-inset-top)); overflow-y: auto; }
  .applock h1 { margin: 0 0 6px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.7rem; color: #33291f; text-align: center; }
  .applock p.sub { margin: 0 0 22px; color: #6f6457; font-size: 0.95rem; text-align: center; }
`;

/** Dots and a number keypad. Calls onDone with the full PIN. */
export function PinPad({ onDone, message, shake, extraKey }: { onDone: (pin: string) => void; message?: string; shake?: number; extraKey?: { label: string; onClick: () => void } }) {
  const [pin, setPinValue] = useState("");
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    if (!shake) return;
    setPinValue("");
    setShaking(true);
    const t = window.setTimeout(() => setShaking(false), 400);
    return () => window.clearTimeout(t);
  }, [shake]);

  const press = (d: string) => {
    if (pin.length >= PIN_LENGTH) return;
    const next = pin + d;
    setPinValue(next);
    if (next.length === PIN_LENGTH) window.setTimeout(() => { onDone(next); setPinValue(""); }, 120);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") setPinValue((p) => p.slice(0, -1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="pinpad">
      <style>{css}</style>
      <div className={`pinpad__dots${shaking ? " pinpad__dots--shake" : ""}`} aria-label={`${pin.length} of ${PIN_LENGTH} digits entered`} role="status">
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <span key={i} className={`pinpad__dot${i < pin.length ? " pinpad__dot--on" : ""}`} />
        ))}
      </div>
      <p className="pinpad__msg" aria-live="polite">{message || ""}</p>
      <div className="pinpad__keys">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <button key={d} type="button" className="pinpad__key" onClick={() => press(d)}>{d}</button>
        ))}
        {extraKey ? (
          <button type="button" className="pinpad__key pinpad__key--plain" onClick={extraKey.onClick}>{extraKey.label}</button>
        ) : (
          <span />
        )}
        <button type="button" className="pinpad__key" onClick={() => press("0")}>0</button>
        <button type="button" className="pinpad__key pinpad__key--plain" aria-label="Delete" onClick={() => setPinValue((p) => p.slice(0, -1))}>⌫</button>
      </div>
    </div>
  );
}

/** Covers the app until the right PIN is entered. Mount once. */
export function AppLockGate() {
  const [locked, setLocked] = useState(lockIsOn);
  const [msg, setMsg] = useState("");
  const [shake, setShake] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [waitUntil, setWaitUntil] = useState(0);
  const hiddenAt = useRef<number | null>(null);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden") hiddenAt.current = Date.now();
      else if (hiddenAt.current && Date.now() - hiddenAt.current > LOCK_AFTER_MS && lockIsOn()) setLocked(true);
    };
    document.addEventListener("visibilitychange", onVis);
    const off = onLockChange(() => { if (!lockIsOn()) setLocked(false); });
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      off();
    };
  }, []);

  if (!locked) return null;

  const tryPin = async (pin: string) => {
    if (Date.now() < waitUntil) {
      setMsg("Please wait a moment before trying again.");
      setShake((n) => n + 1);
      return;
    }
    if (await checkPin(pin)) {
      setLocked(false);
      setMsg("");
      setWrong(0);
      return;
    }
    const n = wrong + 1;
    setWrong(n);
    setShake((s) => s + 1);
    if (n >= 5) {
      setWaitUntil(Date.now() + 30000);
      setWrong(0);
      setMsg("Too many tries. Please wait 30 seconds.");
    } else {
      setMsg("That PIN isn't right. Try again.");
    }
  };

  const forgot = async () => {
    const ok = await askConfirm({
      title: "Forgotten your PIN?",
      body: DEMO
        ? "This will turn off the app lock."
        : "You can log out and back in with your email and password. That turns the lock off, and nothing is lost, as everything is saved to your account.",
      yes: DEMO ? "Turn off lock" : "Log out",
    });
    if (!ok) return;
    turnOffLock();
    if (!DEMO) await logOut();
    setLocked(false);
  };

  return createPortal(
    <div className="applock" role="dialog" aria-modal="true" aria-label="App locked">
      <style>{css}</style>
      <div>
        <h1>Welcome back</h1>
        <p className="sub">Enter your PIN to open the app</p>
        <PinPad onDone={(p) => void tryPin(p)} message={msg} shake={shake} extraKey={{ label: "Forgot?", onClick: () => void forgot() }} />
      </div>
    </div>,
    document.body,
  );
}

/** Settings card for the Account page. */
export function AppLockCard() {
  const [on, setOn] = useState(lockIsOn);
  const [step, setStep] = useState<"idle" | "new" | "confirm">("idle");
  const [first, setFirst] = useState("");
  const [msg, setMsg] = useState("");
  const [shake, setShake] = useState(0);

  useEffect(() => onLockChange(() => setOn(lockIsOn())), []);

  const start = () => {
    setStep("new");
    setMsg("");
  };

  const entered = async (pin: string) => {
    if (step === "new") {
      setFirst(pin);
      setStep("confirm");
      setMsg("");
      return;
    }
    if (pin !== first) {
      setMsg("Those didn't match. Let's start again.");
      setShake((n) => n + 1);
      setStep("new");
      return;
    }
    await setPin(pin);
    setStep("idle");
    setFirst("");
    showMessage(on ? "PIN changed" : "App lock is on");
  };

  const turnOff = async () => {
    const ok = await askConfirm({ title: "Turn off app lock?", body: "The app will open without a PIN on this phone.", yes: "Turn off", danger: true });
    if (ok) {
      turnOffLock();
      showMessage("App lock is off");
    }
  };

  return (
    <div className="share-card">
      <h2>App lock</h2>
      <p style={{ marginBottom: 12 }}>
        Ask for a 4-digit PIN when the app opens, or after it's been closed for a minute. Handy if other people pick up your phone. This only affects this phone.
      </p>
      {step !== "idle" ? (
        <div style={{ padding: "8px 0" }}>
          <p style={{ textAlign: "center", fontWeight: 700, marginBottom: 6 }}>{step === "new" ? "Choose a 4-digit PIN" : "Enter it again to confirm"}</p>
          <PinPad key={step} onDone={(p) => void entered(p)} message={msg} shake={shake} />
          <button type="button" className="share-btn share-btn--ghost share-btn--full" style={{ marginTop: 16 }} onClick={() => setStep("idle")}>
            Cancel
          </button>
        </div>
      ) : on ? (
        <div style={{ display: "grid", gap: 8 }}>
          <p className="share-note" style={{ marginTop: 0 }}>✓ App lock is on</p>
          <button type="button" className="share-btn share-btn--ghost share-btn--full" onClick={start}>Change PIN</button>
          <button type="button" className="share-btn share-btn--ghost share-btn--full" onClick={() => void turnOff()}>Turn off app lock</button>
        </div>
      ) : (
        <button type="button" className="share-btn share-btn--full" onClick={start}>Turn on app lock</button>
      )}
    </div>
  );
}
