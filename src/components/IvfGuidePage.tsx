import { BackIcon } from "./PageBack";
import { Icon } from "./Icon";
import { useState, type CSSProperties } from "react";
import { FET_GUIDE_STEPS, FRESH_PROTOCOLS, FROZEN_PROTOCOLS, GLOSSARY, GUIDE_STEPS, type GuideStep, type Protocol } from "../data/ivfGuide";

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

function StepCard({ steps, index, open, onToggle }: { steps: GuideStep[]; index: number; open: boolean; onToggle: () => void }) {
  const step = steps[index];
  const isLast = index === steps.length - 1;
  return (
    <li id={`stepcard-${step.id}`} style={{ display: "flex", gap: 12, scrollMarginTop: 12 }}>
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

const detailLabel: CSSProperties = { margin: "12px 0 4px", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: C.sage };

function ProtocolCard({ p, open, mine, onToggle }: { p: Protocol; open: boolean; mine: boolean; onToggle: () => void }) {
  const id = `protocol-${p.name.replace(/[^a-z]+/gi, "-").toLowerCase()}`;
  return (
    <div style={{ borderTop: `1px solid ${C.border}` }}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={id}
        style={{ display: "flex", alignItems: "flex-start", gap: 10, width: "100%", padding: "13px 0", border: "none", background: "none", textAlign: "left", cursor: "pointer", fontFamily: SANS }}
      >
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <span style={{ fontFamily: DISPLAY, fontSize: "1.02rem", fontWeight: 600, color: C.heading }}>{p.name.replace(" / ", " or ")}</span>
            {mine && <span style={{ padding: "2px 9px", borderRadius: 999, background: C.heading, color: "#fbf8f2", fontSize: "0.7rem", fontWeight: 800 }}>Yours</span>}
          </span>
          {p.alsoCalled && <span style={{ display: "block", marginTop: 1, fontSize: "0.8rem", color: C.muted }}>Also called: {p.alsoCalled}</span>}
          <span style={{ display: "block", marginTop: 4, fontSize: "0.9rem", lineHeight: 1.5, color: C.body }}>{p.summary}</span>
        </span>
        <span aria-hidden="true" style={{ flex: "0 0 auto", marginTop: 2, color: C.sage, fontSize: "1.1rem", transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s ease" }}>⌄</span>
      </button>
      {open && (
        <div id={id} style={{ padding: "0 0 16px" }}>
          <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 999, background: C.sageSoft, color: C.sageDark, fontSize: "0.75rem", fontWeight: 700 }}>
            <Icon name="timer" size={14} /> {p.length}
          </span>
          <p style={detailLabel}>How it works</p>
          <ol style={{ margin: 0, paddingLeft: 20 }}>
            {p.howItWorks.map((t, i) => (
              <li key={i} style={{ padding: "3px 0", fontSize: "0.93rem", lineHeight: 1.6, color: C.body }}>{t}</li>
            ))}
          </ol>
          <p style={detailLabel}>Often used for</p>
          <p style={{ margin: 0, fontSize: "0.93rem", lineHeight: 1.6, color: C.body }}>{p.oftenUsedFor}</p>
          <p style={detailLabel}>Medicines you might hear about</p>
          <p style={{ margin: 0, fontSize: "0.93rem", lineHeight: 1.6, color: C.body }}>{p.medicines}</p>
          <div style={{ marginTop: 12, padding: "12px 14px", borderRadius: 16, background: "#f8f4ec" }}>
            <p style={{ margin: "0 0 4px", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "#9f6d47" }}>Good to know</p>
            <p style={{ margin: 0, fontSize: "0.92rem", lineHeight: 1.6, color: C.body }}>{p.goodToKnow}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function IvfGuidePage({ onBack, onOpenArticle }: IvfGuidePageProps) {
  // Start on the frozen journey if that's the stage set in About me.
  const [frozen, setFrozen] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ivf-profile") || "{}")?.cycleStage === "Frozen embryo transfer";
    } catch {
      return false;
    }
  });
  const steps = frozen ? FET_GUIDE_STEPS : GUIDE_STEPS;
  const [openProtocol, setOpenProtocol] = useState<string | null>(null);
  const myProtocols = (() => {
    try {
      const p = JSON.parse(localStorage.getItem("ivf-profile") || "{}");
      return [p?.stimulationProtocol, p?.frozenTransferProtocol].filter((x): x is string => typeof x === "string" && x !== "");
    } catch {
      return [] as string[];
    }
  })();
  const protocols = frozen ? FROZEN_PROTOCOLS : FRESH_PROTOCOLS;
  const [openId, setOpenId] = useState<string | null>(steps[0].id);
  // Open a step and bring its top into view, so it doesn't land halfway down
  // when the step above closes.
  const openStep = (id: string | null) => {
    setOpenId(id);
    if (!id) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = document.getElementById(`stepcard-${id}`);
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }));
  };
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const terms = q
    ? GLOSSARY.filter((g) => g.term.toLowerCase().includes(q) || g.meaning.toLowerCase().includes(q))
    : GLOSSARY;

  return (
    <div
      style={{
        background:
          "radial-gradient(120% 50% at 100% 0%, #eef0e3 0%, rgba(238,240,227,0) 60%), linear-gradient(180deg, #fbf8f2 0%, #f1f1e7 100%)",
        padding: "24px 20px 0",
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
        <div role="group" aria-label="Type of cycle" style={{ display: "inline-flex", gap: 4, padding: 4, margin: "6px 0 10px", borderRadius: 999, background: "rgba(255,253,249,0.85)", border: `1px solid ${C.border}` }}>
          {[
            { on: false, label: "Fresh cycle" },
            { on: true, label: "Frozen transfer" },
          ].map((o) => {
            const active = frozen === o.on;
            return (
              <button
                key={o.label}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setFrozen(o.on);
                  setOpenId((o.on ? FET_GUIDE_STEPS : GUIDE_STEPS)[0].id);
                }}
                style={{
                  padding: "8px 16px",
                  borderRadius: 999,
                  border: "none",
                  background: active ? C.heading : "transparent",
                  color: active ? "#fbf8f2" : C.body,
                  fontFamily: SANS,
                  fontSize: "0.88rem",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {o.label}
              </button>
            );
          })}
        </div>
        <p style={{ margin: "0 0 14px", fontSize: "0.9rem", lineHeight: 1.55, color: C.muted }}>
          {frozen
            ? "Using an embryo frozen earlier, so there's no stimulation or egg collection. A frozen cycle usually takes around 3 to 5 weeks."
            : "A whole cycle usually takes around 4 to 6 weeks from starting injections to test day."}
        </p>
        <ol style={{ listStyle: "none", margin: "0 0 26px", padding: 0 }}>
          {steps.map((s, i) => (
            <StepCard key={s.id} steps={steps} index={i} open={openId === s.id} onToggle={() => openStep(openId === s.id ? null : s.id)} />
          ))}
        </ol>

        {/* Protocols */}
        <section style={{ ...card, padding: "20px 18px 6px", marginBottom: 26 }}>
          <p style={{ ...eyebrow, color: C.sage }}>Your treatment plan</p>
          <h2 style={{ ...sectionTitle, fontSize: "1.2rem" }}>{frozen ? "Ways to prepare for a frozen transfer" : "Types of protocol"}</h2>
          <p style={{ margin: "0 0 10px", fontSize: "0.9rem", lineHeight: 1.55, color: C.muted }}>
            {frozen
              ? "A frozen transfer can be prepared in a few different ways. Your clinic will pick the one that suits your cycle."
              : "A protocol is your medication plan: which medicines you take, and when. Your clinic picks one based on your tests, age and any earlier rounds."}
          </p>
          {protocols.map((p) => (
            <ProtocolCard
              key={p.name}
              p={p}
              mine={myProtocols.includes(p.name)}
              open={openProtocol === p.name}
              onToggle={() => setOpenProtocol(openProtocol === p.name ? null : p.name)}
            />
          ))}
          <p style={{ margin: 0, padding: "12px 0 14px", borderTop: `1px solid ${C.border}`, fontSize: "0.85rem", lineHeight: 1.55, color: C.muted }}>
            Not sure which one you're on? Ask your clinic, then add it in About me so it's marked here.
          </p>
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
