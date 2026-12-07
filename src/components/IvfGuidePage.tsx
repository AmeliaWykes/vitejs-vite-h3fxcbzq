import { BackIcon } from "./PageBack";
import { Icon } from "./Icon";
import { useState, type CSSProperties } from "react";
import { FET_GUIDE_STEPS, FRESH_PROTOCOLS, FROZEN_PROTOCOLS, GLOSSARY, GUIDE_STEPS, type GuideStep, type Protocol } from "../data/ivfGuide";

type IvfGuidePageProps = {
  onBack: () => void;
  onOpenArticle?: (id: string) => void;
  /** Label for the supporter tip, e.g. "For Callum", or "For you" on a supporter's phone. */
  supporterLabel?: string;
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

/** Small pill buttons that show one part of a card at a time. */
function Pills<T extends string>({ options, value, onChange, label }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "2px 0 12px" }}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            style={{
              padding: "7px 12px",
              borderRadius: 999,
              border: on ? `1px solid ${C.sage}` : "1px solid rgba(125,129,93,0.22)",
              background: on ? C.sageSoft : "#fffdf9",
              color: on ? C.sageDark : C.muted,
              fontFamily: SANS,
              fontSize: "0.8rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

const chip: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 4,
  padding: "3px 10px",
  borderRadius: 999,
  background: C.sageSoft,
  color: C.sageDark,
  fontSize: "0.75rem",
  fontWeight: 700,
};

const chevron = (open: boolean): CSSProperties => ({
  flex: "0 0 auto",
  display: "inline-block",
  lineHeight: 1,
  marginTop: 2,
  color: C.sage,
  fontSize: "1.1rem",
  transform: open ? "rotate(180deg)" : "none",
  transition: "transform 0.2s ease",
});

const bodyText: CSSProperties = { margin: 0, fontSize: "0.94rem", lineHeight: 1.6, color: C.body };

function Bullets({ items, numbered = false }: { items: string[]; numbered?: boolean }) {
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {items.map((t, i) => (
        <li key={i} style={{ display: "flex", gap: 10, padding: "5px 0", fontSize: "0.94rem", lineHeight: 1.6, color: C.body }}>
          {numbered ? (
            <span aria-hidden="true" style={{ flex: "0 0 22px", height: 22, borderRadius: "50%", background: C.sageSoft, color: C.sageDark, fontSize: "0.75rem", fontWeight: 800, display: "grid", placeItems: "center", marginTop: 2 }}>
              {i + 1}
            </span>
          ) : (
            <span aria-hidden="true" style={{ flex: "0 0 6px", height: 6, borderRadius: "50%", background: C.sage, marginTop: 9 }} />
          )}
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

type StepTab = "what" | "feel" | "support";

function StepCard({ steps, index, open, onToggle, supporterLabel }: { steps: GuideStep[]; index: number; open: boolean; onToggle: () => void; supporterLabel: string }) {
  const step = steps[index];
  const isLast = index === steps.length - 1;
  const [tab, setTab] = useState<StepTab>("what");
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

      <div style={{ ...card, flex: 1, minWidth: 0, marginBottom: 10, overflow: "hidden" }}>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={`step-${step.id}`}
          style={{ display: "flex", alignItems: "flex-start", gap: 10, width: "100%", padding: "14px 16px", border: "none", background: "none", textAlign: "left", cursor: "pointer", fontFamily: SANS }}
        >
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontFamily: DISPLAY, fontSize: "1.05rem", fontWeight: 600, color: C.heading }}>{step.title}</span>
            <span style={{ display: "block", margin: "3px 0 8px", fontSize: "0.9rem", lineHeight: 1.5, color: C.muted }}>{step.summary}</span>
            <span style={chip}>
              <Icon name="timer" size={14} /> {step.duration}
            </span>
          </span>
          <span aria-hidden="true" style={chevron(open)}>⌄</span>
        </button>

        {open && (
          <div id={`step-${step.id}`} style={{ padding: "0 16px 16px" }}>
            <Pills
              label="Show"
              value={tab}
              onChange={setTab}
              options={[
                { id: "what", label: "What happens" },
                { id: "feel", label: "How it might feel" },
                { id: "support", label: supporterLabel },
              ]}
            />
            {tab === "what" && <Bullets items={step.whatHappens} />}
            {tab === "feel" && (
              <div style={{ padding: "12px 14px", borderRadius: 16, background: "#f8f4ec" }}>
                <p style={bodyText}>{step.howItFeels}</p>
              </div>
            )}
            {tab === "support" && (
              <div style={{ padding: "12px 14px", borderRadius: 16, background: C.blushSoft, display: "flex", gap: 10 }}>
                <span aria-hidden="true" style={{ color: C.blush, marginTop: 2 }}><Icon name="heart" size={16} /></span>
                <p style={bodyText}>{step.partnerTip}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

type ProtocolTab = "how" | "who" | "meds" | "know";

function ProtocolCard({ p, open, mine, onToggle }: { p: Protocol; open: boolean; mine: boolean; onToggle: () => void }) {
  const id = `protocol-${p.name.replace(/[^a-z]+/gi, "-").toLowerCase()}`;
  const [tab, setTab] = useState<ProtocolTab>("how");
  return (
    <div style={{ ...card, marginBottom: 10, overflow: "hidden" }}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={id}
        style={{ display: "flex", alignItems: "flex-start", gap: 10, width: "100%", padding: "14px 16px", border: "none", background: "none", textAlign: "left", cursor: "pointer", fontFamily: SANS }}
      >
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <span style={{ fontFamily: DISPLAY, fontSize: "1.05rem", fontWeight: 600, color: C.heading }}>{p.name.replace(" / ", " or ")}</span>
            {mine && <span style={{ padding: "2px 9px", borderRadius: 999, background: C.heading, color: "#fbf8f2", fontSize: "0.7rem", fontWeight: 800 }}>Yours</span>}
          </span>
          <span style={{ display: "block", margin: "3px 0 8px", fontSize: "0.9rem", lineHeight: 1.5, color: C.muted }}>{p.summary}</span>
          <span style={chip}>
            <Icon name="timer" size={14} /> {p.length}
          </span>
        </span>
        <span aria-hidden="true" style={chevron(open)}>⌄</span>
      </button>
      {open && (
        <div id={id} style={{ padding: "0 16px 16px" }}>
          {p.alsoCalled && <p style={{ margin: "0 0 10px", fontSize: "0.82rem", color: C.muted }}>Also called: {p.alsoCalled}</p>}
          <Pills
            label="Show"
            value={tab}
            onChange={setTab}
            options={[
              { id: "how", label: "How it works" },
              { id: "who", label: "Who it's for" },
              { id: "meds", label: "Medicines" },
              { id: "know", label: "Good to know" },
            ]}
          />
          {tab === "how" && <Bullets items={p.howItWorks} numbered />}
          {tab === "who" && <p style={bodyText}>{p.oftenUsedFor}</p>}
          {tab === "meds" && (
            <>
              <p style={bodyText}>{p.medicines}</p>
              <p style={{ margin: "8px 0 0", fontSize: "0.82rem", lineHeight: 1.5, color: C.muted }}>Brand names vary between clinics. Always follow your own medication plan.</p>
            </>
          )}
          {tab === "know" && (
            <div style={{ padding: "12px 14px", borderRadius: 16, background: "#f8f4ec" }}>
              <p style={bodyText}>{p.goodToKnow}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

type Section = "journey" | "protocols" | "words";

export default function IvfGuidePage({ onBack, onOpenArticle, supporterLabel = "For a supporter" }: IvfGuidePageProps) {
  const [section, setSection] = useState<Section>("journey");
  // Start on the frozen journey if that's the stage set in About me.
  const [frozen, setFrozen] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("ivf-profile") || "{}")?.cycleStage === "Frozen embryo transfer";
    } catch {
      return false;
    }
  });
  const steps = frozen ? FET_GUIDE_STEPS : GUIDE_STEPS;
  const protocols = frozen ? FROZEN_PROTOCOLS : FRESH_PROTOCOLS;
  const [openProtocol, setOpenProtocol] = useState<string | null>(null);
  const myProtocols = (() => {
    try {
      const p = JSON.parse(localStorage.getItem("ivf-profile") || "{}");
      return [p?.stimulationProtocol, p?.frozenTransferProtocol].filter((x): x is string => typeof x === "string" && x !== "");
    } catch {
      return [] as string[];
    }
  })();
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
  const [openWords, setOpenWords] = useState<string[]>([]);
  const q = query.trim().toLowerCase();
  const terms = q ? GLOSSARY.filter((g) => g.term.toLowerCase().includes(q) || g.meaning.toLowerCase().includes(q)) : GLOSSARY;
  const toggleWord = (t: string) => setOpenWords((w) => (w.includes(t) ? w.filter((x) => x !== t) : [...w, t]));

  const sections: { id: Section; label: string }[] = [
    { id: "journey", label: "The journey" },
    { id: "protocols", label: "Protocols" },
    { id: "words", label: "IVF words" },
  ];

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
          style={{ display: "inline-grid", placeItems: "center", position: "relative", width: 42, height: 42, padding: 0, marginBottom: 22, borderRadius: 999, border: `1px solid ${C.border}`, background: "rgba(255,255,255,0.75)", color: C.heading, fontFamily: SANS, fontSize: "0.82rem", fontWeight: 700, cursor: "pointer" }}
        >
          <BackIcon label="Community" />
        </button>

        <p style={eyebrow}>Start here</p>
        <h1 style={{ fontFamily: DISPLAY, fontSize: "2rem", lineHeight: 1.15, fontWeight: 600, margin: "0 0 8px", color: C.heading }}>IVF, explained simply</h1>
        <p style={{ fontSize: "1rem", lineHeight: 1.55, color: C.muted, margin: "0 0 18px" }}>A gentle, jargon-free guide for you and anyone supporting you.</p>

        {/* One section at a time */}
        <div role="tablist" aria-label="Sections" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 4, padding: 4, marginBottom: 16, borderRadius: 16, background: "rgba(255,253,249,0.85)", border: `1px solid ${C.border}` }}>
          {sections.map((o) => {
            const on = section === o.id;
            return (
              <button
                key={o.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setSection(o.id)}
                style={{ padding: "10px 4px", borderRadius: 12, border: "none", background: on ? C.heading : "transparent", color: on ? "#fbf8f2" : C.body, fontFamily: SANS, fontSize: "0.86rem", fontWeight: 700, cursor: "pointer" }}
              >
                {o.label}
              </button>
            );
          })}
        </div>

        {section !== "words" && (
          <div role="group" aria-label="Type of cycle" style={{ display: "inline-flex", gap: 4, padding: 4, margin: "0 0 10px", borderRadius: 999, background: "rgba(255,253,249,0.85)", border: `1px solid ${C.border}` }}>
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
                    setOpenProtocol(null);
                  }}
                  style={{ padding: "7px 14px", borderRadius: 999, border: "none", background: active ? C.sage : "transparent", color: active ? "#fffdf9" : C.body, fontFamily: SANS, fontSize: "0.85rem", fontWeight: 700, cursor: "pointer" }}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        )}

        {section === "journey" && (
          <>
            <p style={{ margin: "0 0 14px", fontSize: "0.9rem", lineHeight: 1.55, color: C.muted }}>
              {frozen
                ? "Using an embryo frozen earlier, so there's no stimulation or egg collection. Usually around 3 to 5 weeks."
                : "Usually around 4 to 6 weeks from starting injections to test day."}{" "}
              Tap a step to read more.
            </p>
            <ol style={{ listStyle: "none", margin: "0 0 18px", padding: 0 }}>
              {steps.map((s, i) => (
                <StepCard key={s.id} steps={steps} index={i} supporterLabel={supporterLabel} open={openId === s.id} onToggle={() => openStep(openId === s.id ? null : s.id)} />
              ))}
            </ol>
          </>
        )}

        {section === "protocols" && (
          <>
            <p style={{ margin: "0 0 14px", fontSize: "0.9rem", lineHeight: 1.55, color: C.muted }}>
              {frozen
                ? "The ways a frozen transfer can be prepared. Your clinic will pick the one that suits your cycle."
                : "A protocol is your medication plan: which medicines you take, and when. Your clinic picks one based on your tests, age and any earlier rounds."}
            </p>
            {protocols.map((p) => (
              <ProtocolCard key={p.name} p={p} mine={myProtocols.includes(p.name)} open={openProtocol === p.name} onToggle={() => setOpenProtocol(openProtocol === p.name ? null : p.name)} />
            ))}
            <p style={{ margin: "4px 4px 18px", fontSize: "0.85rem", lineHeight: 1.55, color: C.muted }}>
              Not sure which one you're on? Ask your clinic, then add it in About me so it's marked here.
            </p>
          </>
        )}

        {section === "words" && (
          <section style={{ ...card, padding: "16px 16px 6px", marginBottom: 18 }}>
            <label style={{ display: "block", margin: "0 0 6px" }}>
              <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>Search IVF words</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search, e.g. AMH or blastocyst"
                style={{ width: "100%", boxSizing: "border-box", padding: "12px 14px", borderRadius: 14, border: "1px solid rgba(125,129,93,0.3)", background: "#fffdf9", fontFamily: SANS, fontSize: "1rem", color: C.heading }}
              />
            </label>
            <p style={{ margin: "6px 2px 4px", fontSize: "0.82rem", color: C.muted }}>
              {q ? `${terms.length} ${terms.length === 1 ? "match" : "matches"}` : `${GLOSSARY.length} words. Tap one to see what it means.`}
            </p>
            {terms.length === 0 ? (
              <p style={{ margin: "8px 0 12px", fontSize: "0.92rem", color: C.muted }}>No matches. Try a different word, or ask your clinic. There are no silly questions.</p>
            ) : (
              <dl style={{ margin: 0 }}>
                {terms.map((g, i) => {
                  const open = Boolean(q) || openWords.includes(g.term);
                  return (
                    <div key={g.term} style={{ borderTop: i === 0 ? "none" : `1px solid ${C.border}` }}>
                      <dt>
                        <button
                          type="button"
                          aria-expanded={open}
                          onClick={() => toggleWord(g.term)}
                          disabled={Boolean(q)}
                          style={{ display: "flex", alignItems: "center", width: "100%", gap: 10, padding: "12px 2px", border: "none", background: "none", textAlign: "left", cursor: q ? "default" : "pointer", fontFamily: SANS, fontWeight: 800, color: C.heading, fontSize: "0.95rem" }}
                        >
                          <span style={{ flex: 1 }}>{g.term}</span>
                          {!q && <span aria-hidden="true" style={chevron(open)}>⌄</span>}
                        </button>
                      </dt>
                      {open && <dd style={{ margin: "-4px 2px 12px", fontSize: "0.92rem", lineHeight: 1.6, color: C.body }}>{g.meaning}</dd>}
                    </div>
                  );
                })}
              </dl>
            )}
          </section>
        )}

        {onOpenArticle && (
          <button
            type="button"
            onClick={() => onOpenArticle("clinic-questions")}
            className="community-card"
            style={{ ...card, display: "flex", alignItems: "center", gap: 14, width: "100%", padding: "16px 18px", marginBottom: 20, textAlign: "left", cursor: "pointer", fontFamily: SANS }}
          >
            <span style={{ flex: 1 }}>
              <span style={{ display: "block", fontFamily: DISPLAY, fontWeight: 600, fontSize: "1.02rem", color: C.heading }}>Questions to ask your clinic</span>
              <span style={{ display: "block", marginTop: 2, fontSize: "0.88rem", color: C.muted }}>A ready-made list to bring to your next appointment.</span>
            </span>
            <span aria-hidden="true" style={{ color: C.sage, fontSize: "1.1rem" }}>→</span>
          </button>
        )}

        <p style={{ margin: "0 6px", fontSize: "0.82rem", lineHeight: 1.6, color: "#776a5a", textAlign: "center" }}>
          General information based on NHS and HFEA guidance. Every clinic and every cycle is different, so always follow your own clinic's plan.
        </p>
      </div>
    </div>
  );
}
