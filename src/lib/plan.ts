import { useEffect, useState } from "react";
import { DEMO } from "./demo";

/**
 * Free trial and subscription.
 *
 * - New accounts get 7 days of the full app, with no card needed.
 * - After that, the full app is £4.99 a month. One subscription covers both linked people.
 * - When the trial has ended: medication reminders and ticking doses keep working, medication
 *   and appointments can still be seen (but not added or changed), and the Account page
 *   (download or delete your data) always works.
 * - Everyone who had an account before payments go live keeps the full app free, for good.
 *
 * Payments aren't switched on yet: until PAYMENTS_LIVE is true, the real app behaves exactly
 * as before (everyone has everything, and none of this shows). The preview can try each state.
 */

export const PAYMENTS_LIVE = false;
export const TRIAL_DAYS = 7;
export const PRICE = "£4.99";
export const PRICE_LINE = `${PRICE} a month`;

export type Plan =
  /** Payments aren't on: nothing about plans shows. */
  | { kind: "off" }
  /** Joined before payments went live: free for good. */
  | { kind: "early" }
  | { kind: "trial"; daysLeft: number }
  | { kind: "subscribed" }
  | { kind: "ended" };

/** Pages that keep working when the trial has ended. */
export const ALWAYS_OPEN_PAGES = ["medication", "injection-tips", "appointments", "account", "notifications", "sharing"];

/** After the trial: you can see your medication and appointments, tick doses and get reminders, but not add or change them. */
export function viewOnly(plan: Plan): boolean {
  return plan.kind === "ended";
}

// ---- Preview only: try each state from the Account page ----

export type DemoPlan = "off" | "early" | "trial" | "trial-last" | "ended" | "subscribed";
const DEMO_KEY = "demo:plan";
const CHANGED = "hb-plan-changed";

export const DEMO_PLAN_LABELS: Record<DemoPlan, string> = {
  off: "As now",
  early: "Early member",
  trial: "Trial, day 3",
  "trial-last": "Ends tomorrow",
  ended: "Trial ended",
  subscribed: "Subscribed",
};

export function readDemoPlan(): DemoPlan {
  try {
    const v = localStorage.getItem(DEMO_KEY) as DemoPlan | null;
    return v && v in DEMO_PLAN_LABELS ? v : "trial";
  } catch {
    return "trial";
  }
}

export function setDemoPlan(p: DemoPlan) {
  try {
    localStorage.setItem(DEMO_KEY, p);
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(CHANGED));
}

function fromDemo(p: DemoPlan): Plan {
  switch (p) {
    case "off":
      return { kind: "off" };
    case "early":
      return { kind: "early" };
    case "trial":
      return { kind: "trial", daysLeft: 5 };
    case "trial-last":
      return { kind: "trial", daysLeft: 1 };
    case "ended":
      return { kind: "ended" };
    case "subscribed":
      return { kind: "subscribed" };
  }
}

export function currentPlan(): Plan {
  if (DEMO) return fromDemo(readDemoPlan());
  if (!PAYMENTS_LIVE) return { kind: "off" };
  // Switched on with payments: worked out from the account's join date, the linked
  // person's plan and Google Play. Until then nobody is ever locked out.
  return { kind: "off" };
}

/** True when this page is locked because the trial has ended. */
export function pageLocked(plan: Plan, page: string): boolean {
  return plan.kind === "ended" && !ALWAYS_OPEN_PAGES.includes(page);
}

export function usePlan(): Plan {
  const [plan, setPlan] = useState<Plan>(currentPlan);
  useEffect(() => {
    const update = () => setPlan(currentPlan());
    window.addEventListener(CHANGED, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(CHANGED, update);
      window.removeEventListener("storage", update);
    };
  }, []);
  return plan;
}

// ---- Opening the subscribe panel from anywhere ----

const OPEN = "hb-open-plan";
export function openPlanSheet() {
  window.dispatchEvent(new Event(OPEN));
}
export const OPEN_PLAN_EVENT = OPEN;

/** Starts a subscription. In the preview this just pretends; Google Play is wired in later. */
export async function subscribe(): Promise<string | null> {
  if (DEMO) {
    setDemoPlan("subscribed");
    return null;
  }
  return "Subscriptions aren't open yet.";
}

export function trialLine(daysLeft: number): string {
  if (daysLeft <= 0) return "Your free trial ends today";
  if (daysLeft === 1) return "Your free trial ends tomorrow";
  return `${daysLeft} days left of your free trial`;
}
