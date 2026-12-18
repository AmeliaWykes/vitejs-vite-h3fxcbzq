import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";
import { stagesFor } from "./JourneyMap";
import { getJourney } from "../lib/journey";
import { fillName, guideFor, guideStagesFor, type GuideStage } from "../data/partnerGuide";

/**
 * The supporter's stage-by-stage guide: what's happening now, how the person
 * having treatment might feel, and practical ways to help. Shown on the
 * supporter's phone only.
 */
export default function PartnerGuide({ stage, treatmentType, name }: { stage?: string; treatmentType?: string; name: string }) {
  const n = name.trim() || "your partner";
  const guide = guideFor(stage);
  const [more, setMore] = useState(false);
  const [allOpen, setAllOpen] = useState(false);
  const withSample = !getJourney().donorSperm;
  const known = guide.title !== guideFor("").title;

  return (
    <section className="pguide" aria-labelledby="pguide-title">
      <p className="pguide-label">{known ? `Supporting ${n} right now` : "Your guide"}</p>
      <h3 id="pguide-title" className="pguide-title">{fillName(guide.title, n)}</h3>
      <p className="pguide-text">{fillName(guide.happening, n)}</p>

      <p className="pguide-sub">How you can help</p>
      <Tips guide={guide} n={n} withSample={withSample} />

      {more && <More guide={guide} n={n} />}

      <div className="pguide-links">
        <button type="button" className="pguide-link" onClick={() => setMore(!more)} aria-expanded={more}>
          {more ? "Show less" : `How ${n} might feel`}
        </button>
        <button type="button" className="pguide-link" onClick={() => setAllOpen(true)}>Every stage ›</button>
      </div>

      {allOpen && createPortal(<AllStages current={stage} treatmentType={treatmentType} n={n} withSample={withSample} onClose={() => setAllOpen(false)} />, document.body)}

      <style>{STYLES}</style>
    </section>
  );
}

function Tips({ guide, n, withSample }: { guide: GuideStage; n: string; withSample: boolean }) {
  const tips = [...guide.help, ...(withSample && guide.sampleTip ? [guide.sampleTip] : [])];
  return (
    <ul className="pguide-tips">
      {tips.map((t) => (
        <li key={t}>
          <span aria-hidden="true" className="pguide-dot" />
          <span>{fillName(t, n)}</span>
        </li>
      ))}
    </ul>
  );
}

function More({ guide, n }: { guide: GuideStage; n: string }) {
  return (
    <>
      <p className="pguide-sub">How {n} might feel</p>
      <p className="pguide-text">{fillName(guide.feel, n)}</p>
      <div className="pguide-say">
        <p><strong><Icon name="chat" size={14} color="inherit" /> Try saying</strong>“{fillName(guide.trySaying, n)}”</p>
        <p><strong>Maybe avoid</strong>“{fillName(guide.maybeAvoid, n)}”</p>
      </div>
    </>
  );
}

function AllStages({ current, treatmentType, n, withSample, onClose }: { current?: string; treatmentType?: string; n: string; withSample: boolean; onClose: () => void }) {
  const stages = guideStagesFor(stagesFor(treatmentType));
  const [open, setOpen] = useState<string | null>(current && stages.some((s) => s.stage === current) ? current : null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="pguide-sheet" role="dialog" aria-modal="true" aria-labelledby="pguide-all-title">
      <div className="pguide-sheet__top">
        <h2 id="pguide-all-title">Supporting {n}, stage by stage</h2>
        <button type="button" className="pguide-close" onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      <p className="pguide-sheet__intro">Practical ways to help at each step. For anything medical, your clinic is the place to ask.</p>
      <div className="pguide-list">
        {stages.map(({ stage, guide }) => {
          const isOpen = open === stage;
          return (
            <div key={stage} className={`pguide-item${isOpen ? " pguide-item--open" : ""}`}>
              <button type="button" className="pguide-item__head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : stage)}>
                <span>{fillName(guide.title, n)}</span>
                {stage === current && <span className="pguide-now">Now</span>}
                <span className="pguide-chev" aria-hidden="true">{isOpen ? "–" : "+"}</span>
              </button>
              {isOpen && (
                <div className="pguide-item__body">
                  <p className="pguide-text" style={{ marginTop: 0 }}>{fillName(guide.happening, n)}</p>
                  <p className="pguide-sub">How you can help</p>
                  <Tips guide={guide} n={n} withSample={withSample} />
                  <More guide={guide} n={n} />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <style>{STYLES}</style>
    </div>
  );
}

const STYLES = `
  .pguide { padding: 16px; border-radius: 22px; background: #fffdf9; border: 1px solid rgba(154, 85, 96, 0.16); box-shadow: 0 10px 24px -22px rgba(120, 60, 60, 0.45); }
  .pguide-label { margin: 0; font-size: 11.5px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #9a5560; }
  .pguide-title { margin: 6px 0 0; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.25rem; color: #33291f; }
  .pguide-text { margin: 6px 0 0; font-size: 14.5px; line-height: 1.5; color: #4a3f33; }
  .pguide-sub { margin: 14px 0 0; font-size: 0.8rem; font-weight: 800; color: #766858; }
  .pguide-tips { margin: 6px 0 0; padding: 0; list-style: none; }
  .pguide-tips li { display: flex; gap: 10px; padding: 4px 0; font-size: 14.5px; line-height: 1.5; color: #4a3f33; }
  .pguide-dot { flex: 0 0 6px; height: 6px; margin-top: 8px; border-radius: 50%; background: #c98fa0; }
  .pguide-say { display: grid; gap: 8px; margin-top: 12px; }
  .pguide-say p { margin: 0; padding: 10px 12px; border-radius: 14px; background: #faf6ee; font-family: "DM Serif Text", Georgia, serif; font-style: italic; font-size: 0.95rem; line-height: 1.4; color: #4a3f33; }
  .pguide-say p + p { background: #f7f1f1; }
  .pguide-say strong { display: flex; align-items: center; gap: 5px; margin-bottom: 3px; font-style: normal; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #8a7a68; font-family: system-ui, sans-serif; }
  .pguide-links { display: flex; justify-content: space-between; gap: 12px; margin-top: 10px; }
  .pguide-link { min-height: 40px; padding: 0; border: none; background: transparent; color: #9a5560; font: inherit; font-size: 0.88rem; font-weight: 700; cursor: pointer; }
  .pguide-sheet { position: fixed; inset: 0; z-index: 1000; overflow-y: auto; padding: calc(16px + env(safe-area-inset-top)) 16px calc(40px + env(safe-area-inset-bottom)); background: #fbf8f2; }
  .pguide-sheet__top { display: flex; align-items: center; justify-content: space-between; gap: 12px; max-width: 640px; margin: 0 auto; }
  .pguide-sheet__top h2 { margin: 0; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.45rem; color: #33291f; }
  .pguide-close { flex: none; width: 44px; height: 44px; display: grid; place-items: center; border: none; border-radius: 50%; background: #f1ebe0; color: #4a3f33; cursor: pointer; }
  .pguide-sheet__intro { max-width: 640px; margin: 8px auto 14px; font-size: 0.9rem; line-height: 1.45; color: #7a6c5c; }
  .pguide-list { display: grid; gap: 10px; max-width: 640px; margin: 0 auto; }
  .pguide-item { border-radius: 18px; background: #fffdf9; border: 1px solid rgba(160, 138, 110, 0.2); }
  .pguide-item--open { border-color: rgba(154, 85, 96, 0.3); }
  .pguide-item__head { width: 100%; display: flex; align-items: center; gap: 10px; min-height: 54px; padding: 0 16px; border: none; background: none; font: inherit; font-size: 1rem; font-weight: 700; color: #33291f; text-align: left; cursor: pointer; }
  .pguide-item__head > span:first-child { flex: 1; }
  .pguide-now { padding: 3px 9px; border-radius: 999px; background: #fbe6e9; color: #9a5560; font-size: 0.72rem; font-weight: 800; }
  .pguide-chev { color: #9a5560; font-size: 1.2rem; width: 16px; text-align: center; }
  .pguide-item__body { padding: 0 16px 16px; }
`;
