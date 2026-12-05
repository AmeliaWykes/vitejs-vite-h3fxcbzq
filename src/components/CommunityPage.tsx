import { Icon } from "./Icon";
import React from "react";
import { communityArticles, getReadingMinutes } from "../data/communityArticles";
import { formatMinutes, recipes } from "../data/recipes";
import CalmCorner from "./CalmCorner";
import { CATEGORY_STYLE, RecipeArt, openRecipe } from "./RecipesPage";

interface CommunityPageProps {
  onNavigate: (page: string) => void;
  /** Show the forum card (only for people who can use the forum). */
  forumAvailable?: boolean;
}

const DISPLAY = "'DM Serif Text', Georgia, serif";
const SANS = "'DM Sans', ui-sans-serif, system-ui, sans-serif";

/** Three recipes, a different trio each day. */
function todaysRecipes() {
  const day = Math.floor(Date.now() / 86400000);
  const n = recipes.length;
  if (n <= 3) return recipes;
  return [0, 1, 2].map((i) => recipes[(day * 3 + i * Math.floor(n / 3)) % n]);
}

const FOOD_LINKS = [
  { href: "#/recipes", icon: "🍲", title: "Recipes", sub: "Breakfasts to smoothies, with air fryer and soup maker ways" },
  { href: "#/recipes/meal-plan", icon: "🗓️", title: "Meal planner", sub: "Plan your week's meals together" },
  { href: "#/recipes/shopping-list", icon: "🛒", title: "Shopping list", sub: "Everything you need, sorted by aisle" },
  { href: "#/recipes/eating-well", icon: "🥗", title: "Eating for fertility", sub: "What the evidence supports, and what to skip" },
];

function hideBrokenImage(e: React.SyntheticEvent<HTMLImageElement>) {
  e.currentTarget.style.visibility = "hidden";
}

export default function CommunityPage({ onNavigate, forumAvailable }: CommunityPageProps) {
  const [featured, ...rest] = communityArticles;

  const open = (id: string) => onNavigate(id);
  const keyOpen = (id: string) => (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open(id);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(120% 60% at 100% 0%, #f4e9dc 0%, rgba(244,233,220,0) 60%), linear-gradient(180deg, #fbf8f2 0%, #f1f1e7 100%)",
        padding: "32px 20px 120px",
        fontFamily: SANS,
        color: "#3a3226",
      }}
    >
      <div style={{ maxWidth: 560, margin: "0 auto" }}>
        <p
          style={{
            fontSize: "0.72rem",
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: "#9f6d47",
            fontWeight: 700,
            margin: "0 0 10px",
          }}
        >
          Support Library
        </p>
        <h1
          style={{
            fontFamily: DISPLAY,
            fontSize: "2.1rem",
            lineHeight: 1.15,
            fontWeight: 600,
            margin: "0 0 10px",
            color: "#33291f",
            letterSpacing: "-0.01em",
          }}
        >
          Community
        </h1>
        <p
          style={{
            fontSize: "1rem",
            color: "#766858",
            margin: "0 0 28px",
            lineHeight: 1.6,
            maxWidth: 420,
          }}
        >
          A quiet space with support, guidance, and comfort for your journey.
        </p>

        {forumAvailable && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => open("forum")}
            onKeyDown={keyOpen("forum")}
            className="community-card"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "18px 18px",
              marginBottom: 16,
              borderRadius: 24,
              background: "linear-gradient(155deg, #fbf1ee 0%, #fffdf9 70%)",
              border: "1px solid rgba(181,99,111,0.18)",
              boxShadow: "0 10px 26px -18px rgba(51,41,31,0.4)",
              cursor: "pointer",
            }}
          >
            <span aria-hidden="true" style={{ flex: "0 0 auto", width: 52, height: 52, borderRadius: 18, display: "grid", placeItems: "center", background: "#fffdf9", fontSize: "1.5rem", color: "#a65d68" }}>
              <Icon name="chat" size={26} />
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "#a65d68" }}>
                Community forum
              </span>
              <span style={{ display: "block", fontFamily: DISPLAY, fontSize: "1.25rem", color: "#33291f", margin: "2px 0" }}>
                Talk to people who get it
              </span>
              <span style={{ display: "block", fontSize: "0.88rem", color: "#766858" }}>Share, ask and support each other</span>
            </span>
            <span aria-hidden="true" style={{ color: "#a65d68", fontSize: "1.4rem" }}>›</span>
          </div>
        )}

        {/* Start here: the beginner's guide */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => open("ivf-guide")}
          onKeyDown={keyOpen("ivf-guide")}
          className="community-card"
          style={{
            position: "relative",
            overflow: "hidden",
            padding: "20px 20px 18px",
            marginBottom: 22,
            borderRadius: 24,
            background: "linear-gradient(155deg, #eef0e3 0%, #fffdf9 70%)",
            border: "1px solid rgba(125,129,93,0.18)",
            boxShadow: "0 10px 26px -18px rgba(51,41,31,0.4)",
            cursor: "pointer",
          }}
        >
          <p
            style={{
              margin: "0 0 6px",
              fontSize: "0.72rem",
              fontWeight: 700,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: "#7d815d",
            }}
          >
            New to IVF? Start here
          </p>
          <h2 style={{ fontFamily: DISPLAY, fontSize: "1.35rem", fontWeight: 600, margin: "0 0 6px", color: "#33291f" }}>
            IVF, explained simply
          </h2>
          <p style={{ margin: "0 0 14px", fontSize: "0.92rem", lineHeight: 1.55, color: "#766858" }}>
            Every step from first tests to test day, plus a jargon buster, in plain English.
          </p>
          <div aria-hidden="true" style={{ display: "flex", alignItems: "center", gap: 0, marginBottom: 14 }}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <span key={i} style={{ display: "flex", alignItems: "center", flex: i < 5 ? 1 : "0 0 auto" }}>
                <span
                  style={{
                    width: i === 0 ? 14 : 9,
                    height: i === 0 ? 14 : 9,
                    borderRadius: "50%",
                    background: i === 0 ? "#7d815d" : "#fffdf9",
                    border: i === 0 ? "none" : "2px solid #c9cdb0",
                    boxShadow: i === 0 ? "0 0 0 4px rgba(125,129,93,0.18)" : "none",
                    flexShrink: 0,
                  }}
                />
                {i < 5 && <span style={{ flex: 1, height: 2, background: "rgba(125,129,93,0.2)" }} />}
              </span>
            ))}
          </div>
          <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "#5f6544" }}>Read the guide →</span>
        </div>

        {/* Featured article */}
        {featured && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => open(featured.id)}
            onKeyDown={keyOpen(featured.id)}
            className="community-card"
            style={{
              position: "relative",
              borderRadius: 28,
              overflow: "hidden",
              height: 330,
              marginBottom: 32,
              cursor: "pointer",
              background: "#f6efe3",
              border: "1px solid rgba(125,129,93,0.16)",
              boxShadow: "0 18px 40px -22px rgba(51, 41, 31, 0.45)",
            }}
          >
            <img
              src={featured.image}
              alt=""
              onError={hideBrokenImage}
              style={{ position: "absolute", inset: 0, width: "100%", height: "72%", objectFit: "cover" }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(180deg, rgba(251,248,242,0) 38%, rgba(251,248,242,0.92) 66%, #fbf8f2 100%)",
              }}
            />
            <span
              style={{
                position: "absolute",
                top: 16,
                left: 16,
                padding: "6px 12px",
                borderRadius: 999,
                background: "rgba(255,253,249,0.85)",
                backdropFilter: "blur(10px)",
                WebkitBackdropFilter: "blur(10px)",
                border: "1px solid rgba(159,109,71,0.2)",
                color: "#9f6d47",
                fontSize: "0.7rem",
                fontWeight: 700,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
              }}
            >
              Featured
            </span>
            <div style={{ position: "absolute", left: 22, right: 22, bottom: 20, color: "#33291f" }}>
              <p style={{ margin: "0 0 6px", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "#9f6d47" }}>
                {getReadingMinutes(featured)} min read
              </p>
              <h2
                style={{
                  fontFamily: DISPLAY,
                  fontSize: "1.6rem",
                  lineHeight: 1.2,
                  margin: "0 0 6px",
                  fontWeight: 600,
                  color: "#33291f",
                }}
              >
                {featured.title}
              </h2>
              <p style={{ margin: 0, fontSize: "0.95rem", lineHeight: 1.5, color: "#766858" }}>
                {featured.subtitle}
              </p>
            </div>
          </div>
        )}

        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            margin: "0 0 14px",
          }}
        >
          <h2 style={{ fontFamily: DISPLAY, fontSize: "1.25rem", fontWeight: 600, margin: 0, color: "#33291f" }}>
            More to read
          </h2>
          <span style={{ fontSize: "0.8rem", color: "#776a5a" }}>{rest.length} articles</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {rest.map((article) => (
            <div
              key={article.id}
              role="button"
              tabIndex={0}
              onClick={() => open(article.id)}
              onKeyDown={keyOpen(article.id)}
              className="community-card"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: 12,
                borderRadius: 22,
                background: "rgba(255,255,255,0.72)",
                border: "1px solid rgba(125,129,93,0.14)",
                boxShadow: "0 8px 24px -16px rgba(51,41,31,0.35)",
                cursor: "pointer",
              }}
            >
              <div
                style={{
                  flex: "0 0 92px",
                  height: 92,
                  borderRadius: 16,
                  overflow: "hidden",
                  background: "linear-gradient(135deg, #e8d3c0 0%, #dfe1d2 100%)",
                }}
              >
                <img
                  src={article.image}
                  alt=""
                  onError={hideBrokenImage}
                  style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    margin: "0 0 4px",
                    fontSize: "0.72rem",
                    color: "#9f6d47",
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                  }}
                >
                  {getReadingMinutes(article)} min read
                </p>
                <h3
                  style={{
                    fontFamily: DISPLAY,
                    fontSize: "1.05rem",
                    lineHeight: 1.3,
                    margin: "0 0 4px",
                    fontWeight: 600,
                    color: "#33291f",
                  }}
                >
                  {article.title}
                </h3>
                <p style={{ fontSize: "0.86rem", color: "#766858", margin: 0, lineHeight: 1.45 }}>
                  {article.subtitle}
                </p>
              </div>
              <span
                aria-hidden="true"
                style={{
                  flex: "0 0 32px",
                  height: 32,
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  background: "#f3efe5",
                  color: "#7d815d",
                  fontSize: "1rem",
                }}
              >
                →
              </span>
            </div>
          ))}
        </div>

        <div style={{ margin: "32px 0 0" }}>
          <CalmCorner />
        </div>

        {/* Food and cooking: everything food-related in one place */}
        <section
          aria-labelledby="food-title"
          style={{
            margin: "36px 0 0",
            padding: "20px 20px 6px",
            borderRadius: 28,
            background: "linear-gradient(165deg, #f3ecdf 0%, #fbf8f2 100%)",
            border: "1px solid rgba(125,129,93,0.14)",
          }}
        >
          <p style={{ margin: "0 0 4px", fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "#9f6d47" }}>
            Food and cooking
          </p>
          <h2 id="food-title" style={{ fontFamily: DISPLAY, fontSize: "1.3rem", fontWeight: 600, margin: "0 0 14px", color: "#33291f" }}>
            Eat well together
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            {FOOD_LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="community-card"
                style={{
                  display: "grid",
                  gap: 4,
                  padding: "13px 14px",
                  borderRadius: 18,
                  background: "rgba(255,255,255,0.85)",
                  border: "1px solid rgba(125,129,93,0.14)",
                  textDecoration: "none",
                  color: "#33291f",
                }}
              >
                <span aria-hidden="true" style={{ color: "#7d815d" }}><Icon name={l.icon} size={24} /></span>
                <span style={{ fontWeight: 700, fontSize: "0.93rem" }}>{l.title}</span>
                <span style={{ fontSize: "0.78rem", lineHeight: 1.4, color: "#766858" }}>{l.sub}</span>
              </a>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", margin: "20px 0 0" }}>
            <h3 style={{ fontFamily: DISPLAY, fontSize: "1.05rem", fontWeight: 600, margin: 0, color: "#33291f" }}>Recipe ideas</h3>
            <button
              type="button"
              onClick={() => open("recipes")}
              style={{ border: "none", background: "none", padding: "6px 0", color: "#9f6d47", fontFamily: SANS, fontSize: "0.85rem", fontWeight: 700, cursor: "pointer" }}
            >
              See all {recipes.length} →
            </button>
          </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, padding: "10px 0 16px" }}>
          {todaysRecipes().map((recipe) => {
            const style = CATEGORY_STYLE[recipe.category];
            return (
              <div
                key={recipe.id}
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
                  minWidth: 0,
                  borderRadius: 18,
                  overflow: "hidden",
                  background: "rgba(255,255,255,0.8)",
                  border: "1px solid rgba(125,129,93,0.14)",
                  boxShadow: "0 8px 22px -16px rgba(51,41,31,0.35)",
                  cursor: "pointer",
                }}
              >
                <div style={{ position: "relative", height: 78, background: style.bg, display: "grid", placeItems: "center", overflow: "hidden" }}>
                  <RecipeArt recipe={recipe} iconSize={32} />
                </div>
                <div style={{ padding: "8px 9px 10px" }}>
                  <p
                    style={{
                      margin: "0 0 3px",
                      fontSize: "0.58rem",
                      fontWeight: 700,
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      color: style.ink,
                    }}
                  >
                    {formatMinutes(recipe.minutes)}
                  </p>
                  <h3
                    style={{
                      fontFamily: DISPLAY,
                      fontSize: "0.8rem",
                      lineHeight: 1.25,
                      fontWeight: 600,
                      margin: 0,
                      color: "#33291f",
                    }}
                  >
                    {recipe.title}
                  </h3>
                </div>
              </div>
            );
          })}
        </div>
        </section>
      </div>
    </div>
  );
}
