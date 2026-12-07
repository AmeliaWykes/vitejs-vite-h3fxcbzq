import { BackIcon } from "./PageBack";
import { Icon } from "./Icon";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import CookMode from "./CookMode";
import EatingWell from "./EatingWell";
import MealPlanner from "./MealPlanner";
import { plannedAhead } from "../lib/mealPlan";
import ShoppingList, { addRecipeToList, removeRecipeFromList, useShoppingList } from "./ShoppingList";
import {
  COOK_FOR_THEM,
  FOOD_SAFETY_NOTES,
  formatMinutes,
  getCookingWords,
  getDifficulty,
  isQuickAndEasy,
  RECIPE_CATEGORIES,
  recipes,
  type Recipe,
  type RecipeCategory,
} from "../data/recipes";

import { getAllergens } from "../data/allergens";

const RECIPE_ART = import.meta.glob<string>("../assets/recipes/*.svg", { eager: true, import: "default" });

export function getRecipeArt(id: string): string | undefined {
  return RECIPE_ART[`../assets/recipes/${id}.svg`];
}

const DISPLAY = "'DM Serif Text', Georgia, serif";
const SANS = "'DM Sans', ui-sans-serif, system-ui, sans-serif";
const SAVED_KEY = "ivf-saved-recipes";

const C = {
  heading: "#33291f",
  body: "#4a3f33",
  muted: "#766858",
  accent: "#9f6d47",
  sage: "#7d815d",
  border: "rgba(125,129,93,0.16)",
};

const CATEGORY_STYLE: Record<RecipeCategory, { bg: string; ink: string; soft: string }> = {
  Breakfast: { bg: "linear-gradient(135deg, #f6e3c8 0%, #ecc9a2 100%)", ink: "#9f6d47", soft: "#f6ead9" },
  Lunch: { bg: "linear-gradient(135deg, #e6e8d6 0%, #c4c9a3 100%)", ink: "#6c7150", soft: "#eceee0" },
  Dinner: { bg: "linear-gradient(135deg, #f3d9d6 0%, #dba9a8 100%)", ink: "#9a5560", soft: "#f6e4e3" },
  Snacks: { bg: "linear-gradient(135deg, #efe3d3 0%, #d9c3a6 100%)", ink: "#86684a", soft: "#f2e9de" },
  Soups: { bg: "linear-gradient(135deg, #f7e7df 0%, #e3b6a2 100%)", ink: "#a0553a", soft: "#f6e6de" },
  Smoothies: { bg: "linear-gradient(135deg, #e6f0e6 0%, #bcd6c2 100%)", ink: "#4f7a5e", soft: "#e7f1ea" },
  Drinks: { bg: "linear-gradient(135deg, #f0e8ee 0%, #d9c6d6 100%)", ink: "#7d5a78", soft: "#f3ebf1" },
};

/** UK allergens worked out from the ingredients, with a note to check labels. */
function AllergenInfo({ recipe }: { recipe: Recipe }) {
  const { contains, optional } = getAllergens(recipe);
  const chip = (a: string, soft: boolean) => (
    <span
      key={a}
      style={{
        padding: "4px 10px",
        borderRadius: 999,
        background: soft ? "transparent" : "#f6e4e3",
        border: soft ? "1px dashed #c99a9f" : "1px solid transparent",
        color: "#8a4650",
        fontSize: "0.8rem",
        fontWeight: 700,
      }}
    >
      {a}
    </span>
  );
  return (
    <div style={{ marginTop: 14, padding: "12px 14px", borderRadius: 16, background: "#fbf6f4", border: "1px solid rgba(154,85,96,0.16)" }}>
      <p style={{ margin: "0 0 8px", fontSize: "0.78rem", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: "#8a4650" }}>Allergens</p>
      {contains.length > 0 ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{contains.map((a) => chip(a, false))}</div>
      ) : (
        <p style={{ margin: 0, fontSize: "0.9rem", color: C.body }}>None of the 14 main allergens in these ingredients.</p>
      )}
      {optional.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 8 }}>
          <span style={{ fontSize: "0.82rem", color: C.muted }}>In optional extras:</span>
          {optional.map((a) => chip(a, true))}
        </div>
      )}
      <p style={{ margin: "10px 0 0", fontSize: "0.78rem", lineHeight: 1.45, color: C.muted }}>
        Worked out from the ingredients listed. Always check the labels on shop-bought items like stock cubes, curry paste, sauces, granola and chocolate, as brands vary.
      </p>
    </div>
  );
}

/** The recipe's own illustration, falling back to a simple meal icon. */
function RecipeArt({ recipe, iconSize }: { recipe: Recipe; iconSize: number }) {
  const src = getRecipeArt(recipe.id);
  if (!src) return <MealIcon category={recipe.category} size={iconSize} />;
  return (
    <img
      src={src}
      alt=""
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
    />
  );
}

/** Simple line icon for each kind of meal. */
function MealIcon({ category, size = 56 }: { category: RecipeCategory; size?: number }) {
  const ink = CATEGORY_STYLE[category].ink;
  const common = {
    fill: "none",
    stroke: ink,
    strokeWidth: 2.4,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {category === "Breakfast" && (
        <>
          <path {...common} d="M12 30h34v6a17 17 0 0 1-34 0z" />
          <path {...common} d="M46 33h3a6 6 0 0 1 0 12h-4" />
          <path {...common} d="M22 14c-3 4 3 6 0 10M30 12c-3 4 3 6 0 10M38 14c-3 4 3 6 0 10" />
          <path {...common} d="M10 56h40" />
        </>
      )}
      {category === "Lunch" && (
        <>
          <path {...common} d="M8 32h48a24 20 0 0 1-48 0z" />
          <path {...common} d="M20 30c0-6 4-10 10-10M34 30c1-8 8-12 14-10M26 30c2-4 6-5 9-4" />
          <path {...common} d="M18 56h28" />
        </>
      )}
      {category === "Dinner" && (
        <>
          <circle {...common} cx="32" cy="34" r="20" />
          <circle {...common} cx="32" cy="34" r="12" />
          <path {...common} d="M6 14v12a4 4 0 0 0 4 4v26M10 14v10M14 14v12a4 4 0 0 1-4 4" />
          <path {...common} d="M58 14c-4 2-6 8-6 14h6v28" />
        </>
      )}
      {category === "Soups" && (
        <>
          <path {...common} d="M10 28h44v6a22 22 0 0 1-44 0z" />
          <path {...common} d="M6 28h52M24 20c-2 3 2 4 0 7M32 18c-2 3 2 4 0 7M40 20c-2 3 2 4 0 7" />
          <path {...common} d="M20 58h24" />
        </>
      )}
      {category === "Drinks" && (
        <>
          <path {...common} d="M18 24h26v20a10 10 0 0 1-10 10h-6a10 10 0 0 1-10-10z" />
          <path {...common} d="M44 30h4a6 6 0 0 1 0 12h-4" />
          <path {...common} d="M26 8c-3 4 3 6 0 10M34 8c-3 4 3 6 0 10" />
        </>
      )}
      {category === "Smoothies" && (
        <>
          <path {...common} d="M20 20h24l-3 34a4 4 0 0 1-4 4H27a4 4 0 0 1-4-4z" />
          <path {...common} d="M21 30h22M36 20l6-14h6" />
        </>
      )}
      {category === "Snacks" && (
        <>
          <circle {...common} cx="22" cy="38" r="10" />
          <circle {...common} cx="42" cy="38" r="10" />
          <circle {...common} cx="32" cy="22" r="10" />
          <path {...common} d="M19 36h.01M25 41h.01M40 35h.01M45 40h.01M30 20h.01M35 25h.01" strokeWidth={4} />
        </>
      )}
    </svg>
  );
}

function readSaved(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSaved(ids: string[]) {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(ids));
  } catch {
    /* storage unavailable: saving just won't persist */
  }
}

type CookWay = "usual" | "airFryer" | "soupMaker";
const WAY_KEY = "ui-recipe-cook-way";

function readWay(): CookWay {
  try {
    const v = localStorage.getItem(WAY_KEY);
    return v === "airFryer" || v === "soupMaker" ? v : "usual";
  } catch {
    return "usual";
  }
}

function cookingWays(recipe: Recipe): { id: CookWay; label: string; icon: string }[] {
  const out: { id: CookWay; label: string; icon: string }[] = [
    { id: "usual", label: /oven/i.test(recipe.method.join(" ")) ? "Oven & hob" : "On the hob", icon: "pan" },
  ];
  if (recipe.airFryer?.length) out.push({ id: "airFryer", label: "Air fryer", icon: "wind" });
  if (recipe.soupMaker?.length) out.push({ id: "soupMaker", label: "Soup maker", icon: "bowl" });
  return out;
}

function isEatingHash(): boolean {
  return window.location.hash.replace(/^#\/?/, "") === "recipes/eating-well";
}

function isPlanHash(): boolean {
  return window.location.hash.replace(/^#\/?/, "") === "recipes/meal-plan";
}

function isShoppingHash(): boolean {
  return window.location.hash.replace(/^#\/?/, "") === "recipes/shopping-list";
}

function getRecipeIdFromHash(): string | null {
  const [page, id] = window.location.hash.replace(/^#\/?/, "").split("/");
  if (page !== "recipes" || !id) return null;
  return recipes.some((r) => r.id === id) ? id : null;
}

export function openRecipe(id: string) {
  window.location.hash = `#/recipes/${id}`;
  window.scrollTo({ top: 0 });
}

const pill = (active: boolean): CSSProperties => ({
  flex: "0 0 auto",
  padding: "8px 16px",
  borderRadius: 999,
  border: `1px solid ${active ? C.heading : C.border}`,
  background: active ? C.heading : "rgba(255,255,255,0.7)",
  color: active ? "#fbf8f2" : C.body,
  fontFamily: SANS,
  fontSize: "0.85rem",
  fontWeight: 700,
  cursor: "pointer",
});

const backButton: CSSProperties = {
  display: "inline-grid",
  placeItems: "center",
  position: "relative",
  width: 42,
  height: 42,
  padding: 0,
  borderRadius: 999,
  border: `1px solid ${C.border}`,
  background: "rgba(255,255,255,0.75)",
  color: C.heading,
  fontFamily: SANS,
  fontSize: "0.82rem",
  fontWeight: 700,
  cursor: "pointer",
};

const DIFFICULTY_STYLE = {
  Easy: { bg: "#e6efd8", ink: "#4f6a2f" },
  Medium: { bg: "#f6ead9", ink: "#9f6d47" },
  "Takes time": { bg: "#efe6ee", ink: "#7d5a78" },
} as const;

function DifficultyChip({ recipe }: { recipe: Recipe }) {
  const d = getDifficulty(recipe);
  const st = DIFFICULTY_STYLE[d];
  return (
    <span
      style={{
        display: "inline-block",
        padding: "3px 9px",
        borderRadius: 999,
        background: st.bg,
        color: st.ink,
        fontSize: "0.7rem",
        fontWeight: 700,
        letterSpacing: "0.02em",
      }}
    >
      {d}
    </span>
  );
}

function HeartButton({ saved, onToggle, title }: { saved: boolean; onToggle: () => void; title: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${title} from saved recipes` : `Save ${title}`}
      style={{
        width: 38,
        height: 38,
        borderRadius: "50%",
        border: "none",
        background: "rgba(255,253,249,0.9)",
        display: "grid",
        placeItems: "center",
        cursor: "pointer",
        boxShadow: "0 4px 12px -6px rgba(51,41,31,0.4)",
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"
          fill={saved ? "#b9788a" : "none"}
          stroke="#b9788a"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

function RecipeCard({
  recipe,
  saved,
  onToggleSave,
}: {
  recipe: Recipe;
  saved: boolean;
  onToggleSave: () => void;
}) {
  const style = CATEGORY_STYLE[recipe.category];
  return (
    <div
      role="button"
      tabIndex={0}
      className="community-card"
      onClick={() => openRecipe(recipe.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openRecipe(recipe.id);
        }
      }}
      style={{
        borderRadius: 22,
        overflow: "hidden",
        background: "rgba(255,255,255,0.8)",
        border: `1px solid ${C.border}`,
        boxShadow: "0 8px 24px -16px rgba(51,41,31,0.35)",
        cursor: "pointer",
      }}
    >
      <div style={{ position: "relative", height: 112, background: style.bg, display: "grid", placeItems: "center" }}>
        <RecipeArt recipe={recipe} iconSize={56} />
        <div style={{ position: "absolute", left: 8, bottom: 8 }}>
          <DifficultyChip recipe={recipe} />
        </div>
        <div style={{ position: "absolute", top: 8, right: 8 }}>
          <HeartButton saved={saved} onToggle={onToggleSave} title={recipe.title} />
        </div>
      </div>
      <div style={{ padding: "12px 14px 14px" }}>
        <p
          style={{
            margin: "0 0 4px",
            fontSize: "0.68rem",
            fontWeight: 700,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: style.ink,
          }}
        >
          {recipe.comfort ? "Comfort" : recipe.category} · {formatMinutes(recipe.minutes)}
        </p>
        <h3 style={{ fontFamily: DISPLAY, fontSize: "0.98rem", lineHeight: 1.3, fontWeight: 600, margin: 0, color: C.heading }}>
          {recipe.title}
        </h3>
      </div>
    </div>
  );
}

function RecipeDetail({
  recipe,
  saved,
  onToggleSave,
  onBack,
}: {
  recipe: Recipe;
  saved: boolean;
  onToggleSave: () => void;
  onBack: () => void;
}) {
  const style = CATEGORY_STYLE[recipe.category];
  const [ticked, setTicked] = useState<Set<number>>(new Set());
  const [cooking, setCooking] = useState(false);
  const [shopping, saveShopping] = useShoppingList();
  const onList = shopping.some((i) => i.recipeId === recipe.id);
  const ways = cookingWays(recipe);
  const [wayPref, setWayPref] = useState<CookWay>(readWay);
  const way = ways.some((w) => w.id === wayPref) ? wayPref : "usual";
  const steps = way === "airFryer" ? recipe.airFryer! : way === "soupMaker" ? recipe.soupMaker! : recipe.method;
  const pickWay = (w: CookWay) => {
    setWayPref(w);
    try {
      localStorage.setItem(WAY_KEY, w);
    } catch {
      /* fine: it just won't be remembered */
    }
  };
  const words = getCookingWords(steps.join(" "));

  const toggle = (i: number) =>
    setTicked((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  const card: CSSProperties = {
    background: "rgba(255,255,255,0.75)",
    border: `1px solid ${C.border}`,
    borderRadius: 24,
    padding: "22px 20px",
    marginBottom: 16,
    boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
  };
  const label: CSSProperties = {
    margin: "0 0 12px",
    fontFamily: DISPLAY,
    fontSize: "1.2rem",
    fontWeight: 600,
    color: C.heading,
  };

  return (
    <>
      <div
        style={{
          position: "relative",
          height: 260,
          borderRadius: 28,
          overflow: "hidden",
          background: style.bg,
          display: "grid",
          placeItems: "center",
          boxShadow: "0 18px 40px -22px rgba(51,41,31,0.5)",
        }}
      >
        <RecipeArt recipe={recipe} iconSize={96} />
        <button type="button" onClick={onBack} className="article-back" style={{ ...backButton, position: "absolute", top: 14, left: 14 }}>
          <BackIcon label="Recipes" />
        </button>
        <div style={{ position: "absolute", top: 14, right: 14 }}>
          <HeartButton saved={saved} onToggle={onToggleSave} title={recipe.title} />
        </div>
      </div>

      <div
        style={{
          position: "relative",
          margin: "-44px 12px 20px",
          padding: "22px 20px",
          borderRadius: 24,
          background: "#fffdf9",
          border: `1px solid ${C.border}`,
          boxShadow: "0 14px 34px -20px rgba(51,41,31,0.4)",
        }}
      >
        <p
          style={{
            margin: "0 0 8px",
            fontSize: "0.72rem",
            fontWeight: 700,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            color: style.ink,
          }}
        >
          {recipe.category}{recipe.comfort ? " · Comfort food" : ""}
        </p>
        <h1 style={{ fontFamily: DISPLAY, fontSize: "1.65rem", lineHeight: 1.2, fontWeight: 600, margin: "0 0 8px", color: C.heading }}>
          {recipe.title}
        </h1>
        <p style={{ margin: "0 0 16px", fontSize: "0.98rem", lineHeight: 1.6, color: C.muted }}>{recipe.description}</p>
        <div style={{ display: "flex", gap: 10 }}>
          {[
            { k: "Time", v: formatMinutes(recipe.minutes) },
            { k: recipe.category === "Snacks" && recipe.serves > 4 ? "Makes" : "Serves", v: String(recipe.serves) },
            { k: "Level", v: getDifficulty(recipe) },
          ].map((m) => (
            <div key={m.k} style={{ flex: 1, padding: "10px 8px", borderRadius: 14, background: style.soft, textAlign: "center" }}>
              <div style={{ fontSize: "1.05rem", fontWeight: 700, color: C.heading }}>{m.v}</div>
              <div style={{ fontSize: "0.72rem", color: C.muted, letterSpacing: "0.04em" }}>{m.k}</div>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setCooking(true)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          width: "100%",
          padding: "16px 20px",
          margin: "0 0 18px",
          borderRadius: 20,
          border: "none",
          background: "#33291f",
          color: "#fbf8f2",
          fontFamily: SANS,
          fontSize: "1.05rem",
          fontWeight: 700,
          cursor: "pointer",
          boxShadow: "0 12px 26px -14px rgba(51,41,31,0.6)",
        }}
      >
        <Icon name="chef" size={18} /> Start cooking, step by step
      </button>
      {cooking && <CookMode recipe={{ ...recipe, method: steps }} accent={style.ink} soft={style.soft} onClose={() => setCooking(false)} />}

      <section style={card}>
        <h2 style={label}>{recipe.comfort ? "Why we love it" : "Why it's nourishing"}</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
          {recipe.nutrients.map((n) => (
            <span
              key={n}
              style={{
                padding: "5px 12px",
                borderRadius: 999,
                background: style.soft,
                color: style.ink,
                fontSize: "0.8rem",
                fontWeight: 700,
              }}
            >
              {n}
            </span>
          ))}
        </div>
        <p style={{ margin: 0, fontSize: "0.98rem", lineHeight: 1.7, color: C.body }}>{recipe.why}</p>
      </section>

      <section style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <h2 style={label}>Ingredients</h2>
          <span style={{ fontSize: "0.8rem", color: C.muted }}>
            {ticked.size} of {recipe.ingredients.length}
          </span>
        </div>
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {recipe.ingredients.map((item, i) => {
            const done = ticked.has(i);
            return (
              <li key={i} style={{ borderTop: i === 0 ? "none" : `1px solid ${C.border}` }}>
                <button
                  type="button"
                  onClick={() => toggle(i)}
                  aria-pressed={done}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    width: "100%",
                    padding: "11px 0",
                    border: "none",
                    background: "none",
                    textAlign: "left",
                    cursor: "pointer",
                    fontFamily: SANS,
                    fontSize: "0.97rem",
                    lineHeight: 1.5,
                    color: done ? C.muted : C.body,
                    textDecoration: done ? "line-through" : "none",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      flex: "0 0 22px",
                      height: 22,
                      borderRadius: 7,
                      border: `2px solid ${done ? C.sage : "#c9c3b4"}`,
                      background: done ? C.sage : "transparent",
                      display: "grid",
                      placeItems: "center",
                      color: "#fff",
                      fontSize: "0.75rem",
                    }}
                  >
                    {done ? "✓" : ""}
                  </span>
                  {item}
                </button>
              </li>
            );
          })}
        </ul>
        <AllergenInfo recipe={recipe} />
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, marginTop: 14 }}>
          <button
            type="button"
            onClick={() => saveShopping(onList ? removeRecipeFromList(shopping, recipe.id) : addRecipeToList(shopping, recipe))}
            aria-pressed={onList}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              minHeight: 44,
              padding: "10px 16px",
              borderRadius: 999,
              border: onList ? `1px solid ${C.sage}` : "none",
              background: onList ? "#eceee0" : C.sage,
              color: onList ? "#4f5a35" : "#fff",
              fontFamily: SANS,
              fontSize: "0.92rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <span aria-hidden="true">{onList ? "✓" : <Icon name="basket" size={18} color="inherit" />}</span>
            {onList ? "On your shopping list" : "Add to shopping list"}
          </button>
          {onList && (
            <a href="#/recipes/shopping-list" style={{ fontSize: "0.88rem", fontWeight: 700, color: "#6c7150" }}>
              See list →
            </a>
          )}
        </div>
      </section>

      <section style={card}>
        <h2 style={label}>Method</h2>
        {ways.length > 1 && (
          <div role="group" aria-label="How are you cooking it?" style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "0 0 10px" }}>
            {ways.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => pickWay(w.id)}
                aria-pressed={way === w.id}
                style={{
                  padding: "8px 14px",
                  minHeight: 40,
                  borderRadius: 999,
                  border: `1px solid ${way === w.id ? style.ink : C.border}`,
                  background: way === w.id ? style.soft : "rgba(255,255,255,0.7)",
                  color: way === w.id ? style.ink : C.body,
                  fontFamily: SANS,
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Icon name={w.icon} size={17} /> {w.label}
              </button>
            ))}
          </div>
        )}
        {way === "airFryer" && (
          <p style={{ margin: "0 0 4px", fontSize: "0.86rem", lineHeight: 1.5, color: C.muted }}>
            Air fryers vary, so check things are cooked through and piping hot. Don't overfill the basket; cook in batches if you need to.
          </p>
        )}
        {way === "soupMaker" && (
          <p style={{ margin: "0 0 4px", fontSize: "0.86rem", lineHeight: 1.5, color: C.muted }}>
            Soup makers vary, so check your manual for the max line and settings. Cut veg small so it cooks through.
          </p>
        )}
        <ol style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {steps.map((step, i) => (
            <li key={i} style={{ display: "flex", gap: 14, padding: "10px 0", alignItems: "flex-start" }}>
              <span
                aria-hidden="true"
                style={{
                  flex: "0 0 28px",
                  height: 28,
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  background: style.soft,
                  color: style.ink,
                  fontSize: "0.8rem",
                  fontWeight: 700,
                }}
              >
                {i + 1}
              </span>
              <span style={{ fontSize: "0.98rem", lineHeight: 1.65, color: C.body, paddingTop: 2 }}>{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {words.length > 0 && (
        <section style={{ ...card, background: "rgba(255,253,249,0.9)" }}>
          <h2 style={{ ...label, marginBottom: 4 }}>New to cooking?</h2>
          <p style={{ margin: "0 0 12px", fontSize: "0.9rem", color: C.muted }}>Here's what the cooking words in this recipe mean.</p>
          <dl style={{ margin: 0 }}>
            {words.map((w, i) => (
              <div key={w.term} style={{ padding: "10px 0", borderTop: i === 0 ? "none" : `1px solid ${C.border}` }}>
                <dt style={{ fontWeight: 700, color: C.heading, fontSize: "0.95rem" }}>{w.term}</dt>
                <dd style={{ margin: "2px 0 0", fontSize: "0.93rem", lineHeight: 1.6, color: C.body }}>{w.meaning}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {recipe.tip && (
        <div
          style={{
            padding: "18px 20px",
            borderRadius: 20,
            background: `linear-gradient(160deg, ${style.soft} 0%, #fffdf9 100%)`,
            border: `1px solid ${C.border}`,
            marginBottom: 16,
          }}
        >
          <p style={{ margin: "0 0 4px", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: style.ink }}>
            Tip
          </p>
          <p style={{ margin: 0, fontFamily: DISPLAY, fontStyle: "italic", fontSize: "1rem", lineHeight: 1.6, color: C.body }}>
            {recipe.tip}
          </p>
        </div>
      )}
    </>
  );
}

interface RecipesPageProps {
  onBack: () => void;
}

export default function RecipesPage({ onBack }: RecipesPageProps) {
  const [openId, setOpenId] = useState<string | null>(getRecipeIdFromHash);
  const [filter, setFilter] = useState<string>("All");
  const gridRef = useRef<HTMLDivElement>(null);
  const [saved, setSaved] = useState<string[]>(readSaved);
  const [showList, setShowList] = useState(isShoppingHash);
  const [showEating, setShowEating] = useState(isEatingHash);
  const [showPlan, setShowPlan] = useState(isPlanHash);
  const [shopping] = useShoppingList();
  const shoppingLeft = shopping.filter((i) => !i.done).length;
  const mealsAhead = plannedAhead();

  useEffect(() => {
    const onHash = () => {
      setOpenId(getRecipeIdFromHash());
      setShowList(isShoppingHash());
      setShowEating(isEatingHash());
      setShowPlan(isPlanHash());
      if (isShoppingHash() || isEatingHash() || isPlanHash()) window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const toggleSave = (id: string) =>
    setSaved((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      writeSaved(next);
      return next;
    });

  const open = openId ? recipes.find((r) => r.id === openId) : undefined;

  const moment = filter.startsWith("moment:") ? COOK_FOR_THEM.find((m) => `moment:${m.id}` === filter) : undefined;

  const shown = moment
    ? moment.recipeIds.map((id) => recipes.find((r) => r.id === id)).filter((r): r is Recipe => Boolean(r))
    : filter === "All"
      ? recipes
      : filter === "Saved"
        ? recipes.filter((r) => saved.includes(r.id))
        : filter === "Comfort food"
          ? recipes.filter((r) => r.comfort)
          : filter === "Quick & easy"
            ? recipes.filter(isQuickAndEasy)
            : filter === "Air fryer"
              ? recipes.filter((r) => r.airFryer?.length)
              : filter === "Soup maker"
                ? recipes.filter((r) => r.soupMaker?.length)
            : recipes.filter((r) => r.category === (filter as RecipeCategory));

  const pickMoment = (id: string) => {
    setFilter(`moment:${id}`);
    requestAnimationFrame(() => gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <div
      style={{
        background:
          "radial-gradient(120% 50% at 0% 0%, #f6e8d6 0%, rgba(246,232,214,0) 60%), linear-gradient(180deg, #fbf8f2 0%, #f1f1e7 100%)",
        padding: open && !showList && !showEating && !showPlan ? "16px 16px 0" : "24px 20px 0",
        fontFamily: SANS,
        color: C.body,
      }}
    >
      <div style={{ maxWidth: 600, margin: "0 auto" }}>
        {showEating ? (
          <EatingWell
            backButton={backButton}
            onBack={() => {
              window.location.hash = "#/recipes";
              window.scrollTo({ top: 0 });
            }}
          />
        ) : showPlan ? (
          <MealPlanner
            backButton={backButton}
            onBack={() => {
              window.location.hash = "#/recipes";
              window.scrollTo({ top: 0 });
            }}
            onOpenRecipe={(id) => {
              window.location.hash = `#/recipes/${id}`;
              window.scrollTo({ top: 0 });
            }}
          />
        ) : showList ? (
          <ShoppingList
            backButton={backButton}
            onBack={() => {
              window.location.hash = "#/recipes";
              window.scrollTo({ top: 0 });
            }}
            onOpenRecipe={(id) => {
              window.location.hash = `#/recipes/${id}`;
              window.scrollTo({ top: 0 });
            }}
          />
        ) : open ? (
          <RecipeDetail
            key={open.id}
            recipe={open}
            saved={saved.includes(open.id)}
            onToggleSave={() => toggleSave(open.id)}
            onBack={() => {
              window.location.hash = "#/recipes";
              window.scrollTo({ top: 0 });
            }}
          />
        ) : (
          <>
            <button type="button" onClick={onBack} className="article-back" style={{ ...backButton, marginBottom: 22 }}>
              <BackIcon label="Community" />
            </button>

            <p style={{ fontSize: "0.72rem", letterSpacing: "0.18em", textTransform: "uppercase", color: C.accent, fontWeight: 700, margin: "0 0 10px" }}>
              Nourish
            </p>
            <h1 style={{ fontFamily: DISPLAY, fontSize: "2rem", lineHeight: 1.15, fontWeight: 600, margin: "0 0 10px", color: C.heading }}>
              Fertility-Friendly Recipes
            </h1>
            <p style={{ fontSize: "1rem", color: C.muted, margin: "0 0 18px", lineHeight: 1.6 }}>
              Nourishing meals and cosy favourites for every kind of day. You don't need to eat perfectly: balance matters far more than any single meal.
            </p>

            <div
              style={{
                display: "flex",
                gap: 12,
                padding: "14px 16px",
                borderRadius: 18,
                background: "rgba(255,255,255,0.65)",
                border: `1px solid ${C.border}`,
                marginBottom: 22,
                fontSize: "0.86rem",
                lineHeight: 1.55,
                color: C.muted,
              }}
            >
              <span aria-hidden="true" style={{ color: C.accent }}><Icon name="sparkle" size={16} /></span>
              <span>
                No single food can make or break your treatment, so enjoy what you eat and be gentle with yourself.
                Please don't get caught up in internet food trends that have no proven evidence behind them.
                These are everyday ideas, not medical advice. Check with your clinic about diet and supplements.
              </span>
            </div>

            <a
              href="#/recipes/eating-well"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "14px 16px",
                borderRadius: 18,
                background: "linear-gradient(160deg, #eceee0 0%, #fffdf9 100%)",
                border: `1px solid ${C.border}`,
                boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
                marginBottom: 12,
                textDecoration: "none",
                color: C.heading,
              }}
            >
              <span aria-hidden="true" style={{ color: C.accent }}><Icon name="bowl" size={24} /></span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontWeight: 700, fontSize: "0.98rem" }}>Food for egg and sperm health</span>
                <span style={{ display: "block", fontSize: "0.84rem", color: C.muted }}>What the evidence supports, and what to skip</span>
              </span>
              <span aria-hidden="true" style={{ color: "#6c7150", fontWeight: 700 }}>→</span>
            </a>

            <a
              href="#/recipes/meal-plan"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "14px 16px",
                borderRadius: 18,
                background: "#fffdf9",
                border: `1px solid ${C.border}`,
                boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
                marginBottom: 12,
                textDecoration: "none",
                color: C.heading,
              }}
            >
              <span aria-hidden="true" style={{ color: C.accent }}><Icon name="calendar" size={24} /></span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontWeight: 700, fontSize: "0.98rem" }}>Meal planner</span>
                <span style={{ display: "block", fontSize: "0.84rem", color: C.muted }}>
                  {mealsAhead ? `${mealsAhead} ${mealsAhead === 1 ? "meal" : "meals"} planned` : "Plan the week, then shop in one go"}
                </span>
              </span>
              <span aria-hidden="true" style={{ color: "#6c7150", fontWeight: 700 }}>→</span>
            </a>

            <a
              href="#/recipes/shopping-list"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "14px 16px",
                borderRadius: 18,
                background: "#fffdf9",
                border: `1px solid ${C.border}`,
                boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
                marginBottom: 22,
                textDecoration: "none",
                color: C.heading,
              }}
            >
              <span aria-hidden="true" style={{ color: C.accent }}><Icon name="basket" size={24} /></span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontWeight: 700, fontSize: "0.98rem" }}>Shopping list</span>
                <span style={{ display: "block", fontSize: "0.84rem", color: C.muted }}>
                  {shoppingLeft ? `${shoppingLeft} ${shoppingLeft === 1 ? "thing" : "things"} to get` : "Add recipes and get everything in one list"}
                </span>
              </span>
              <span aria-hidden="true" style={{ color: "#6c7150", fontWeight: 700 }}>→</span>
            </a>

            <section
              style={{
                padding: "20px 18px 18px",
                borderRadius: 24,
                background: "linear-gradient(160deg, #f6e4e3 0%, #fffdf9 100%)",
                border: `1px solid ${C.border}`,
                marginBottom: 24,
              }}
            >
              <p style={{ margin: "0 0 6px", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "#9a5560" }}>
                For partners &amp; supporters
              </p>
              <h2 style={{ fontFamily: DISPLAY, fontSize: "1.3rem", fontWeight: 600, margin: "0 0 6px", color: C.heading }}>
                Cook for them
              </h2>
              <p style={{ margin: "0 0 14px", fontSize: "0.92rem", lineHeight: 1.6, color: C.muted }}>
                Cooking for someone is a lovely way to help. Every recipe here is simple, and &ldquo;Start cooking&rdquo; walks you
                through it one step at a time.
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {COOK_FOR_THEM.map((m) => {
                  const active = filter === `moment:${m.id}`;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => pickMoment(m.id)}
                      aria-pressed={active}
                      style={{
                        textAlign: "left",
                        padding: "12px 12px 13px",
                        borderRadius: 16,
                        border: `1px solid ${active ? "#9a5560" : "rgba(154,85,96,0.18)"}`,
                        background: active ? "#fbeff0" : "rgba(255,255,255,0.8)",
                        cursor: "pointer",
                        fontFamily: SANS,
                      }}
                    >
                      <span style={{ display: "block", fontFamily: DISPLAY, fontSize: "0.95rem", fontWeight: 600, color: C.heading, marginBottom: 3 }}>
                        {m.title}
                      </span>
                      <span style={{ display: "block", fontSize: "0.8rem", lineHeight: 1.45, color: C.muted }}>{m.description}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <div
              role="group"
              aria-label="Filter recipes"
              style={{ display: "flex", gap: 8, overflowX: "auto", margin: "0 -20px 18px", padding: "2px 20px 6px", scrollbarWidth: "none" }}
            >
              {(["All", "Quick & easy", "Comfort food", ...RECIPE_CATEGORIES, "Air fryer", "Soup maker", "Saved"] as const).map((f) => (
                <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f} style={pill(filter === f)}>
                  {f === "Saved" ? <><Icon name="heart" size={14} color={filter === f ? "inherit" : undefined} /> Saved{saved.length ? ` (${saved.length})` : ""}</> : f}
                </button>
              ))}
            </div>

            <div ref={gridRef} style={{ scrollMarginTop: 16 }} />
            {moment && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 14px",
                  borderRadius: 16,
                  background: "#fbeff0",
                  border: "1px solid rgba(154,85,96,0.2)",
                  marginBottom: 14,
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontFamily: DISPLAY, fontWeight: 600, color: C.heading }}>{moment.title}</p>
                  <p style={{ margin: "2px 0 0", fontSize: "0.82rem", color: C.muted }}>{moment.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setFilter("All")}
                  style={{ ...pill(false), padding: "6px 12px", fontSize: "0.8rem" }}
                >
                  Show all
                </button>
              </div>
            )}
            {shown.length === 0 ? (
              <div
                style={{
                  padding: "28px 20px",
                  textAlign: "center",
                  borderRadius: 22,
                  border: `1px dashed ${C.border}`,
                  color: C.muted,
                  fontSize: "0.95rem",
                  lineHeight: 1.6,
                  marginBottom: 24,
                }}
              >
                Nothing saved yet. Tap the heart on any recipe to keep it here.
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 14, marginBottom: 28 }}>
                {shown.map((r) => (
                  <RecipeCard key={r.id} recipe={r} saved={saved.includes(r.id)} onToggleSave={() => toggleSave(r.id)} />
                ))}
              </div>
            )}

            <section
              style={{
                padding: "22px 20px",
                borderRadius: 24,
                background: "linear-gradient(160deg, #eceee0 0%, #fffdf9 100%)",
                border: `1px solid ${C.border}`,
              }}
            >
              <p style={{ margin: "0 0 6px", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: C.sage }}>
                Good to know
              </p>
              <h2 style={{ fontFamily: DISPLAY, fontSize: "1.2rem", fontWeight: 600, margin: "0 0 12px", color: C.heading }}>
                Food safety while trying to conceive
              </h2>
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {FOOD_SAFETY_NOTES.map((note, i) => (
                  <li key={i} style={{ display: "flex", gap: 12, padding: "8px 0", fontSize: "0.93rem", lineHeight: 1.6, color: C.body }}>
                    <span aria-hidden="true" style={{ flex: "0 0 8px", height: 8, borderRadius: "50%", background: C.sage, marginTop: 8 }} />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
              <p style={{ margin: "10px 0 0", fontSize: "0.8rem", color: C.muted }}>Based on UK NHS guidance.</p>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export { MealIcon, RecipeArt, CATEGORY_STYLE };
