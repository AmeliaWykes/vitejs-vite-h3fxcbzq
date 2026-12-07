import { Icon } from "./Icon";
import { stageLabel, stagesFor } from "./JourneyMap";
import { useState, type ReactNode } from "react";
import { SURROGACY_ENABLED } from "../lib/journey";

/**
 * A short welcome for someone who has just created an account: who's using the
 * phone, what the app does, sharing, and where they are in treatment.
 */
interface WelcomeTourProps {
  name: string;
  stages?: string[];
  /** Finished as the person going through treatment. `family` is a "path to a family" reason, or "" for a woman and man together. */
  onFinish: (details: { cycleStage: string; clinic: string; treatmentType: "IVF" | "IUI" | "Surrogacy"; family?: string }) => void;
  /** They're here to support a partner: go and enter a code. */
  onSupporting: () => void;
  onSkip: () => void;
}

const STYLES = `
  .tour { position: fixed; inset: 0; z-index: 9000; overflow-y: auto;
    background: radial-gradient(120% 70% at 50% 0%, #f8efe6 0%, #f3efe5 55%, #eee9dc 100%);
    font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif; color: #4a3f33; }
  .tour-inner { min-height: 100%; box-sizing: border-box; max-width: 440px; margin: 0 auto; display: flex; flex-direction: column;
    padding: calc(20px + env(safe-area-inset-top)) 22px calc(24px + env(safe-area-inset-bottom)); }
  .tour-top { display: flex; align-items: center; justify-content: space-between; min-height: 40px; }
  .tour-dots { display: flex; gap: 6px; }
  .tour-dot { width: 7px; height: 7px; border-radius: 999px; background: #d8cfbf; transition: width 0.2s, background 0.2s; }
  .tour-dot--on { width: 22px; background: #6c7150; }
  .tour-skip { border: none; background: none; font: inherit; font-weight: 700; color: #776a5a; padding: 8px; cursor: pointer; }
  .tour-body { flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 18px 0; }
  .tour-art { width: 84px; height: 84px; border-radius: 50%; display: grid; place-items: center; margin-bottom: 22px; }
  .tour h1 { margin: 0 0 10px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 2rem; line-height: 1.15; color: #33291f; }
  .tour p { margin: 0 0 14px; font-size: 1rem; line-height: 1.6; color: #766858; }
  .tour-list { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 10px; }
  .tour-list li { display: flex; gap: 12px; align-items: center; padding: 12px 14px; border-radius: 18px; background: rgba(255, 253, 249, 0.9);
    border: 1px solid rgba(125, 129, 93, 0.14); font-size: 0.95rem; color: #33291f; }
  .tour-list-icon { flex: 0 0 auto; width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; font-size: 1.05rem; }
  .tour-choice { display: grid; gap: 12px; margin-top: 8px; }
  .tour-choice button { display: flex; gap: 14px; align-items: center; width: 100%; padding: 16px; border-radius: 22px; text-align: left; cursor: pointer;
    background: #fffdf9; border: 1px solid rgba(125, 129, 93, 0.2); box-shadow: 0 10px 24px -22px rgba(51, 41, 31, 0.5); font: inherit; }
  .tour-choice button.tour-choice--on { border: 2px solid #6c7150; background: #f2f3ea; padding: 15px; }
  .tour-choice strong { display: block; font-size: 1.02rem; color: #33291f; }
  .tour-choice span.sub { display: block; font-size: 0.86rem; color: #776a5a; margin-top: 2px; }
  .tour-chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 4px 0 18px; }
  .tour-chip { min-height: 40px; padding: 0 14px; border-radius: 999px; border: 1px solid rgba(125, 129, 93, 0.28); background: #fffdf9;
    font: inherit; font-size: 0.9rem; font-weight: 700; color: #5c4f40; cursor: pointer; }
  .tour-chip[aria-pressed="true"] { background: #6c7150; border-color: #6c7150; color: #fbf8f2; }
  .tour-field { display: grid; gap: 6px; }
  .tour-field span { font-size: 0.86rem; font-weight: 700; color: #33291f; }
  .tour-field input { min-height: 48px; padding: 0 16px; border-radius: 16px; border: 1px solid rgba(125, 129, 93, 0.28); background: #fffdf9;
    font: inherit; font-size: 1rem; color: #33291f; box-sizing: border-box; width: 100%; }
  .tour-next { min-height: 52px; width: 100%; border: none; border-radius: 999px; background: #33291f; color: #fbf8f2; font: inherit; font-size: 1rem; font-weight: 700; cursor: pointer; }
  .tour-back { margin-top: 6px; width: 100%; border: none; background: none; font: inherit; font-weight: 700; color: #6c7150; padding: 10px; cursor: pointer; }
`;

function Art({ bg, children }: { bg: string; children: ReactNode }) {
  return (
    <div className="tour-art" style={{ background: bg }} aria-hidden="true">
      {children}
    </div>
  );
}

const Heart = ({ size = 38 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size}>
    <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="#d77b8f" />
  </svg>
);

/** Who's on this journey. `reason` matches the "Your path to a family" choices in About me. */
const ALL_FAMILIES: { id: string; label: string; sub: string; reason: string }[] = [
  { id: "mf", label: "Me and my partner", sub: "A woman and a man", reason: "" },
  { id: "ff", label: "Two women", sub: "Same-sex couple", reason: "Same-sex couple (two women)" },
  { id: "mm", label: "Two men", sub: "Same-sex couple", reason: "Same-sex couple (two men)" },
  { id: "solo", label: "Just me", sub: "Solo parent by choice", reason: "Solo parent by choice" },
  { id: "other", label: "Something else", sub: "Or you'd rather not say", reason: "" },
];
const FAMILIES = ALL_FAMILIES.filter((f) => SURROGACY_ENABLED || f.id !== "mm");
const TREATMENT_TYPES = (["IVF", "IUI", "Surrogacy"] as const).filter((t) => SURROGACY_ENABLED || t !== "Surrogacy");

export default function WelcomeTour({ name, stages, onFinish, onSupporting, onSkip }: WelcomeTourProps) {
  const [step, setStep] = useState(0);
  const [stage, setStage] = useState("");
  const [treatmentType, setTreatmentType] = useState<"IVF" | "IUI" | "Surrogacy">("IVF");
  const shownStages = stages && treatmentType === "IVF" ? stages : stagesFor(treatmentType);
  const [clinic, setClinic] = useState("");
  const [family, setFamily] = useState("");
  const total = 5;

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label="Welcome to Hatch & Bloom">
      <style>{STYLES}</style>
      <div className="tour-inner">
        <div className="tour-top">
          <div className="tour-dots" aria-label={`Step ${step + 1} of ${total}`}>
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={`tour-dot${i === step ? " tour-dot--on" : ""}`} />
            ))}
          </div>
          <button type="button" className="tour-skip" onClick={onSkip}>
            Skip
          </button>
        </div>

        {step === 0 && (
          <div className="tour-body">
            <Art bg="#f6e6e2">
              <Heart />
            </Art>
            <h1>Welcome{name ? `, ${name}` : ""}</h1>
            <p>We're so glad you're here. Who's using this phone?</p>
            <div className="tour-choice">
              <button type="button" onClick={() => setStep(1)}>
                <span className="tour-list-icon" style={{ background: "#eef0e3" }} aria-hidden="true"><span style={{ color: "#5f6544", display: "inline-flex" }}><Icon name="sprout" size={19} /></span></span>
                <span>
                  <strong>I'm going through treatment</strong>
                  <span className="sub">Keep track of medication, appointments and more</span>
                </span>
              </button>
              <button type="button" onClick={onSupporting}>
                <span className="tour-list-icon" style={{ background: "#f6e6e2" }} aria-hidden="true"><span style={{ color: "#a65d68", display: "inline-flex" }}><Icon name="heart" size={19} /></span></span>
                <span>
                  <strong>I'm supporting someone</strong>
                  <span className="sub">Join them with the code they send you</span>
                </span>
              </button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="tour-body">
            <h1>Who's on this journey?</h1>
            <p>So the app talks to you in the right way. You can change it later in About me.</p>
            <div className="tour-choice" role="radiogroup" aria-label="Who's on this journey">
              {FAMILIES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="radio"
                  aria-checked={family === f.id}
                  className={family === f.id ? "tour-choice--on" : undefined}
                  onClick={() => {
                    setFamily(f.id);
                    // Two men usually work with a surrogate: start them there (they can change it).
                    if (f.id === "mm") { setTreatmentType("Surrogacy"); setStage(""); }
                    else if (treatmentType === "Surrogacy") { setTreatmentType("IVF"); setStage(""); }
                  }}
                >
                  <span>
                    <strong>{f.label}</strong>
                    <span className="sub">{f.sub}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="tour-body">
            <Art bg="#eef0e3">
              <span style={{ color: "#5f6544", display: "inline-flex" }}><Icon name="calendar" size={40} stroke={1.5} /></span>
            </Art>
            <h1>Everything in one calm place</h1>
            <p>Add things as you go. There's no rush to fill it all in.</p>
            <ul className="tour-list">
              <li>
                <span className="tour-list-icon" style={{ background: "#eef0e3" }} aria-hidden="true"><span style={{ color: "#5f6544", display: "inline-flex" }}><Icon name="pill" size={19} /></span></span>
                Medication, with reminders on your phone
              </li>
              <li>
                <span className="tour-list-icon" style={{ background: "#fbeff0" }} aria-hidden="true"><span style={{ color: "#a65d68", display: "inline-flex" }}><Icon name="calendar" size={19} /></span></span>
                Appointments, scans and a calendar of your cycle
              </li>
              <li>
                <span className="tour-list-icon" style={{ background: "#f3efe5" }} aria-hidden="true"><span style={{ color: "#8a6a3f", display: "inline-flex" }}><Icon name="tube" size={19} /></span></span>
                Results, embryos and treatment costs
              </li>
            </ul>
          </div>
        )}

        {step === 3 && (
          <div className="tour-body">
            <Art bg="#f6e6e2">
              <Heart />
            </Art>
            <h1>{family === "solo" ? "Bring someone in, if you like" : "Bring someone along"}</h1>
            <p>
              {family === "solo" ? "A friend or family member can follow along and help. " : ""}Invite them with a code from <strong style={{ color: "#33291f" }}>About me → Sharing</strong>. You choose exactly
              what they can see, and can change it at any time.
            </p>
            <p>They can leave you little notes of support on your home page too.</p>
          </div>
        )}

        {step === 4 && (
          <div className="tour-body">
            <h1>Where are you in treatment?</h1>
            <p>This helps the app show the right things. You can change it later.</p>
            <div className="tour-chips" role="group" aria-label="Type of treatment" style={{ marginBottom: 14 }}>
              {TREATMENT_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  className="tour-chip"
                  aria-pressed={treatmentType === t}
                  onClick={() => {
                    setTreatmentType(t);
                    if (!stagesFor(t).includes(stage)) setStage("");
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="tour-chips" role="group" aria-label="Treatment stage">
              {shownStages.map((s) => (
                <button key={s} type="button" className="tour-chip" aria-pressed={stage === s} onClick={() => setStage(stage === s ? "" : s)}>
                  {stageLabel(s)}
                </button>
              ))}
            </div>
            <label className="tour-field">
              <span>Your clinic (optional)</span>
              <input value={clinic} onChange={(e) => setClinic(e.target.value)} placeholder="e.g. City Fertility" autoComplete="organization" />
            </label>
          </div>
        )}

        {step > 0 && (
          <div>
            <button
              type="button"
              className="tour-next"
              onClick={() => (step < total - 1 ? setStep(step + 1) : onFinish({ cycleStage: stage, clinic: clinic.trim(), treatmentType, family: FAMILIES.find((f) => f.id === family)?.reason ?? undefined }))}
            >
              {step === 1 && !family ? "Skip this" : step < total - 1 ? "Next" : "Get started"}
            </button>
            <button type="button" className="tour-back" onClick={() => setStep(step - 1)}>
              Back
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
