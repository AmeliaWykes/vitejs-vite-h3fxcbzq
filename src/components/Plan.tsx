import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { DEMO } from "../lib/demo";
import { useOtherName } from "../lib/sync";
import {
  DEMO_PLAN_LABELS,
  OPEN_PLAN_EVENT,
  PRICE_LINE,
  TRIAL_DAYS,
  openPlanSheet,
  readDemoPlan,
  setDemoPlan,
  subscribe,
  trialLine,
  usePlan,
  type DemoPlan,
} from "../lib/plan";
import { Icon, IconTile } from "./Icon";
import { InfoSheet, type InfoKind } from "./InfoSheet";
import { SHEET_STYLES, showMessage, tell } from "./ConfirmSheet";

const STYLES = SHEET_STYLES + `
  .plan-sheet { max-height: calc(100dvh - 24px); overflow-y: auto; }
  .plan-eyebrow { margin: 0 0 6px; font-size: 0.72rem; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #a65d68; }
  .plan-title { margin: 0; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.55rem; line-height: 1.2; color: #33291f; }
  .plan-price { margin: 16px 0 0; padding: 16px 18px; border-radius: 20px; background: #f3f0e4; display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
  .plan-price strong { font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.6rem; color: #33291f; }
  .plan-price span { font-size: 0.92rem; color: #5c4f40; }
  .plan-list { list-style: none; margin: 18px 0 0; padding: 0; display: grid; gap: 12px; }
  .plan-list li { display: flex; align-items: center; gap: 12px; font-size: 0.95rem; color: #4a3f33; line-height: 1.4; }
  .plan-reassure { margin: 18px 0 0; padding: 12px 14px; border-radius: 16px; border: 1px solid rgba(125, 129, 93, 0.25); font-size: 0.88rem; line-height: 1.5; color: #5c4f40; display: flex; gap: 10px; align-items: flex-start; }
  .plan-small { margin: 12px 0 0; font-size: 0.8rem; line-height: 1.5; color: #8a7c6b; text-align: center; }
  .plan-links { display: flex; justify-content: center; gap: 16px; margin-top: 8px; }
  .plan-link { background: none; border: none; padding: 4px; font: inherit; font-size: 0.85rem; font-weight: 600; color: #6c7150; text-decoration: underline; cursor: pointer; }
  .plan-chip-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 14px; }
  .plan-chip { border: 1px solid rgba(125, 129, 93, 0.3); background: #fffdf9; color: #4a3f33; border-radius: 999px; padding: 6px 12px; font: inherit; font-size: 0.8rem; font-weight: 600; cursor: pointer; }
  .plan-chip[aria-pressed="true"] { background: #6c7150; border-color: #6c7150; color: #fbf8f2; }
  .plan-status { display: inline-flex; align-items: center; gap: 6px; margin: 10px 0 0; padding: 5px 12px; border-radius: 999px; background: #eef0e6; color: #4f5338; font-size: 0.82rem; font-weight: 700; }
  .plan-status--warn { background: #fbeff0; color: #8f4c57; }
  .trial-nudge { display: flex; align-items: center; gap: 12px; width: 100%; box-sizing: border-box; padding: 14px 16px; border-radius: 20px; border: 1px solid rgba(166, 93, 104, 0.22); background: #fdf6f4; text-align: left; font: inherit; color: #4a3f33; cursor: pointer; }
  .trial-nudge strong { display: block; font-size: 0.95rem; color: #33291f; }
  .trial-nudge span { font-size: 0.85rem; color: #766858; }
  .trial-ended-bar { display: flex; align-items: center; gap: 12px; margin: 0 0 16px; padding: 14px 16px; border-radius: 20px; background: #fdf6f4; border: 1px solid rgba(166, 93, 104, 0.22); }
  .trial-ended-bar p { margin: 0; flex: 1; font-size: 0.88rem; line-height: 1.5; color: #5c4f40; }
  .trial-ended-bar strong { color: #33291f; }
  .trial-ended-bar__btn { flex: none; min-height: 40px; padding: 0 16px; border: none; border-radius: 999px; background: #6c7150; color: #fbf8f2; font: inherit; font-size: 0.88rem; font-weight: 700; cursor: pointer; }
  .plan-locked { max-width: 560px; margin: 0 auto; padding: 28px 4px 40px; text-align: center; }
  .plan-locked h1 { margin: 16px 0 8px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.8rem; line-height: 1.2; color: #33291f; }
  .plan-locked p { margin: 0 auto; max-width: 420px; color: #766858; font-size: 0.97rem; line-height: 1.6; }
  .plan-locked .app-sheet__buttons { max-width: 380px; margin: 24px auto 0; }
`;

const INCLUDED: { icon: string; text: string }[] = [
  { icon: "calendar", text: "Appointments, your calendar and daily log" },
  { icon: "people", text: "Sharing with the person beside you" },
  { icon: "chart", text: "Trends, temperature chart and cycle comparison" },
  { icon: "hourglass", text: "Two-week wait, test day plan and hCG tracker" },
  { icon: "note", text: "Embryo diary and your one-page medical summary" },
  { icon: "chat", text: "The community, guides, recipes and meal planner" },
];

/** "One subscription covers you and Matthew" (or "…and the person you link with"). */
function CoversLine() {
  const other = useOtherName("");
  return <span>One subscription covers you and {other || "the person you link with"}</span>;
}

/** The subscribe panel. Mount once; open it with openPlanSheet(). */
export function PlanHost() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<InfoKind | null>(null);
  const plan = usePlan();

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_PLAN_EVENT, show);
    return () => window.removeEventListener(OPEN_PLAN_EVENT, show);
  }, []);

  if (!open) return null;
  const close = () => setOpen(false);
  const heading =
    plan.kind === "ended" ? "Carry on with everything" : plan.kind === "trial" ? "Keep everything after your trial" : "Hatch & Bloom";

  return createPortal(
    <>
      <style>{STYLES}</style>
      <div className="app-sheet-bg" role="presentation" onClick={close}>
        <div className="app-sheet plan-sheet" role="dialog" aria-modal="true" aria-labelledby="plan-title" onClick={(e) => e.stopPropagation()}>
          <div className="app-sheet__grab" />
          <p className="plan-eyebrow">Hatch &amp; Bloom</p>
          <h2 id="plan-title" className="plan-title">{heading}</h2>

          <div className="plan-price">
            <strong>{PRICE_LINE}</strong>
            <CoversLine />
          </div>

          <ul className="plan-list">
            {INCLUDED.map((item) => (
              <li key={item.text}>
                <IconTile name={item.icon} size={34} ink="#6c7150" />
                {item.text}
              </li>
            ))}
          </ul>

          <p className="plan-reassure">
            <Icon name="pill" size={18} color="#6c7150" style={{ flex: "none", marginTop: 2 }} />
            <span>Your medication reminders always keep working and you can still tick doses. You can always see your medication and appointments, and download your information.</span>
          </p>

          <div className="app-sheet__buttons">
            <button
              type="button"
              className="app-sheet__btn"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const err = await subscribe();
                setBusy(false);
                if (err) {
                  void tell("Not just yet", err);
                  return;
                }
                close();
                showMessage("You're subscribed. Thank you for supporting Hatch & Bloom.");
              }}
            >
              {busy ? "One moment…" : `Subscribe for ${PRICE_LINE}`}
            </button>
            <button type="button" className="app-sheet__btn app-sheet__btn--ghost" onClick={close}>
              {plan.kind === "trial" ? "Not now" : "Close"}
            </button>
          </div>

          <p className="plan-small">
            Paid monthly through Google Play. Cancel any time in Google Play, and you keep everything until the end of the month you've paid for.
          </p>
          <div className="plan-links">
            <button type="button" className="plan-link" onClick={() => setInfo("terms")}>Terms</button>
            <button type="button" className="plan-link" onClick={() => setInfo("privacy")}>Privacy</button>
          </div>
        </div>
      </div>
      {info && <InfoSheet kind={info} onClose={() => setInfo(null)} />}
    </>,
    document.body,
  );
}

/** Home: a small reminder in the last two days of the trial. */
export function TrialNudge() {
  const plan = usePlan();
  if (plan.kind !== "trial" || plan.daysLeft > 2) return null;
  return (
    <button type="button" className="trial-nudge" onClick={openPlanSheet}>
      <style>{STYLES}</style>
      <IconTile name="sprout" size={38} bg="#fbeff0" ink="#a65d68" />
      <span style={{ flex: 1, minWidth: 0 }}>
        <strong>{trialLine(plan.daysLeft)}</strong>
        <span>Keep everything for {PRICE_LINE}</span>
      </span>
      <span aria-hidden="true" style={{ fontSize: 20, color: "#a65d68" }}>›</span>
    </button>
  );
}

/** Account page: what plan you're on. */
export function PlanCard() {
  const plan = usePlan();
  const [demoPick, setDemoPick] = useState<DemoPlan | null>(() => (DEMO ? readDemoPlan() : null));
  if (plan.kind === "off" && !DEMO) return null;

  let status: { text: string; warn?: boolean } | null = null;
  let body = "";
  let action: string | null = null;
  switch (plan.kind) {
    case "early":
      status = { text: "Free for good" };
      body = "You joined before subscriptions started, so you and the person you link with keep everything free. Thank you for being here from the start.";
      break;
    case "trial":
      status = { text: trialLine(plan.daysLeft), warn: plan.daysLeft <= 2 };
      body = `Your ${TRIAL_DAYS}-day free trial includes everything. After that it's ${PRICE_LINE}, and one subscription covers you both. No card is needed for the trial.`;
      action = "See what's included";
      break;
    case "subscribed":
      status = { text: "Subscribed" };
      body = `You're subscribed for ${PRICE_LINE}. To change or cancel, open Google Play, then Payments and subscriptions.`;
      break;
    case "ended":
      status = { text: "Free trial ended", warn: true };
      body = "Your information is safe. You can still see your medication and appointments, tick doses and get reminders. To add or change anything, subscribe. You can download your information below.";
      action = `Subscribe for ${PRICE_LINE}`;
      break;
    case "off":
      body = "Subscriptions aren't switched on yet, so everyone has everything.";
      break;
  }

  return (
    <div className="share-card">
      <style>{STYLES}</style>
      <h2>Your plan</h2>
      {status && <p className={`plan-status${status.warn ? " plan-status--warn" : ""}`}>{status.text}</p>}
      <p style={{ marginTop: 10 }}>{body}</p>
      {action && (
        <button type="button" className="share-btn share-btn--full" style={{ marginTop: 14 }} onClick={openPlanSheet}>
          {action}
        </button>
      )}
      {DEMO && (
        <>
          <p className="share-note" style={{ marginTop: 16 }}>Preview only: see the app as…</p>
          <div className="plan-chip-row">
            {(Object.keys(DEMO_PLAN_LABELS) as DemoPlan[]).map((k) => (
              <button
                key={k}
                type="button"
                className="plan-chip"
                aria-pressed={demoPick === k}
                onClick={() => {
                  setDemoPick(k);
                  setDemoPlan(k);
                }}
              >
                {DEMO_PLAN_LABELS[k]}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Shown in place of a page once the trial has ended. */
export function PlanLocked({ onNavigate, partnerView, otherName }: { onNavigate: (page: string) => void; partnerView?: boolean; otherName?: string }) {
  return (
    <section className="plan-locked" aria-labelledby="plan-locked-title">
      <style>{STYLES}</style>
      <span style={{ display: "inline-grid" }}>
        <IconTile name="sprout" size={64} radius={22} ink="#6c7150" />
      </span>
      <h1 id="plan-locked-title">Your free trial has ended</h1>
      <p>
        {partnerView && otherName
          ? `Either of you can subscribe for ${PRICE_LINE}, and it covers you and ${otherName}. `
          : `Subscribe for ${PRICE_LINE} to carry on with everything. One subscription covers you both. `}
        Nothing has been deleted. You can still see your medication and appointments, tick doses and get reminders.
      </p>
      <div className="app-sheet__buttons">
        <button type="button" className="app-sheet__btn" onClick={openPlanSheet}>See what's included</button>
        <button type="button" className="app-sheet__btn app-sheet__btn--ghost" onClick={() => onNavigate("medication")}>Go to medication</button>
        <button type="button" className="app-sheet__btn app-sheet__btn--ghost" onClick={() => onNavigate("appointments")}>Go to appointments</button>
        <button type="button" className="app-sheet__btn app-sheet__btn--ghost" onClick={() => onNavigate("account")}>Download my information</button>
      </div>
    </section>
  );
}

/** Top of Medication and Appointments once the trial has ended. */
export function TrialEndedBar({ what }: { what: "medication" | "appointments" }) {
  const plan = usePlan();
  if (plan.kind !== "ended") return null;
  return (
    <div className="trial-ended-bar">
      <style>{STYLES}</style>
      <p>
        <strong>Your free trial has ended.</strong>{" "}
        {what === "medication"
          ? "Your reminders still come and you can still tick doses. To add or change medication, subscribe."
          : "You can still see your appointments. To add or change them, subscribe."}
      </p>
      <button type="button" className="trial-ended-bar__btn" onClick={openPlanSheet}>Subscribe</button>
    </div>
  );
}
