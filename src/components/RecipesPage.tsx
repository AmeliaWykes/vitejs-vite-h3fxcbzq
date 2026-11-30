import { useEffect, useState, type CSSProperties } from "react";
import {
  FOOD_SAFETY_NOTES,
  formatMinutes,
  RECIPE_CATEGORIES,
  recipes,
  type Recipe,
  type RecipeCategory,
} from "../data/recipes";

const RECIPE_ART = import.meta.glob<string>("../assets/recipes/*.svg", { eager: true, import: "default" });

export function getRecipeArt(id: string): string | undefined {
  return RECIPE_ART[`../assets/recipes/${id}.svg`];
}

const DISPLAY = "'Lora', Georgia, serif";
const SANS = "'Nunito Sans', ui-sans-serif, system-ui, sans-serif";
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
  Drinks: { bg: "linear-gradient(135deg, #f0e8ee 0%, #d9c6d6 100%)", ink: "#7d5a78", soft: "#f3ebf1" },
};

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
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  padding: "8px 14px 8px 12px",
  borderRadius: 999,
  border: `1px solid ${C.border}`,
  background: "rgba(255,255,255,0.75)",
  color: C.heading,
  fontFamily: SANS,
  fontSize: "0.82rem",
  fontWeight: 700,
  cursor: "pointer",
};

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
          <span aria-hidden="true">←</span> Recipes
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
            { k: "Ingredients", v: String(recipe.ingredients.length) },
          ].map((m) => (
            <div key={m.k} style={{ flex: 1, padding: "10px 8px", borderRadius: 14, background: style.soft, textAlign: "center" }}>
              <div style={{ fontSize: "1.05rem", fontWeight: 700, color: C.heading }}>{m.v}</div>
              <div style={{ fontSize: "0.72rem", color: C.muted, letterSpacing: "0.04em" }}>{m.k}</div>
            </div>
          ))}
        </div>
      </div>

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
      </section>

      <section style={card}>
        <h2 style={label}>Method</h2>
        <ol style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {recipe.method.map((step, i) => (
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
  const [filter, setFilter] = useState<RecipeCategory | "All" | "Comfort food" | "Saved">("All");
  const [saved, setSaved] = useState<string[]>(readSaved);

  useEffect(() => {
    const onHash = () => setOpenId(getRecipeIdFromHash());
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

  const shown =
    filter === "All"
      ? recipes
      : filter === "Saved"
        ? recipes.filter((r) => saved.includes(r.id))
        : filter === "Comfort food"
          ? recipes.filter((r) => r.comfort)
          : recipes.filter((r) => r.category === filter);

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(120% 50% at 0% 0%, #f6e8d6 0%, rgba(246,232,214,0) 60%), linear-gradient(180deg, #fbf8f2 0%, #f1f1e7 100%)",
        padding: open ? "16px 16px 120px" : "24px 20px 120px",
        fontFamily: SANS,
        color: C.body,
      }}
    >
      <div style={{ maxWidth: 600, margin: "0 auto" }}>
        {open ? (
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
              <span aria-hidden="true">←</span> Community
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
              <span aria-hidden="true" style={{ color: C.accent }}>✦</span>
              <span>
                No single food can make or break your treatment, so enjoy what you eat and be gentle with yourself.
                These are everyday ideas, not medical advice. Check with your clinic about diet and supplements.
              </span>
            </div>

            <div
              role="group"
              aria-label="Filter recipes"
              style={{ display: "flex", gap: 8, overflowX: "auto", margin: "0 -20px 18px", padding: "2px 20px 6px", scrollbarWidth: "none" }}
            >
              {(["All", "Comfort food", ...RECIPE_CATEGORIES, "Saved"] as const).map((f) => (
                <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f} style={pill(filter === f)}>
                  {f === "Saved" ? `♡ Saved${saved.length ? ` (${saved.length})` : ""}` : f}
                </button>
              ))}
            </div>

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
