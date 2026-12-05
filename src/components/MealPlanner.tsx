import { BackIcon } from "./PageBack";
import { Icon } from "./Icon";
import { createPortal } from "react-dom";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { recipes, type Recipe, type RecipeCategory } from "../data/recipes";
import { addRecipeToList, readShopping, useShoppingList } from "./ShoppingList";
import { addDays, todayKey } from "../lib/treatmentDates";
import { MEAL_PLAN_KEY, readMealPlan as readAny } from "../lib/mealPlan";

const readMealPlan = () => readAny() as Plan;

/**
 * Plan the week's meals from the recipes, then send everything to the shopping list.
 * Shared with a linked partner, so either of you can plan and shop.
 */

const CHANGED = "ivf-meal-plan-changed";

const SLOTS = [
  { id: "breakfast", label: "Breakfast", cats: ["Breakfast", "Smoothies"] },
  { id: "lunch", label: "Lunch", cats: ["Lunch", "Soups"] },
  { id: "dinner", label: "Dinner", cats: ["Dinner", "Soups"] },
  { id: "snack", label: "Snack", cats: ["Snacks", "Smoothies", "Drinks"] },
] as const satisfies readonly { id: string; label: string; cats: RecipeCategory[] }[];
type SlotId = (typeof SLOTS)[number]["id"];
type Plan = Record<string, Partial<Record<SlotId, string>>>;

function writePlan(plan: Plan) {
  const cutoff = addDays(todayKey(), -28);
  const kept: Plan = {};
  for (const [k, v] of Object.entries(plan)) if (k >= cutoff && v && Object.keys(v).length) kept[k] = v;
  try {
    localStorage.setItem(MEAL_PLAN_KEY, JSON.stringify(kept));
  } catch {
    /* storage full */
  }
  window.dispatchEvent(new Event(CHANGED));
}

function useMealPlan(): Plan {
  const [plan, setPlan] = useState<Plan>(readMealPlan);
  useEffect(() => {
    const sync = () => setPlan(readMealPlan());
    window.addEventListener(CHANGED, sync);
    window.addEventListener("ivf-sync-changed", sync);
    return () => {
      window.removeEventListener(CHANGED, sync);
      window.removeEventListener("ivf-sync-changed", sync);
    };
  }, []);
  return plan;
}

function mondayOf(key: string): string {
  const d = new Date(`${key}T12:00:00`);
  return addDays(key, -((d.getDay() + 6) % 7));
}

const dayName = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long" });
const dayDate = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const byId = (id?: string) => (id ? recipes.find((r) => r.id === id) : undefined);

const C = { heading: "#33291f", body: "#4a3f33", muted: "#766858", sage: "#7d815d", border: "rgba(125,129,93,0.16)" };
const DISPLAY = "'DM Serif Text', Georgia, serif";

const card: CSSProperties = {
  background: "rgba(255,255,255,0.8)",
  border: `1px solid ${C.border}`,
  borderRadius: 22,
  padding: "14px 16px",
  marginBottom: 12,
  boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
};
const smallButton: CSSProperties = {
  padding: "10px 14px",
  minHeight: 42,
  borderRadius: 999,
  border: `1px solid ${C.border}`,
  background: "#fffdf9",
  color: C.heading,
  fontFamily: "inherit",
  fontSize: "0.88rem",
  fontWeight: 700,
  cursor: "pointer",
};

function Picker({ slot, day, onPick, onClose }: { slot: (typeof SLOTS)[number]; day: string; onPick: (r: Recipe) => void; onClose: () => void }) {
  const [all, setAll] = useState(false);
  const [q, setQ] = useState("");
  const cats: readonly RecipeCategory[] = slot.cats;
  const list = recipes
    .filter((r) => all || cats.includes(r.category))
    .filter((r) => !q.trim() || `${r.title} ${r.ingredients.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="picker-title" style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(51,41,31,0.35)", display: "flex", alignItems: "flex-end", justifyContent: "center" }} onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 600, maxHeight: "82vh", display: "flex", flexDirection: "column", background: "#fbf8f2", borderRadius: "24px 24px 0 0", padding: "18px 16px calc(16px + env(safe-area-inset-bottom))", boxShadow: "0 -12px 30px -12px rgba(51,41,31,0.4)" }}
      >
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
          <h2 id="picker-title" style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 600, fontSize: "1.3rem", color: C.heading }}>
            {slot.label} · {dayName(day)}
          </h2>
          <button type="button" onClick={onClose} style={{ ...smallButton, minHeight: 36, padding: "6px 12px" }}>
            Close
          </button>
        </div>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search recipes or ingredients"
          aria-label="Search recipes"
          style={{ margin: "12px 0 8px", padding: "11px 14px", borderRadius: 14, border: `1px solid ${C.border}`, fontSize: 16, fontFamily: "inherit", background: "#fff" }}
        />
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: C.muted, marginBottom: 8 }}>
          <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} style={{ width: 18, height: 18, accentColor: C.sage }} />
          Show all recipes, not just {cats.join(" and ").toLowerCase()}
        </label>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, overflowY: "auto" }}>
          {list.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => onPick(r)}
                style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, textAlign: "left", padding: "12px 4px", border: "none", borderTop: `1px solid ${C.border}`, background: "none", fontFamily: "inherit", cursor: "pointer" }}
              >
                <span>
                  <span style={{ display: "block", fontWeight: 700, fontSize: 15, color: C.heading }}>{r.title}</span>
                  <span style={{ display: "block", fontSize: 13, color: C.muted }}>
                    {r.category} · {r.minutes} min{r.comfort ? " · Comfort" : ""}
                  </span>
                </span>
                <span aria-hidden="true" style={{ color: C.sage, fontWeight: 800, fontSize: 20 }}>+</span>
              </button>
            </li>
          ))}
          {list.length === 0 && <li style={{ padding: 16, color: C.muted, fontSize: 14 }}>Nothing matches that. Try another word.</li>}
        </ul>
      </div>
    </div>,
    document.body,
  );
}

export default function MealPlanner({ backButton, onBack, onOpenRecipe }: { backButton: CSSProperties; onBack: () => void; onOpenRecipe: (id: string) => void }) {
  const plan = useMealPlan();
  const [, saveShopping] = useShoppingList();
  const today = todayKey();
  const [weekOffset, setWeekOffset] = useState(0);
  const [picking, setPicking] = useState<{ day: string; slot: SlotId } | null>(null);
  const [message, setMessage] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [showPast, setShowPast] = useState(false);

  const monday = addDays(mondayOf(today), weekOffset * 7);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(monday, i)), [monday]);
  const weekIds = [...new Set(days.flatMap((d) => Object.values(plan[d] ?? {}).filter((v): v is string => Boolean(v))))];
  const weekLabel = weekOffset === 0 ? "This week" : weekOffset === 1 ? "Next week" : weekOffset === -1 ? "Last week" : `Week of ${dayDate(monday)}`;

  const setSlot = (day: string, slot: SlotId, id: string | undefined) => {
    const next = readMealPlan();
    const d = { ...next[day] };
    if (id) d[slot] = id;
    else delete d[slot];
    next[day] = d;
    writePlan(next);
  };

  const fillWeek = () => {
    const next = readMealPlan();
    const used = new Set(weekIds);
    let added = 0;
    for (const day of days) {
      if (day < today) continue;
      const d = { ...next[day] };
      for (const slot of SLOTS) {
        if (slot.id === "snack" || d[slot.id]) continue;
        const cats: readonly RecipeCategory[] = slot.cats;
        const options = recipes.filter((r) => cats.includes(r.category));
        const fresh = options.filter((r) => !used.has(r.id));
        const pool = fresh.length ? fresh : options;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if (pick) {
          d[slot.id] = pick.id;
          used.add(pick.id);
          added++;
        }
      }
      next[day] = d;
    }
    writePlan(next);
    setMessage(added ? `Added ${added} ideas. Swap any you don't fancy.` : "Every meal is already planned.");
  };

  const clearWeek = () => {
    const next = readMealPlan();
    for (const d of days) delete next[d];
    writePlan(next);
    setConfirmClear(false);
    setMessage("Week cleared.");
  };

  const toShopping = () => {
    let items = readShopping();
    for (const id of weekIds) {
      const r = byId(id);
      if (r) items = addRecipeToList(items, r);
    }
    saveShopping(items);
    setMessage(`Added ${weekIds.length} recipe${weekIds.length === 1 ? "" : "s"} to your shopping list.`);
  };

  const pickingSlot = picking ? SLOTS.find((s) => s.id === picking.slot) : undefined;

  return (
    <>
      <button type="button" onClick={onBack} className="article-back" style={{ ...backButton, marginBottom: 22 }}>
        <BackIcon label="Recipes" />
      </button>
      <p style={{ fontSize: "0.72rem", letterSpacing: "0.18em", textTransform: "uppercase", color: "#9f6d47", fontWeight: 700, margin: "0 0 10px" }}>Plan ahead</p>
      <h1 style={{ fontFamily: DISPLAY, fontSize: "2rem", lineHeight: 1.15, fontWeight: 600, margin: "0 0 8px", color: C.heading }}>Meal planner</h1>
      <p style={{ fontSize: "1rem", color: C.muted, margin: "0 0 16px", lineHeight: 1.6 }}>
        Pick a few meals for the week, then send them all to your shopping list in one tap. You don't need to fill every slot. Linked partners see the same plan.
      </p>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 12 }}>
        <button type="button" onClick={() => setWeekOffset((w) => w - 1)} aria-label="Previous week" style={{ ...smallButton, width: 44, padding: 0 }}>
          ←
        </button>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: DISPLAY, fontSize: "1.25rem", color: C.heading }}>{weekLabel}</div>
          <div style={{ fontSize: 13, color: C.muted }}>
            {dayDate(days[0])} to {dayDate(days[6])}
          </div>
        </div>
        <button type="button" onClick={() => setWeekOffset((w) => w + 1)} aria-label="Next week" style={{ ...smallButton, width: 44, padding: 0 }}>
          →
        </button>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
        <button
          type="button"
          onClick={toShopping}
          disabled={!weekIds.length}
          style={{ ...smallButton, background: weekIds.length ? "#7d815d" : "#e7e4da", color: weekIds.length ? "#fff" : C.muted, border: "none", cursor: weekIds.length ? "pointer" : "default" }}
        >
          <Icon name="basket" size={15} color="inherit" /> Add week to shopping list
        </button>
        {days[6] >= today && (
          <button type="button" onClick={fillWeek} style={smallButton}>
            <Icon name="sparkle" size={15} /> Suggest meals
          </button>
        )}
        {weekIds.length > 0 &&
          (confirmClear ? (
            <button type="button" onClick={clearWeek} style={{ ...smallButton, color: "#9a4a55", borderColor: "rgba(154,74,85,0.4)" }}>
              Tap again to clear
            </button>
          ) : (
            <button type="button" onClick={() => setConfirmClear(true)} style={{ ...smallButton, color: C.muted }}>
              Clear week
            </button>
          ))}
      </div>
      {message && (
        <p role="status" style={{ margin: "0 0 14px", padding: "10px 12px", borderRadius: 14, background: "#eef0e3", color: "#4f5a35", fontSize: 14.5 }}>
          {message}
          {message.includes("shopping list") && (
            <>
              {" "}
              <a href="#/recipes/shopping-list" style={{ color: "#4f5a35", fontWeight: 700 }}>
                See list →
              </a>
            </>
          )}
        </p>
      )}

      {weekOffset === 0 && days[0] < today && (
        <button type="button" onClick={() => setShowPast((v) => !v)} style={{ ...smallButton, width: "100%", marginBottom: 12, color: C.muted }}>
          {showPast ? "Hide earlier days" : "Show earlier days this week"}
        </button>
      )}
      {days.filter((d) => weekOffset !== 0 || showPast || d >= today).map((day) => {
        const isToday = day === today;
        const past = day < today;
        return (
          <section key={day} style={{ ...card, opacity: past ? 0.7 : 1, borderColor: isToday ? "rgba(125,129,93,0.55)" : C.border }} aria-label={`${dayName(day)} ${dayDate(day)}`}>
            <h2 style={{ display: "flex", alignItems: "baseline", gap: 8, margin: "0 0 6px", fontFamily: DISPLAY, fontWeight: 600, fontSize: "1.12rem", color: C.heading }}>
              {dayName(day)}
              <span style={{ fontFamily: "inherit", fontSize: 13, fontWeight: 400, color: C.muted }}>{dayDate(day)}</span>
              {isToday && <span style={{ marginLeft: "auto", padding: "2px 10px", borderRadius: 999, background: "#eef0e3", color: "#4f5a35", fontSize: 12, fontWeight: 700 }}>Today</span>}
            </h2>
            {SLOTS.map((slot) => {
              const r = byId(plan[day]?.[slot.id]);
              return (
                <div key={slot.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0", borderTop: `1px solid ${C.border}` }}>
                  <span style={{ flex: "0 0 74px", fontSize: 12, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", color: C.sage }}>{slot.label}</span>
                  {r ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onOpenRecipe(r.id)}
                        style={{ flex: 1, minWidth: 0, textAlign: "left", border: "none", background: "none", padding: "6px 0", fontFamily: "inherit", fontSize: 15, fontWeight: 600, color: C.heading, cursor: "pointer" }}
                      >
                        {r.title}
                      </button>
                      <button type="button" onClick={() => setPicking({ day, slot: slot.id })} aria-label={`Swap ${slot.label.toLowerCase()} on ${dayName(day)}`} style={{ border: "none", background: "none", padding: 8, fontSize: 13, fontWeight: 700, color: "#9f6d47", cursor: "pointer", fontFamily: "inherit" }}>
                        Swap
                      </button>
                      <button type="button" onClick={() => setSlot(day, slot.id, undefined)} aria-label={`Remove ${r.title} from ${dayName(day)}`} style={{ border: "none", background: "none", padding: 8, fontSize: 18, color: C.muted, cursor: "pointer" }}>
                        ×
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPicking({ day, slot: slot.id })}
                      style={{ flex: 1, textAlign: "left", border: "none", background: "none", padding: "8px 0", fontFamily: "inherit", fontSize: 14.5, color: "#9a8f80", cursor: "pointer" }}
                    >
                      + Add
                    </button>
                  )}
                </div>
              );
            })}
          </section>
        );
      })}

      {picking && pickingSlot && (
        <Picker
          slot={pickingSlot}
          day={picking.day}
          onClose={() => setPicking(null)}
          onPick={(r) => {
            setSlot(picking.day, picking.slot, r.id);
            setPicking(null);
          }}
        />
      )}
    </>
  );
}
