import { BackIcon } from "./PageBack";
import { Icon } from "./Icon";
import { type CSSProperties } from "react";
import { recipes } from "../data/recipes";
import { useJourney } from "../lib/journey";
import { CUT_DOWN, EATING_WELL_INTRO, FOOD_GROUPS, NO_FADS } from "../data/eatingWell";

const DISPLAY = "'DM Serif Text', Georgia, serif";
const C = { heading: "#33291f", body: "#4a3f33", muted: "#766858", sage: "#7d815d", border: "rgba(125,129,93,0.16)" };

const card: CSSProperties = {
  background: "rgba(255,255,255,0.78)",
  border: `1px solid ${C.border}`,
  borderRadius: 24,
  padding: "18px 18px",
  marginBottom: 14,
  boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
};

/** The gentle "don't chase internet fads" note. `short` is a one-paragraph version with a link to the full guide. */
export function NoFadsNote({ short = false }: { short?: boolean }) {
  return (
    <section
      style={{ ...card, background: "linear-gradient(160deg, #fbefe6 0%, #fffdf9 100%)", border: "1px solid rgba(201,154,116,0.28)" }}
      aria-labelledby={short ? "no-fads-short" : "no-fads"}
    >
      <h2 id={short ? "no-fads-short" : "no-fads"} style={{ display: "flex", gap: 8, alignItems: "baseline", margin: "0 0 8px", fontFamily: DISPLAY, fontWeight: 600, fontSize: "1.15rem", color: C.heading }}>
        <span aria-hidden="true" style={{ color: "#a65d68" }}><Icon name="stop" size={19} /></span>
        {NO_FADS.title}
      </h2>
      {(short ? [NO_FADS.body[0], NO_FADS.body[1]] : NO_FADS.body).map((t) => (
        <p key={t} style={{ margin: "0 0 8px", fontSize: "0.94rem", lineHeight: 1.6, color: C.body }}>{t}</p>
      ))}
      {short && (
        <a href="#/recipes/eating-well" style={{ fontSize: "0.9rem", fontWeight: 700, color: "#9f6d47" }}>
          What the evidence does support →
        </a>
      )}
    </section>
  );
}

export default function EatingWell({ backButton, onBack }: { backButton: CSSProperties; onBack: () => void }) {
  const journey = useJourney();
  // No partner's sperm: talk about eggs only, and about "you" rather than "both of you" when solo.
  let intro = EATING_WELL_INTRO;
  if (journey.donorSperm) intro = intro.replace("Eggs and sperm take", "Eggs take");
  if (journey.solo) intro = intro.replace(", for both of you.", ".");
  return (
    <>
      <button type="button" onClick={onBack} className="article-back" style={{ ...backButton, marginBottom: 22 }}>
        <BackIcon label="Recipes" />
      </button>
      <p style={{ fontSize: "0.72rem", letterSpacing: "0.18em", textTransform: "uppercase", color: "#9f6d47", fontWeight: 700, margin: "0 0 10px" }}>Eating well</p>
      <h1 style={{ fontFamily: DISPLAY, fontSize: "2rem", lineHeight: 1.15, fontWeight: 600, margin: "0 0 10px", color: C.heading }}>{journey.donorSperm ? "Food for fertility" : "Food for egg and sperm health"}</h1>
      <p style={{ fontSize: "1rem", color: C.muted, margin: "0 0 18px", lineHeight: 1.6 }}>{intro}</p>

      {FOOD_GROUPS.filter((g) => !(journey.donorSperm && g.id === "partner")).map((g) => {
        const linked = g.recipeIds.map((id) => recipes.find((r) => r.id === id)).filter((r): r is NonNullable<typeof r> => Boolean(r));
        return (
          <section key={g.id} style={card} aria-labelledby={`fg-${g.id}`}>
            <h2 id={`fg-${g.id}`} style={{ display: "flex", gap: 10, alignItems: "center", margin: "0 0 8px", fontFamily: DISPLAY, fontWeight: 600, fontSize: "1.15rem", color: C.heading }}>
              <span aria-hidden="true" style={{ color: "#7d815d", display: "inline-flex" }}><Icon name={g.icon} size={22} /></span>
              {g.title}
            </h2>
            <p style={{ margin: "0 0 10px", fontSize: "0.95rem", lineHeight: 1.6, color: C.body }}>{journey.donorSperm ? g.why.replace(" for both partners", "") : g.why}</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {g.foods.map((f) => (
                <span key={f} style={{ padding: "5px 11px", borderRadius: 999, background: "#eceee0", color: "#4f5a35", fontSize: "0.82rem", fontWeight: 600 }}>{f}</span>
              ))}
            </div>
            {linked.length > 0 && (
              <p style={{ margin: "12px 0 0", fontSize: "0.88rem", lineHeight: 1.7, color: C.muted }}>
                <strong style={{ color: C.heading }}>Try: </strong>
                {linked.map((r, i) => (
                  <span key={r.id}>
                    <a href={`#/recipes/${r.id}`} style={{ color: "#6c7150", fontWeight: 700 }}>{r.title}</a>
                    {i < linked.length - 1 ? " · " : ""}
                  </span>
                ))}
              </p>
            )}
          </section>
        );
      })}

      <section style={card} aria-labelledby="cut-down">
        <h2 id="cut-down" style={{ margin: "0 0 8px", fontFamily: DISPLAY, fontWeight: 600, fontSize: "1.15rem", color: C.heading }}>Worth cutting down on</h2>
        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {CUT_DOWN.map((line) => (journey.donorSperm ? line.replace(/ If a partner's sperm is being used[^.]*\./, "") : line)).map((t) => (
            <li key={t} style={{ display: "flex", gap: 12, padding: "6px 0", fontSize: "0.94rem", lineHeight: 1.6, color: C.body }}>
              <span aria-hidden="true" style={{ flex: "0 0 8px", height: 8, borderRadius: "50%", background: C.sage, marginTop: 8 }} />
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </section>

      <NoFadsNote />

      <p style={{ margin: "6px 4px 0", fontSize: "0.8rem", lineHeight: 1.5, color: C.muted }}>
        Based on UK NHS guidance and published fertility research. This is general information, not medical advice. Your clinic knows your situation best.
      </p>
    </>
  );
}
