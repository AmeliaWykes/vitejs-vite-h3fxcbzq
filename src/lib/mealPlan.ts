import { todayKey } from "./treatmentDates";

/** The weekly meal plan: { "YYYY-MM-DD": { breakfast?: recipeId, lunch?, dinner?, snack? } }. Kept small so the home page can count it without loading the recipes. */
export const MEAL_PLAN_KEY = "ivf-meal-plan";

export function readMealPlan(): Record<string, Record<string, string>> {
  try {
    const v = JSON.parse(localStorage.getItem(MEAL_PLAN_KEY) || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

/** How many meals are planned from today onwards (for the link card). */
export function plannedAhead(plan = readMealPlan()): number {
  const today = todayKey();
  return Object.entries(plan)
    .filter(([k]) => k >= today)
    .reduce((n, [, v]) => n + Object.values(v).filter(Boolean).length, 0);
}

