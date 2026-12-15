import { Icon } from "./Icon";
import React, { useEffect, useMemo, useState } from "react";
import { communityArticles, getReadingMinutes, type Article } from "../data/communityArticles";
import { FET_GUIDE_STEPS, FRESH_PROTOCOLS, FROZEN_PROTOCOLS, GLOSSARY, GUIDE_STEPS } from "../data/ivfGuide";
import { TOPICS } from "../data/ivfTopics";
import { formatMinutes, recipes } from "../data/recipes";
import { CATEGORY_STYLE, RecipeArt, openRecipe } from "./RecipesPage";
import { TOPICS as FORUM_TOPICS } from "../lib/forum";
import { SHELF_CHANGED, readArticles, savedArticles, toggleSaved } from "../lib/articleShelf";
import { COUPLE_ONLY_ARTICLES, useJourney } from "../lib/journey";

interface CommunityPageProps {
  onNavigate: (page: string) => void;
  /** Show the forum card (only for people who can use the forum). */
  forumAvailable?: boolean;
  /** On a supporter's phone: suggestions are for supporters. */
  partnerView?: boolean;
}

const DISPLAY = "'DM Serif Text', Georgia, serif";
const SANS = "'DM Sans', ui-sans-serif, system-ui, sans-serif";
const INK = "#33291f";
const MUTED = "#766858";
const ACCENT = "#9f6d47";
const SAGE = "#7d815d";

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

/** Which articles sit in which section. Anything not listed goes under "Learn". */
const CARE_IDS = ["two-week-wait", "mental-health", "talking-together", "for-supporters", "family-friends", "intimacy", "everyday-life", "hard-days"];

/** Suggestions for the stage chosen in About me. "ivf-guide" is the IVF explained page. */
const FOR_STAGE: Record<string, string[]> = {
  Preparing: ["ivf-guide", "injection-tips", "clinic-questions"],
  Stimulation: ["injection-tips", "egg-collection-day", "everyday-life"],
  "Egg collection": ["egg-collection-day", "ivf-guide", "mental-health"],
  Fertilisation: ["ivf-guide", "egg-collection-day", "mental-health"],
  "Fresh embryo transfer": ["two-week-wait", "everyday-life", "mental-health"],
  "Frozen embryo transfer": ["frozen-transfer", "two-week-wait", "everyday-life"],
  "Two-week wait": ["two-week-wait", "mental-health", "pregnancy-after-ivf"],
  Recovery: ["mental-health", "talking-together", "ivf-guide"],
  "IUI preparing": ["iui-guide", "clinic-questions", "injection-tips"],
  Monitoring: ["iui-guide", "everyday-life", "mental-health"],
  Insemination: ["iui-guide", "two-week-wait", "everyday-life"],
};

function readProfile(): { stage: string } {
  try {
    const p = JSON.parse(localStorage.getItem("ivf-profile") || "{}");
    return { stage: typeof p?.cycleStage === "string" ? p.cycleStage : "" };
  } catch {
    return { stage: "" };
  }
}

/** Opens IVF explained on a particular tab (read once by that page). */
function openGuide(onNavigate: (p: string) => void, target: { section: string; topic?: string; query?: string; frozen?: boolean }) {
  try {
    sessionStorage.setItem("ivf-guide-open", JSON.stringify(target));
  } catch {
    /* ignore */
  }
  onNavigate("ivf-guide");
}

type Hit = { key: string; kind: string; title: string; sub: string; open: () => void };

const card: React.CSSProperties = {
  borderRadius: 22,
  background: "rgba(255,253,249,0.9)",
  border: "1px solid rgba(125,129,93,0.14)",
  boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
};

function SectionTitle({ eyebrow, title, right }: { eyebrow?: string; title: string; right?: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 10, margin: "26px 2px 12px" }}>
      <div>
        {eyebrow && <p style={{ margin: "0 0 3px", fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: ACCENT }}>{eyebrow}</p>}
        <h2 style={{ fontFamily: DISPLAY, fontSize: "1.3rem", fontWeight: 600, margin: 0, color: INK }}>{title}</h2>
      </div>
      {right}
    </div>
  );
}

function ArticleRow({ article, read, saved, onOpen, onSave }: { article: Article; read: boolean; saved: boolean; onOpen: () => void; onSave: () => void }) {
  return (
    <div className="community-card" style={{ ...card, display: "flex", alignItems: "center", gap: 12, padding: 10 }}>
      <button
        type="button"
        onClick={onOpen}
        style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 12, padding: 0, border: "none", background: "none", textAlign: "left", cursor: "pointer", fontFamily: SANS }}
      >
        <span style={{ flex: "0 0 64px", height: 64, borderRadius: 14, overflow: "hidden", background: "linear-gradient(135deg, #e8d3c0 0%, #dfe1d2 100%)" }}>
          <img src={article.image} alt="" onError={hideBrokenImage} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontFamily: DISPLAY, fontSize: "1rem", lineHeight: 1.25, fontWeight: 600, color: INK }}>{article.title}</span>
          <span style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", margin: "2px 0 4px", fontSize: "0.82rem", lineHeight: 1.4, color: MUTED }}>{article.subtitle}</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.72rem", fontWeight: 700, color: ACCENT }}>
            {getReadingMinutes(article)} min read
            {read && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 3, color: SAGE }}>
                <Icon name="check" size={13} color="inherit" /> Read
              </span>
            )}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={onSave}
        aria-pressed={saved}
        aria-label={saved ? `Remove ${article.title} from saved` : `Save ${article.title} for later`}
        style={{ flex: "0 0 40px", height: 40, borderRadius: "50%", border: "none", background: saved ? INK : "#f3efe5", color: saved ? "#fbf8f2" : SAGE, display: "grid", placeItems: "center", cursor: "pointer" }}
      >
        <Icon name="bookmark" size={17} color="inherit" />
      </button>
    </div>
  );
}

export default function CommunityPage({ onNavigate, forumAvailable, partnerView = false }: CommunityPageProps) {
  const [readIds, setReadIds] = useState(readArticles);
  const [savedIds, setSavedIds] = useState(savedArticles);
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState<string[]>([]);
  useEffect(() => {
    const refresh = () => {
      setReadIds(readArticles());
      setSavedIds(savedArticles());
    };
    window.addEventListener(SHELF_CHANGED, refresh);
    window.addEventListener("ivf-sync-changed", refresh);
    return () => {
      window.removeEventListener(SHELF_CHANGED, refresh);
      window.removeEventListener("ivf-sync-changed", refresh);
    };
  }, []);

  const byId = (id: string) => communityArticles.find((a) => a.id === id);
  const open = (id: string) => onNavigate(id);
  const save = (id: string) => {
    toggleSaved(id);
    setSavedIds(savedArticles());
  };

  // "For where you are now"
  const { stage } = readProfile();
  const { solo } = useJourney();
  const suggestions = useMemo(() => {
    let ids = partnerView ? ["for-supporters", ...(FOR_STAGE[stage] ?? ["ivf-guide", "talking-together"])] : FOR_STAGE[stage] ?? ["ivf-guide", "clinic-questions", "mental-health"];
    // Around Christmas, the hard days article is worth a nudge.
    const m = new Date().getMonth();
    if (m === 11) ids = [...ids.slice(0, 2), "hard-days"];
    if (solo) ids = [...ids.filter((id) => !COUPLE_ONLY_ARTICLES.includes(id)), "everyday-life", "mental-health"];
    return [...new Set(ids)].slice(0, 3);
  }, [stage, partnerView, solo]);
  const stageLabel = stage ? stage.replace("IUI preparing", "Preparing for IUI").replace("Insemination", "IUI day") : "";

  // Search across everything
  const hits: Hit[] = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const match = (...texts: (string | undefined)[]) => {
      const hay = texts.join(" ").toLowerCase();
      return words.every((w) => hay.includes(w));
    };
    const out: Hit[] = [];
    for (const a of communityArticles) {
      if (match(a.title, a.subtitle, ...a.sections.flatMap((s) => [s.heading, s.summary, ...(s.paragraphs ?? []), ...(s.list ?? [])])))
        out.push({ key: `a-${a.id}`, kind: "Article", title: a.title, sub: a.subtitle, open: () => open(a.id) });
    }
    for (const [steps, frozen] of [[GUIDE_STEPS, false], [FET_GUIDE_STEPS, true]] as const) {
      for (const st of steps) {
        if (match(st.title, st.summary, ...st.whatHappens, st.howItFeels))
          out.push({ key: `s-${frozen}-${st.id}`, kind: frozen ? "Frozen transfer step" : "IVF step", title: st.title, sub: st.summary, open: () => openGuide(onNavigate, { section: "journey", frozen }) });
      }
    }
    for (const [list, frozen] of [[FRESH_PROTOCOLS, false], [FROZEN_PROTOCOLS, true]] as const) {
      for (const p of list) {
        if (match(p.name, p.alsoCalled, p.summary, ...p.howItWorks, p.oftenUsedFor, p.medicines, p.goodToKnow))
          out.push({ key: `p-${p.name}`, kind: "Protocol", title: p.name.replace(" / ", " or "), sub: p.summary, open: () => openGuide(onNavigate, { section: "protocols", frozen }) });
      }
    }
    for (const t of TOPICS) {
      const text = t.parts.flatMap((part) => [part.label, ...part.blocks.flatMap((b) => ("text" in b ? [b.text] : "items" in b ? b.items.map((it) => (typeof it === "string" ? it : `${it.title} ${it.text} ${"tag" in it ? it.tag ?? "" : ""}`)) : []))]);
      if (match(t.title, t.blurb, ...text)) out.push({ key: `t-${t.id}`, kind: "Guide", title: t.title, sub: t.blurb, open: () => openGuide(onNavigate, { section: "guides", topic: t.id }) });
    }
    for (const g of GLOSSARY) {
      if (match(g.term, g.meaning)) out.push({ key: `g-${g.term}`, kind: "IVF word", title: g.term, sub: g.meaning, open: () => openGuide(onNavigate, { section: "words", query: g.term }) });
    }
    for (const r of recipes) {
      if (match(r.title, r.description, ...r.ingredients)) out.push({ key: `r-${r.id}`, kind: "Recipe", title: r.title, sub: r.description, open: () => openRecipe(r.id) });
    }
    return out;
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  const saved = savedIds.map(byId).filter((a): a is Article => Boolean(a));
  const care = CARE_IDS.filter((id) => !(solo && COUPLE_ONLY_ARTICLES.includes(id))).map(byId).filter((a): a is Article => Boolean(a));
  const learn = communityArticles.filter((a) => !CARE_IDS.includes(a.id));

  const group = (id: string, items: Article[], limit = 4) => {
    const all = showAll.includes(id);
    const shown = all ? items : items.slice(0, limit);
    return (
      <>
        <div style={{ display: "grid", gap: 10 }}>
          {shown.map((a) => (
            <ArticleRow key={a.id} article={a} read={readIds.includes(a.id)} saved={savedIds.includes(a.id)} onOpen={() => open(a.id)} onSave={() => save(a.id)} />
          ))}
        </div>
        {items.length > limit && (
          <button
            type="button"
            onClick={() => setShowAll((s) => (all ? s.filter((x) => x !== id) : [...s, id]))}
            style={{ display: "block", margin: "10px auto 0", padding: "8px 14px", border: "none", background: "none", color: ACCENT, fontFamily: SANS, fontSize: "0.86rem", fontWeight: 700, cursor: "pointer" }}
          >
            {all ? "Show fewer" : `Show all ${items.length}`}
          </button>
        )}
      </>
    );
  };

  return (
    <div
      style={{
        background:
          "radial-gradient(120% 60% at 100% 0%, #f4e9dc 0%, rgba(244,233,220,0) 60%), linear-gradient(180deg, #fbf8f2 0%, #f1f1e7 100%)",
        padding: "32px 20px 0",
        fontFamily: SANS,
        color: "#3a3226",
      }}
    >
      <div style={{ maxWidth: 560, margin: "0 auto" }}>
        <p style={{ fontSize: "0.72rem", letterSpacing: "0.18em", textTransform: "uppercase", color: ACCENT, fontWeight: 700, margin: "0 0 10px" }}>Support Library</p>
        <h1 style={{ fontFamily: DISPLAY, fontSize: "2.1rem", lineHeight: 1.15, fontWeight: 600, margin: "0 0 8px", color: INK, letterSpacing: "-0.01em" }}>Community</h1>
        <p style={{ fontSize: "1rem", color: MUTED, margin: "0 0 18px", lineHeight: 1.55, maxWidth: 420 }}>A quiet space with support, guidance and comfort for your journey.</p>

        {/* Search everything */}
        <label style={{ position: "relative", display: "block" }}>
          <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>Search articles, guides, IVF words and recipes</span>
          <span aria-hidden="true" style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: SAGE, display: "flex" }}>
            <Icon name="search" size={18} color="inherit" />
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search, e.g. progesterone or OHSS"
            style={{ width: "100%", boxSizing: "border-box", padding: "13px 14px 13px 42px", borderRadius: 16, border: "1px solid rgba(125,129,93,0.28)", background: "#fffdf9", fontFamily: SANS, fontSize: "1rem", color: INK }}
          />
        </label>

        {query.trim() ? (
          <section aria-label="Search results" style={{ margin: "14px 0 20px" }}>
            <p style={{ margin: "0 2px 10px", fontSize: "0.85rem", color: MUTED }}>
              {hits.length ? `${hits.length} ${hits.length === 1 ? "result" : "results"}` : "Nothing found. Try another word, or ask in the forum or your clinic."}
            </p>
            <div style={{ ...card, overflow: "hidden" }}>
              {hits.slice(0, 30).map((h, i) => (
                <button
                  key={h.key}
                  type="button"
                  onClick={h.open}
                  style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "12px 14px", border: "none", borderTop: i === 0 ? "none" : "1px solid rgba(125,129,93,0.12)", background: "none", textAlign: "left", cursor: "pointer", fontFamily: SANS }}
                >
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontSize: "0.68rem", fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: ACCENT }}>{h.kind}</span>
                    <span style={{ display: "block", margin: "1px 0", fontWeight: 700, fontSize: "0.95rem", color: INK }}>{h.title}</span>
                    <span style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", fontSize: "0.82rem", lineHeight: 1.4, color: MUTED }}>{h.sub}</span>
                  </span>
                  <span aria-hidden="true" style={{ color: SAGE }}>→</span>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <>
            {/* The forum, front and centre */}
            {forumAvailable && (
              <section
                aria-labelledby="forum-hero"
                style={{ position: "relative", overflow: "hidden", margin: "16px 0 0", padding: "18px 18px 16px", borderRadius: 26, background: "linear-gradient(150deg, #f6dfe0 0%, #fbefec 45%, #fffaf6 100%)", border: "1px solid rgba(166,93,104,0.22)", boxShadow: "0 16px 34px -22px rgba(140,70,80,0.55)" }}
              >
                <svg aria-hidden="true" viewBox="0 0 120 90" style={{ position: "absolute", right: -10, top: -8, width: 110, opacity: 0.9 }}>
                  <rect x="40" y="10" width="70" height="40" rx="16" fill="#fffdf9" />
                  <path d="M92 50l8 12 2-12z" fill="#fffdf9" />
                  <rect x="12" y="38" width="62" height="36" rx="14" fill="#d79a9f" />
                  <path d="M26 74l-6 10 12-10z" fill="#d79a9f" />
                  <circle cx="62" cy="30" r="3.2" fill="#d79a9f" /><circle cx="75" cy="30" r="3.2" fill="#d79a9f" /><circle cx="88" cy="30" r="3.2" fill="#d79a9f" />
                  <path d="M43 52c-2-5-11-6-11 0 0 5 11 11 11 11s11-6 11-11c0-6-9-5-11 0Z" fill="#fffdf9" transform="translate(0 -4)" />
                </svg>
                <p style={{ margin: "0 0 4px", fontSize: "0.7rem", fontWeight: 800, letterSpacing: "0.16em", textTransform: "uppercase", color: "#a65d68" }}>Community forum</p>
                <h2 id="forum-hero" style={{ maxWidth: "64%", margin: "0 0 6px", fontFamily: DISPLAY, fontSize: "1.45rem", lineHeight: 1.2, fontWeight: 600, color: INK }}>Talk to people who really get it</h2>
                <p style={{ maxWidth: "78%", margin: "0 0 14px", fontSize: "0.9rem", lineHeight: 1.5, color: "#6f5d58" }}>Ask questions, share how you're feeling, and support others going through IVF. Only your nickname is shown.</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
                  {FORUM_TOPICS.filter((t) => t.id !== "partners" || partnerView).map((t) => (
                    <a key={t.id} href={`#/forum/t/${t.id}`} style={{ padding: "6px 11px", borderRadius: 999, background: "rgba(255,253,249,0.85)", border: "1px solid rgba(166,93,104,0.2)", color: "#7d4450", fontSize: "0.78rem", fontWeight: 700, textDecoration: "none" }}>
                      {t.title}
                    </a>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => open("forum")}
                  style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "11px 18px", borderRadius: 999, border: "none", background: "#8c4a56", color: "#fffaf6", fontFamily: SANS, fontSize: "0.92rem", fontWeight: 700, cursor: "pointer", boxShadow: "0 8px 18px -10px rgba(140,74,86,0.8)" }}
                >
                  <Icon name="chat" size={17} color="inherit" /> Open the forum
                </button>
              </section>
            )}

            {/* For where you are now */}
            <SectionTitle eyebrow={stageLabel ? `Right now · ${stageLabel}` : "A good place to start"} title={partnerView ? "For you right now" : "For where you are now"} />
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${suggestions.length}, minmax(0, 1fr))`, gap: 10 }}>
              {suggestions.map((id) => {
                const a = byId(id);
                const isGuide = id === "ivf-guide";
                const title = isGuide ? "IVF, explained simply" : a?.title ?? "";
                return (
                  <button
                    key={id}
                    type="button"
                    className="community-card"
                    onClick={() => open(id)}
                    style={{ ...card, minWidth: 0, padding: 0, overflow: "hidden", textAlign: "left", cursor: "pointer", fontFamily: SANS }}
                  >
                    <span style={{ display: "grid", placeItems: "center", height: 76, background: isGuide ? "linear-gradient(155deg, #eef0e3 0%, #fffdf9 90%)" : "#f6efe3", overflow: "hidden" }}>
                      {isGuide ? <Icon name="sprout" size={30} /> : <img src={a?.image} alt="" onError={hideBrokenImage} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                    </span>
                    <span style={{ display: "block", padding: "9px 10px 11px" }}>
                      <span style={{ display: "block", fontFamily: DISPLAY, fontSize: "0.88rem", lineHeight: 1.25, fontWeight: 600, color: INK }}>{title}</span>
                      {readIds.includes(id) && (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 3, marginTop: 4, fontSize: "0.68rem", fontWeight: 700, color: SAGE }}>
                          <Icon name="check" size={12} color="inherit" /> Read
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {saved.length > 0 && (
              <>
                <SectionTitle eyebrow="Saved for later" title="Your saved reads" />
                {group("saved", saved, 3)}
              </>
            )}

            {/* Learn */}
            <SectionTitle eyebrow="Learn" title="Understanding treatment" />
            <button
              type="button"
              onClick={() => open("ivf-guide")}
              className="community-card"
              style={{ ...card, display: "flex", alignItems: "center", gap: 14, width: "100%", padding: "14px 16px", marginBottom: 10, background: "linear-gradient(155deg, #eef0e3 0%, #fffdf9 70%)", textAlign: "left", cursor: "pointer", fontFamily: SANS }}
            >
              <span aria-hidden="true" style={{ flex: "0 0 auto", width: 46, height: 46, borderRadius: 16, display: "grid", placeItems: "center", background: "#fffdf9", color: SAGE }}>
                <Icon name="sprout" size={24} color="inherit" />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontFamily: DISPLAY, fontSize: "1.08rem", color: INK }}>IVF, explained simply</span>
                <span style={{ display: "block", fontSize: "0.85rem", color: MUTED }}>The journey, protocols, guides and IVF words.</span>
              </span>
              <span aria-hidden="true" style={{ color: SAGE, fontSize: "1.3rem" }}>›</span>
            </button>
            {group("learn", learn)}

            {/* Look after yourselves */}
            <SectionTitle eyebrow="Wellbeing" title={solo ? "Look after yourself" : "Look after yourselves"} />
            {group("care", care)}

            <div style={{ height: 18 }} />
        {/* Food and cooking: everything food-related in one place */}
        <section
          aria-labelledby="food-title"
          style={{
            margin: "8px 0 0",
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

            {/* Talk */}
            <div style={{ height: 8 }} />
            <SectionTitle eyebrow="Support" title="You're not on your own" />
            <div style={{ display: "grid", gap: 10 }}>
              <section aria-labelledby="need-to-talk" style={{ ...card, padding: "14px 16px" }}>
                <h3 id="need-to-talk" style={{ display: "flex", alignItems: "center", gap: 8, margin: "0 0 4px", fontFamily: DISPLAY, fontSize: "1.08rem", fontWeight: 600, color: INK }}>
                  <Icon name="heart" size={18} /> Need to talk to someone?
                </h3>
                <p style={{ margin: "0 0 8px", fontSize: "0.85rem", lineHeight: 1.5, color: MUTED }}>It's always okay to reach out.</p>
                {[
                  { title: "Your clinic's counsellor", sub: "Every licensed UK clinic must offer counselling. Just ask.", href: "", label: "" },
                  { title: "Fertility Network UK", sub: "Free support line, groups and information.", href: "https://fertilitynetworkuk.org", label: "Visit" },
                  { title: "Samaritans", sub: "Free, any time, day or night: 116 123", href: "tel:116123", label: "Call" },
                ].map((r) => (
                  <div key={r.title} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderTop: "1px solid rgba(125,129,93,0.12)" }}>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: "block", fontWeight: 700, fontSize: "0.92rem", color: INK }}>{r.title}</span>
                      <span style={{ display: "block", fontSize: "0.82rem", lineHeight: 1.4, color: MUTED }}>{r.sub}</span>
                    </span>
                    {r.href && (
                      <a
                        href={r.href}
                        target={r.href.startsWith("http") ? "_blank" : undefined}
                        rel="noreferrer"
                        style={{ flex: "0 0 auto", padding: "8px 14px", borderRadius: 999, background: "#eef0e3", color: "#5f6544", fontSize: "0.82rem", fontWeight: 700, textDecoration: "none" }}
                      >
                        {r.label}
                      </a>
                    )}
                  </div>
                ))}
                <p style={{ margin: "6px 0 0", fontSize: "0.78rem", lineHeight: 1.45, color: MUTED }}>In an emergency, call 999.</p>
              </section>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
