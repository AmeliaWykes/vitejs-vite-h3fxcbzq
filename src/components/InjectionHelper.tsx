import { useEffect, useState } from "react";
import { describeDay, loadSiteLog, suggestedSite } from "../lib/injectionSites";
import { MUSCLE_SITES, QUICK_SITES, quickName } from "./InjectionMap";
import { Icon } from "./Icon";

/**
 * A calm, step-by-step screen for giving an injection, made with the person
 * who gives it in mind (often a partner). It never gives dose advice: it shows
 * what's saved, and points to the leaflet, the clinic's video and the clinic.
 */
export default function InjectionHelper({
  name,
  dose,
  time,
  intoMuscle,
  forName,
  onGiven,
  onClose,
  onOpenTips,
}: {
  name: string;
  dose: string;
  time: string;
  intoMuscle: boolean;
  /** Who it's for, when someone else is giving it. */
  forName?: string;
  onGiven: (siteId: string | null) => void;
  onClose: () => void;
  onOpenTips?: () => void;
}) {
  const sites = intoMuscle ? MUSCLE_SITES : QUICK_SITES;
  const ids: readonly string[] = sites.map((s) => s.id);
  const log = loadSiteLog();
  const last = [...log].reverse().find((e) => ids.includes(e.siteId));
  const suggestion = intoMuscle
    ? sites.find((s) => s.id !== last?.siteId)?.id
    : (() => {
        const s = suggestedSite(log);
        return s && ids.includes(s.id) ? s.id : sites.find((x) => x.id !== last?.siteId)?.id;
      })();

  const [step, setStep] = useState(0);
  const [ready, setReady] = useState<string[]>([]);
  const [site, setSite] = useState<string | null>(suggestion ?? null);
  const [holdFor, setHoldFor] = useState(10);
  const [left, setLeft] = useState<number | null>(null);
  const [givenAt, setGivenAt] = useState<string | null>(null);

  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
    };
  }, []);
  useEffect(() => {
    if (left === null || left <= 0) return;
    const t = window.setTimeout(() => setLeft(left - 1), 1000);
    return () => window.clearTimeout(t);
  }, [left]);
  useEffect(() => {
    if (left === 0) navigator.vibrate?.([60, 40, 60]);
  }, [left]);

  const READY = [
    "Wash your hands",
    `${name} and a new needle`,
    "An alcohol wipe, if your clinic uses them",
    "Your sharps bin, within reach",
    "A clean, flat surface",
  ];
  const STEPS = ["Get ready", "Check", "Choose a spot", "Inject", "Done"];
  const timeLabel = (() => {
    const [h, m] = time.split(":").map(Number);
    if (!Number.isFinite(h)) return time;
    return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
  })();

  const finish = () => {
    onGiven(site);
    const now = new Date();
    setGivenAt(`${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, "0")}${now.getHours() < 12 ? "am" : "pm"}`);
    setStep(4);
  };

  return (
    <div className="ih" role="dialog" aria-modal="true" aria-label={`Injection helper: ${name}`}>
      <div className="ih-top">
        <button type="button" className="ih-close" onClick={onClose}>{step === 4 ? "Close" : "Cancel"}</button>
        <ol className="ih-dots" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
          {STEPS.map((s, i) => (
            <li key={s} className={i <= step ? "is-on" : undefined} />
          ))}
        </ol>
      </div>

      <div className="ih-body">
        <p className="ih-eyebrow">Step {step + 1} of {STEPS.length}</p>

        {step === 0 && (
          <>
            <h2>Get ready</h2>
            <p className="ih-lead">
              {forName ? `You're doing this for ${forName}. ` : ""}Take a breath. There's no rush.
            </p>
            <ul className="ih-ticks">
              {READY.map((r) => {
                const on = ready.includes(r);
                return (
                  <li key={r}>
                    <button type="button" aria-pressed={on} onClick={() => setReady(on ? ready.filter((x) => x !== r) : [...ready, r])}>
                      <span className="ih-box" aria-hidden="true">{on ? "✓" : ""}</span>
                      {r}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {step === 1 && (
          <>
            <h2>Check it's the right one</h2>
            <div className="ih-check">
              <strong>{name}</strong>
              {dose && <span className="ih-dose">{dose}</span>}
              <span>Due at {timeLabel}{intoMuscle ? " · into the muscle" : " · under the skin"}</span>
            </div>
            <p className="ih-lead">
              Make sure this matches what your clinic told you. If anything looks different, ring your clinic before going ahead.
            </p>
          </>
        )}

        {step === 2 && (
          <>
            <h2>Choose a spot</h2>
            <p className="ih-lead">
              {last ? `Last time: ${quickName(last.siteId).toLowerCase()}, ${describeDay(last.dateKey)}. ` : ""}
              {intoMuscle ? "Use the upper outer part of the bottom, and swap sides each time." : "Using a different spot each time helps avoid sore patches."}
            </p>
            <div className="ih-sites" role="group" aria-label="Injection spot">
              {sites.map((s) => (
                <button key={s.id} type="button" aria-pressed={site === s.id} onClick={() => setSite(s.id)}>
                  {s.label}
                  {s.id === suggestion && <span>Suggested</span>}
                  {s.id === last?.siteId && <span>Used last time</span>}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2>Inject</h2>
            <p className="ih-lead">
              Follow the leaflet for this medicine or your clinic's video. Once it's in and you've pressed, many pens say to
              hold for a few seconds before taking the needle out. Your leaflet will say how long.
            </p>
            {onOpenTips && (
              <button type="button" className="ih-link" onClick={onOpenTips}>Watch UK clinic videos ›</button>
            )}
            <div className="ih-timer">
              <div className="ih-count" aria-live="polite">
                {left === null ? `${holdFor}s` : left > 0 ? left : "✓"}
              </div>
              <p>{left === null ? "Hold timer" : left > 0 ? "Keep holding…" : "Done. You can take the needle out."}</p>
              <div className="ih-timer-row">
                {[5, 10].map((n) => (
                  <button key={n} type="button" aria-pressed={holdFor === n} className="ih-chip" onClick={() => { setHoldFor(n); setLeft(null); }}>
                    {n} seconds
                  </button>
                ))}
                <button type="button" className="ih-chip ih-chip--go" onClick={() => setLeft(holdFor)}>
                  {left === null ? "Start" : "Again"}
                </button>
              </div>
            </div>
            <p className="ih-small">Put the needle straight into the sharps bin.</p>
          </>
        )}

        {step === 4 && (
          <div className="ih-done">
            <div className="ih-heart" aria-hidden="true"><Icon name="heart" size={30} /></div>
            <h2>All done</h2>
            <p className="ih-lead">
              {name} given at {givenAt}{site ? `, ${quickName(site).toLowerCase()}` : ""}. It's ticked off on the Medication page.
            </p>
            <p className="ih-lead">{forName ? `Thank you for doing this together.` : "Well done. That's another one done."}</p>
            <p className="ih-small">If you notice anything that worries you afterwards, ring your clinic.</p>
          </div>
        )}
      </div>

      <div className="ih-foot">
        {step > 0 && step < 4 && (
          <button type="button" className="ih-btn ih-btn--ghost" onClick={() => setStep(step - 1)}>Back</button>
        )}
        {step < 3 && (
          <button type="button" className="ih-btn" onClick={() => setStep(step + 1)}>
            {step === 1 ? "Yes, it matches" : "Next"}
          </button>
        )}
        {step === 3 && (
          <button type="button" className="ih-btn" onClick={finish}>It's done, tick it off</button>
        )}
        {step === 4 && (
          <button type="button" className="ih-btn" onClick={onClose}>Close</button>
        )}
      </div>

      <style>{`
        .ih { position: fixed; inset: 0; z-index: 10002; display: flex; flex-direction: column; background: #fbf8f2; color: #4a3f33; font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif; }
        .ih-top { display: flex; align-items: center; gap: 12px; padding: calc(12px + env(safe-area-inset-top)) 16px 8px; }
        .ih-close { min-height: 44px; padding: 0 6px; border: none; background: none; font: inherit; font-weight: 700; color: #776a5a; cursor: pointer; }
        .ih-dots { flex: 1; display: flex; gap: 6px; margin: 0; padding: 0; list-style: none; }
        .ih-dots li { flex: 1; height: 5px; border-radius: 999px; background: #e6dece; }
        .ih-dots li.is-on { background: #6c7150; }
        .ih-body { flex: 1; overflow-y: auto; width: 100%; max-width: 520px; margin: 0 auto; box-sizing: border-box; padding: 12px 20px 20px; }
        .ih-eyebrow { margin: 0 0 6px; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: #9f6d47; }
        .ih h2 { margin: 0 0 8px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.8rem; line-height: 1.15; color: #33291f; }
        .ih-lead { margin: 0 0 14px; font-size: 1rem; line-height: 1.55; color: #5c4f40; }
        .ih-small { margin: 14px 0 0; font-size: 0.86rem; line-height: 1.5; color: #776a5a; }
        .ih-ticks { display: grid; gap: 8px; margin: 6px 0 0; padding: 0; list-style: none; }
        .ih-ticks button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 54px; padding: 10px 14px; border-radius: 16px; border: 1px solid rgba(125,129,93,0.22); background: #fffdf9; font: inherit; font-size: 1rem; color: #33291f; text-align: left; cursor: pointer; }
        .ih-ticks button[aria-pressed="true"] { background: #f1f2e8; }
        .ih-box { flex: none; width: 26px; height: 26px; display: grid; place-items: center; border-radius: 8px; border: 2px solid #b9bd9c; color: #fbf8f2; font-weight: 900; }
        .ih-ticks button[aria-pressed="true"] .ih-box { background: #6c7150; border-color: #6c7150; }
        .ih-check { display: grid; gap: 4px; margin: 6px 0 16px; padding: 18px; border-radius: 20px; background: #fffdf9; border: 1px solid rgba(125,129,93,0.18); }
        .ih-check strong { font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.35rem; color: #33291f; }
        .ih-dose { font-size: 1.6rem; font-weight: 800; color: #33291f; }
        .ih-check span:last-child { font-size: 0.92rem; color: #776a5a; }
        .ih-sites { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .ih-sites button { display: grid; gap: 4px; min-height: 76px; padding: 12px; border-radius: 18px; border: 1px solid rgba(125,129,93,0.25); background: #fffdf9; font: inherit; font-size: 1rem; font-weight: 700; color: #33291f; text-align: left; cursor: pointer; }
        .ih-sites button span { font-size: 0.78rem; font-weight: 700; color: #7d815d; }
        .ih-sites button[aria-pressed="true"] { background: #6c7150; border-color: #6c7150; color: #fbf8f2; }
        .ih-sites button[aria-pressed="true"] span { color: #e7e9d6; }
        .ih-link { padding: 0; margin: 0 0 16px; border: none; background: none; font: inherit; font-weight: 700; color: #9a5560; cursor: pointer; }
        .ih-timer { padding: 18px; border-radius: 22px; background: #fffdf9; border: 1px solid rgba(125,129,93,0.18); text-align: center; }
        .ih-count { font-family: "DM Serif Text", Georgia, serif; font-size: 3.4rem; line-height: 1; color: #33291f; }
        .ih-timer p { margin: 6px 0 12px; font-size: 0.92rem; color: #776a5a; }
        .ih-timer-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
        .ih-chip { min-height: 42px; padding: 0 16px; border-radius: 999px; border: 1px solid rgba(125,129,93,0.3); background: #fffdf9; font: inherit; font-size: 0.9rem; font-weight: 700; color: #4a3f33; cursor: pointer; }
        .ih-chip[aria-pressed="true"] { background: #f1f2e8; border-color: #6c7150; }
        .ih-chip--go { background: #33291f; border-color: #33291f; color: #fbf8f2; }
        .ih-done { text-align: center; padding-top: 24px; }
        .ih-heart { width: 64px; height: 64px; margin: 0 auto 12px; display: grid; place-items: center; border-radius: 50%; background: #fbeff0; }
        .ih-foot { display: flex; gap: 10px; width: 100%; max-width: 520px; margin: 0 auto; box-sizing: border-box; padding: 12px 20px calc(16px + env(safe-area-inset-bottom)); }
        .ih-btn { flex: 1; min-height: 54px; border: none; border-radius: 999px; background: #6c7150; color: #fbf8f2; font: inherit; font-size: 1rem; font-weight: 800; cursor: pointer; }
        .ih-btn--ghost { flex: 0 0 auto; padding: 0 22px; background: #fffdf9; color: #33291f; border: 1px solid rgba(125,129,93,0.3); }
      `}</style>
    </div>
  );
}
