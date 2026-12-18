import { useEffect, useState } from "react";
import { setNativeStatusBar } from "./native";

/**
 * Night mode. Kept per phone (not synced), so Callum's phone can be different.
 * "auto" follows the phone's own dark mode setting.
 */
export type ThemeChoice = "auto" | "light" | "dark";

const KEY = "app-theme";
const EVENT = "app-theme-changed";
const LIGHT_BAR = "#f3efe5";
const DARK_BAR = "#17140f";

export function getThemeChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY);
    return v === "light" || v === "dark" ? v : "auto";
  } catch {
    return "auto";
  }
}

const media = () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null);

export function isNight(choice = getThemeChoice()): boolean {
  return choice === "dark" || (choice === "auto" && !!media()?.matches);
}

function apply() {
  const night = isNight();
  document.documentElement.classList.toggle("night", night);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", night ? DARK_BAR : LIGHT_BAR);
  setNativeStatusBar(night);
}

export function setThemeChoice(choice: ThemeChoice) {
  try {
    if (choice === "auto") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, choice);
  } catch {
    /* storage blocked: still apply for now */
  }
  apply();
  window.dispatchEvent(new Event(EVENT));
}

/** Call once at start-up. */
export function startTheme() {
  apply();
  media()?.addEventListener?.("change", apply);
}

export function useThemeChoice(): [ThemeChoice, (c: ThemeChoice) => void] {
  const [choice, setChoice] = useState(getThemeChoice);
  useEffect(() => {
    const on = () => setChoice(getThemeChoice());
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  return [choice, setThemeChoice];
}
