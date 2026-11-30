import React from "react";
import { communityArticles, getReadingMinutes } from "../data/communityArticles";
import { formatMinutes, recipes } from "../data/recipes";
import { CATEGORY_STYLE, RecipeArt, openRecipe } from "./RecipesPage";

interface CommunityPageProps {
  onNavigate: (page: string) => void;
}

const DISPLAY = "'Lora', Georgia, serif";
const SANS = "'Nunito Sans', ui-sans-serif, system-ui, sans-serif";

function hideBrokenImage(e: React.SyntheticEvent<HTMLImageElement>) {
  e.currentTarget.style.visibility = "hidden";
}

export default function CommunityPage({ onNavigate }: CommunityPageProps) {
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
          <span style={{ fontSize: "0.8rem", color: "#a09382" }}>{rest.length} articles</span>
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

        {/* Recipes */}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            margin: "36px 0 4px",
          }}
        >
          <h2 style={{ fontFamily: DISPLAY, fontSize: "1.25rem", fontWeight: 600, margin: 0, color: "#33291f" }}>
            Fertility-Friendly Recipes
          </h2>
          <button
            type="button"
            onClick={() => open("recipes")}
            style={{
              border: "none",
              background: "none",
              padding: 0,
              color: "#9f6d47",
              fontFamily: SANS,
              fontSize: "0.85rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            See all →
          </button>
        </div>
        <p style={{ fontSize: "0.9rem", color: "#766858", margin: "0 0 14px", lineHeight: 1.5 }}>
          From nourishing bowls to cosy comfort food.
        </p>

        <div
          style={{
            display: "flex",
            gap: 12,
            overflowX: "auto",
            margin: "0 -20px",
            padding: "4px 20px 16px",
            scrollSnapType: "x mandatory",
            scrollPaddingLeft: 20,
            scrollbarWidth: "none",
          }}
        >
          {recipes.map((recipe) => {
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
                  flex: "0 0 160px",
                  scrollSnapAlign: "start",
                  borderRadius: 20,
                  overflow: "hidden",
                  background: "rgba(255,255,255,0.8)",
                  border: "1px solid rgba(125,129,93,0.14)",
                  boxShadow: "0 8px 22px -16px rgba(51,41,31,0.35)",
                  cursor: "pointer",
                }}
              >
                <div style={{ position: "relative", height: 104, background: style.bg, display: "grid", placeItems: "center" }}>
                  <RecipeArt recipe={recipe} iconSize={44} />
                </div>
                <div style={{ padding: "10px 12px 12px" }}>
                  <p
                    style={{
                      margin: "0 0 3px",
                      fontSize: "0.66rem",
                      fontWeight: 700,
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      color: style.ink,
                    }}
                  >
                    {recipe.comfort ? "Comfort" : recipe.category} · {formatMinutes(recipe.minutes)}
                  </p>
                  <h3
                    style={{
                      fontFamily: DISPLAY,
                      fontSize: "0.92rem",
                      lineHeight: 1.3,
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
      </div>
    </div>
  );
}
