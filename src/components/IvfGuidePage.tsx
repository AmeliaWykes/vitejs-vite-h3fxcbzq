import { BackIcon } from "./PageBack";
import { Icon } from "./Icon";
import { useState, type CSSProperties } from "react";
import { FET_STEPS, GLOSSARY, GUIDE_STEPS } from "../data/ivfGuide";

type IvfGuidePageProps = {
  onBack: () => void;
  onOpenArticle?: (id: string) => void;
};

const DISPLAY = "'DM Serif Text', Georgia, serif";
const SANS = "'DM Sans', ui-sans-serif, system-ui, sans-serif";
const C = {
  heading: "#33291f",
  body: "#4a3f33",
  muted: "#766858",
  sage: "#7d815d",
  sageDark: "#5f6544",
  sageSoft: "#eef0e3",
  blush: "#9a5560",
  blushSoft: "#fbeff0",
  border: "rgba(125,129,93,0.16)",
};

const card: CSSProperties = {
  background: "rgba(255,253,249,0.85)",
  border: `1px solid ${C.border}`,
  borderRadius: 24,
  boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
};
const eyebrow: CSSProperties = {
  margin: "0 0 8px",
  fontSize: "0.72rem",
  fontWeight: 700,
  letterSpacing: "0.16em",
  textTransform: "uppercase",
  color: "#9f6d47",
};
const sectionTitle: CSSProperties = {
  fontFamily: DISPLAY,
  fontSize: "1.35rem",
  fontWeight: 600,
  color: C.heading,
  margin: "0 0 6px",
};

function StepCard({ index, open, onToggle }: { index: number; open: boolean; onToggle: () => void }) {
  const step = GUIDE_STEPS[index];
  const isLast = index === GUIDE_STEPS.length - 1;
  return (
    <li style={{ display: "flex", gap: 12 }}>
      <div style={{ flex: "0 0 30px", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <span
          aria-hidden="true"
          style={{
            width: 30,
            height: 30,
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            background: open ? C.sage : C.sageSoft,
            color: open ? "#fffdf9" : C.sageDark,
            fontWeight: 800,
            fontSize: "0.85rem",
            marginTop: 14,
            transition: "background 0.2s ease",
          }}
        >
          {index + 1}
        </span>
        {!isLast && <span aria-hidden="true" style={{ flex: 1, width: 2, background: "rgba(125,129,93,0.18)", marginTop: 6 }} />}
      </div>

      <div style={{ ...card, flex: 1, minWidth: 0, marginBottom: 12, overflow: "hidden" }}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={`step-${step.id}`}
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 10,
            width: "100%",
            padding: "14px 16px",
            border: "none",
            background: "none",
            textAlign: "left",
            cursor: "pointer",
            fontFamily: SANS,
          }}
        >
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontFamily: DISPLAY, fontSize: "1.05rem", fontWeight: 600, color: C.heading }}>
              {step.title}
            </span>
            <span style={{ display: "block", margin: "3px 0 8px", fontSize: "0.9rem", lineHeight: 1.5, color: C.muted }}>
              {step.summary}
            </span>
            <span
              style={{
                display: "inline-block",
                padding: "3px 10px",
                borderRadius: 999,
                background: C.sageSoft,
                color: C.sageDark,
                fontSize: "0.75rem",
                fontWeight: 700,
              }}
            >
              <Icon name="timer" size={14} /> {step.duration}
            </span>
          </span>
          <span
            aria-hidden="true"
            style={{
              flex: "0 0 auto",
              marginTop: 2,
              color: C.sage,
              fontSize: "1.1rem",
              transform: open ? "rotate(180deg)" : "none",
              transition: "transform 0.2s ease",
            }}
          >
            ⌄
          </span>
        </button>

        {open && (
          <div id={`step-${step.id}`} style={{ padding: "0 16px 16px" }}>
            <p style={{ margin: "4px 0 6px", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: C.sage }}>
              What happens
            </p>
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {step.whatHappens.map((t, i) => (
                <li key={i} style={{ display: "flex", gap: 10, padding: "5px 0", fontSize: "0.94rem", lineHeight: 1.6, color: C.body }}>
                  <span aria-hidden="true" style={{ flex: "0 0 6px", height: 6, borderRadius: "50%", background: C.sage, marginTop: 9 }} />
                  <span>{t}</span>
                </li>
              ))}
            </ul>

            <div style={{ marginTop: 12, padding: "12px 14px", borderRadius: 16, background: "#f8f4ec" }}>
              <p style={{ margin: "0 0 4px", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#9f6d47" }}>
                How it might feel
              </p>
              <p style={{ margin: 0, fontSize: "0.92rem", lineHeight: 1.6, color: C.body }}>{step.howItFeels}</p>
            </div>

            <div style={{ marginTop: 10, padding: "12px 14px", borderRadius: 16, background: C.blushSoft }}>
              <p style={{ margin: "0 0 4px", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: C.blush }}>
                <Icon name="heart" size={13} /> For a partner or supporter
              </p>
              <p style={{ margin: 0, fontSize: "0.92rem", lineHeight: 1.6, color: C.body }}>{step.partnerTip}</p>
            </div>
          </div>
        )}
      </div>
    </li>
  );
}

export default function IvfGuidePage({ onBack, onOpenArticle }: IvfGuidePageProps) {
  const [openId, setOpenId] = useState<string | null>(GUIDE_STEPS[0].id);
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const terms = q
    ? GLOSSARY.filter((g) => g.term.toLowerCase().includes(q) || g.meaning.toLowerCase().includes(q))
    : GLOSSARY;

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(120% 50% at 100% 0%, #eef0e3 0%, rgba(238,240,227,0) 60%), linear-gradient(180deg, #fbf8f2 0%, #f1f1e7 100%)",
        padding: "24px 20px 120px",
        fontFamily: SANS,
        color: C.body,
      }}
    >
      <div style={{ maxWidth: 600, margin: "0 auto" }}>
        <button
          type="button"
          onClick={onBack}
          className="article-back"
          style={{
            display: "inline-grid",
            placeItems: "center",
            position: "relative",
            width: 42,
            height: 42,
            padding: 0,
            marginBottom: 22,
            borderRadius: 999,
            border: `1px solid ${C.border}`,
            background: "rgba(255,255,255,0.75)",
            color: C.heading,
            fontFamily: SANS,
            fontSize: "0.82rem",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          <BackIcon label="Community" />
        </button>

        <p style={eyebrow}>Start here</p>
        <h1 style={{ fontFamily: DISPLAY, fontSize: "2rem", lineHeight: 1.15, fontWeight: 600, margin: "0 0 10px", color: C.heading }}>
          IVF, explained simply
        </h1>
        <p style={{ fontSize: "1rem", lineHeight: 1.6, color: C.muted, margin: "0 0 22px" }}>
          A gentle, jargon-free walk through a typical IVF cycle, for you and anyone supporting you. Tap a step to read more.
        </p>

        {/* The journey */}
        <h2 style={sectionTitle}>The journey, step by step</h2>
        <p style={{ margin: "0 0 14px", fontSize: "0.9rem", color: C.muted }}>
          A whole cycle usually takes around 4 to 6 weeks from starting injections to test day.
        </p>
        <ol style={{ listStyle: "none", margin: "0 0 26px", padding: 0 }}>
          {GUIDE_STEPS.map((s, i) => (
            <StepCard key={s.id} index={i} open={openId === s.id} onToggle={() => setOpenId(openId === s.id ? null : s.id)} />
          ))}
        </ol>

        {/* FET */}
        <section style={{ ...card, padding: "20px 18px", marginBottom: 26, background: "linear-gradient(155deg, #fbeff0 0%, #fffdf9 65%)" }}>
          <p style={{ ...eyebrow, color: C.blush }}>Frozen embryo transfer</p>
          <h2 style={{ ...sectionTitle, fontSize: "1.2rem" }}>Using a frozen embryo</h2>
          <p style={{ margin: "0 0 12px", fontSize: "0.92rem", lineHeight: 1.6, color: C.muted }}>
            If you have embryos frozen from an earlier cycle, there's no stimulation or egg collection. Instead, a frozen
            transfer cycle usually looks like this:
          </p>
          <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {FET_STEPS.map((s, i) => (
              <li key={s.title} style={{ display: "flex", gap: 12, padding: "8px 0", borderTop: i === 0 ? "none" : "1px solid rgba(154,85,96,0.12)" }}>
                <span
                  aria-hidden="true"
                  style={{
                    flex: "0 0 24px",
                    height: 24,
                    borderRadius: "50%",
                    display: "grid",
                    placeItems: "center",
                    background: "#fffdf9",
                    border: "1px solid rgba(154,85,96,0.25)",
                    color: C.blush,
                    fontSize: "0.75rem",
                    fontWeight: 800,
                    marginTop: 1,
                  }}
                >
                  {i + 1}
                </span>
                <span>
                  <strong style={{ display: "block", color: C.heading, fontSize: "0.95rem" }}>{s.title}</strong>
                  <span style={{ fontSize: "0.9rem", lineHeight: 1.55, color: C.body }}>{s.text}</span>
                </span>
              </li>
            ))}
          </ol>
          <p style={{ margin: "10px 0 0", fontSize: "0.85rem", color: C.muted }}>A frozen cycle usually takes around 3 to 5 weeks.</p>
        </section>

        {/* Glossary */}
        <section style={{ ...card, padding: "20px 18px", marginBottom: 26 }}>
          <p style={{ ...eyebrow, color: C.sage }}>Jargon buster</p>
          <h2 style={{ ...sectionTitle, fontSize: "1.2rem" }}>IVF words, in plain English</h2>
          <label style={{ display: "block", margin: "10px 0 6px" }}>
            <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>Search IVF words</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search, e.g. AMH or blastocyst"
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "12px 14px",
                borderRadius: 14,
                border: "1px solid rgba(125,129,93,0.3)",
                background: "#fffdf9",
                fontFamily: SANS,
                fontSize: "1rem",
                color: C.heading,
              }}
            />
          </label>
          {terms.length === 0 ? (
            <p style={{ margin: "12px 0 0", fontSize: "0.92rem", color: C.muted }}>
              No matches. Try a different word, or ask your clinic. There are no silly questions.
            </p>
          ) : (
            <dl style={{ margin: 0 }}>
              {terms.map((g, i) => (
                <div key={g.term} style={{ padding: "11px 0", borderTop: i === 0 ? "none" : `1px solid ${C.border}` }}>
                  <dt style={{ fontWeight: 800, color: C.heading, fontSize: "0.95rem" }}>{g.term}</dt>
                  <dd style={{ margin: "2px 0 0", fontSize: "0.92rem", lineHeight: 1.6, color: C.body }}>{g.meaning}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        {onOpenArticle && (
          <button
            type="button"
            onClick={() => onOpenArticle("clinic-questions")}
            className="community-card"
            style={{
              ...card,
              display: "flex",
              alignItems: "center",
              gap: 14,
              width: "100%",
              padding: "16px 18px",
              marginBottom: 20,
              textAlign: "left",
              cursor: "pointer",
              fontFamily: SANS,
            }}
          >
            <span style={{ flex: 1 }}>
              <span style={{ display: "block", fontFamily: DISPLAY, fontWeight: 600, fontSize: "1.02rem", color: C.heading }}>
                Questions to ask your clinic
              </span>
              <span style={{ display: "block", marginTop: 2, fontSize: "0.88rem", color: C.muted }}>
                A ready-made list to bring to your next appointment.
              </span>
            </span>
            <span aria-hidden="true" style={{ color: C.sage, fontSize: "1.1rem" }}>
              →
            </span>
          </button>
        )}

        <p style={{ margin: "0 6px", fontSize: "0.82rem", lineHeight: 1.6, color: "#776a5a", textAlign: "center" }}>
          General information based on NHS and HFEA guidance. Every clinic and every cycle is different, so always follow
          your own clinic's plan.
        </p>
      </div>
    </div>
  );
}
