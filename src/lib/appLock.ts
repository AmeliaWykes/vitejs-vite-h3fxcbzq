/**
 * App lock: a 4-digit PIN asked for when the app opens, or after it's been in the
 * background for a minute. Kept on this phone only (never synced or sent anywhere);
 * only a salted fingerprint of the PIN is stored, not the PIN itself.
 */

const KEY = "app-lock";
const EVENT = "app-lock-changed";
export const LOCK_AFTER_MS = 60 * 1000;

interface Saved {
  salt: string;
  hash: string;
}

function readSaved(): Saved | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    return v && typeof v.salt === "string" && typeof v.hash === "string" ? v : null;
  } catch {
    return null;
  }
}

async function fingerprint(pin: string, salt: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${pin}`));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function lockIsOn(): boolean {
  return !!readSaved();
}

export async function setPin(pin: string) {
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  localStorage.setItem(KEY, JSON.stringify({ salt, hash: await fingerprint(pin, salt) }));
  unlocked = true; // whoever just set the PIN is already in
  window.dispatchEvent(new Event(EVENT));
}

export function turnOffLock() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(EVENT));
}

export async function checkPin(pin: string): Promise<boolean> {
  const saved = readSaved();
  if (!saved) return true;
  return (await fingerprint(pin, saved.salt)) === saved.hash;
}

export function onLockChange(fn: () => void) {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
}

/*
 * Whether the PIN has been entered since the app was opened. Kept outside React so that
 * parts of the app reloading (e.g. while switching pages) don't ask for the PIN again.
 * It's only forgotten when the app is closed, or left in the background for a minute.
 */
let unlocked = false;
let hiddenAt: number | null = null;

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") hiddenAt = Date.now();
    else {
      if (hiddenAt && Date.now() - hiddenAt > LOCK_AFTER_MS) unlocked = false;
      hiddenAt = null;
    }
  });
}

export function needsUnlock(): boolean {
  return lockIsOn() && !unlocked;
}

export function markUnlocked() {
  unlocked = true;
}
