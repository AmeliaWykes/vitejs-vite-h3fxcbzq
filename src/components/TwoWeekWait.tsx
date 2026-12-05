import { Icon } from "./Icon";
import { useState, type CSSProperties } from "react";
import { DateField } from "./Pickers";
import TestDayResult from "./TestDayResult";
import TestDayPlan, { TestDayPlanToday } from "./TestDayPlan";
import { addDays, currentWait, daysBetween, niceDate, parseKey, todayKey } from "../lib/treatmentDates";

/** What may be happening, day by day after a day-5 (blastocyst) transfer. */
const EMBRYO_DAYS = [
  "Transfer day. Your embryo is back where it belongs. Gentle, normal activity is fine.",
  "Your embryo is carrying on developing and starting to hatch out of its shell.",
  "It may begin to attach to the lining of your womb.",
  "If it has attached, it burrows in a little deeper.",
  "If implantation happens, it's usually around now.",
  "Cells that will become the placenta start making hCG, the pregnancy hormone.",
  "If you're pregnant, hCG would just be starting to reach your blood, still far too low for any test.",
  "hCG would be slowly rising, but it's still very likely too early to show on a home test.",
  "hCG would be slowly rising, but it's still very likely too early to show on a home test.",
  "hCG would be rising. The clinic's test day is still the most reliable time to find out.",
];

/** What may be happening, day by day after IUI. */
const IUI_DAYS = [
  "IUI day. The sperm has been placed close to where it needs to be. Gentle, normal activity is fine.",
  "If an egg has been released, fertilisation usually happens around now, in the fallopian tube.",
  "A fertilised egg would be dividing and slowly moving down the tube towards the womb.",
  "A fertilised egg would still be travelling, dividing as it goes.",
  "A fertilised egg would be nearing the womb, growing into a ball of cells.",
  "It would be reaching the womb around now, as a blastocyst.",
  "It may begin to attach to the lining of the womb.",
  "If implantation happens, it's usually around days 6 to 10.",
  "If implantation happens, it's usually around days 6 to 10.",
  "Cells that will become the placenta start making hCG, the pregnancy hormone.",
  "If you're pregnant, hCG would just be starting to reach your blood, still far too low for any test.",
  "hCG would be slowly rising, but it's still very likely too early to show on a home test.",
  "hCG would be slowly rising, but it's still very likely too early to show on a home test.",
  "hCG would be rising. The clinic's test day is still the most reliable time to find out.",
];

const KINDNESS = [
  "Plan one small thing to look forward to this evening.",
  "A short walk outside, if you feel like it. Fresh air helps the hours pass.",
  "Step back from anything online that makes you compare or spiral.",
  "Write down one worry, then close the notebook on it for today.",
  "Watch something comforting you've seen before. No surprises needed.",
  "Say yes to a cuddle, a bath or an early night.",
  "Message someone who always makes you laugh.",
  "Eat something warm and nourishing. You deserve looking after.",
  "Try five slow breaths: in for four, out for six.",
  "Do one small, absorbing thing with your hands: cooking, a puzzle, colouring.",
  "Let today be enough as it is. You don't have to feel any particular way.",
  "Go easy on symptom-searching. Your body can't tell you the answer yet.",
  "Treat yourself to something small, just because.",
  "Tomorrow or soon, you'll know. Whatever happens, you've been so brave.",
];

/** One gentle affirmation for each day of the wait. */
const AFFIRMATIONS = [
  "I have done everything I can. Now I can rest.",
  "I don't need to read anything into how I feel today.",
  "My body is doing its quiet work. I can let it.",
  "It's okay to hope, and it's okay to feel scared.",
  "I'm allowed to fill today with small, nice things.",
  "One day at a time is all I need to manage.",
  "Whatever I'm feeling right now is allowed.",
  "I am more than this wait.",
  "I can be patient with myself, even when I'm not patient with the wait.",
  "I've already been so brave to get here.",
  "I'm not alone in this. I can lean on the people who love me.",
  "Not knowing is hard. I can still be kind to myself.",
  "I can put my worries down for a little while today.",
  "Whatever happens next, I will be looked after.",
  "Today I'll take one deep breath at a time.",
];

const AFFIRM_HIDDEN = "ui-tww-affirmation-hidden";
const readHidden = () => {
  try {
    return localStorage.getItem(AFFIRM_HIDDEN) === "1";
  } catch {
    return false;
  }
};

const PARTNER_TIPS = [
  "Ask how they're feeling, rather than about symptoms.",
  "Take one job off their list today without being asked.",
  "Plan a cosy evening in: their favourite food and a film.",
  "Remind them that whatever they feel (or don't feel) means nothing either way.",
  "Help keep track of medication times together.",
  "Suggest a short walk together.",
  "Tell them how proud of them you are.",
];

const card: CSSProperties = {
  borderRadius: 26,
  background: "linear-gradient(165deg, #eef0e3 0%, #fffdf9 60%)",
  border: "1px solid rgba(125,129,93,0.2)",
  padding: 20,
  boxShadow: "0 12px 28px -22px rgba(51,41,31,0.55)",
};

const h3: CSSProperties = { margin: "0 0 6px", fontSize: 14, fontWeight: 800, color: "#4a3f33" };
const p: CSSProperties = { margin: 0, fontSize: 15, lineHeight: 1.55, color: "#4a3f33" };
const small: CSSProperties = { margin: "6px 0 0", fontSize: 13, lineHeight: 1.5, color: "#6f6457" };
const summary: CSSProperties = { cursor: "pointer", padding: "12px 0", fontSize: 15, fontWeight: 700, color: "#33291f", listStylePosition: "inside" };

/** Shown on the home screen between embryo transfer and test day. */
const panel: CSSProperties = {
  marginTop: 16,
  borderRadius: 20,
  background: "linear-gradient(165deg, #eef0e3 0%, #fffdf9 70%)",
  border: "1px solid rgba(125,129,93,0.2)",
  padding: 16,
};

export default function TwoWeekWait({ partnerView = false, embedded = false }: { partnerView?: boolean; embedded?: boolean }) {
  const today = todayKey();
  const [, refresh] = useState(0);
  const [pickDate, setPickDate] = useState("");
  const [hideAffirm, setHideAffirm] = useState(readHidden);
  const setAffirmHidden = (v: boolean) => {
    setHideAffirm(v);
    try {
      localStorage.setItem(AFFIRM_HIDDEN, v ? "1" : "0");
    } catch {
      /* storage blocked */
    }
  };
  const wait = currentWait(today);
  if (!wait) return null;

  const day = daysBetween(wait.transfer, today);
  const total = wait.test ? daysBetween(wait.transfer, wait.test) : null;
  const left = wait.test ? daysBetween(today, wait.test) : null;
  const isTestDay = left === 0;
  const isIui = wait.kind === "iui";
  const notes = isIui ? IUI_DAYS : EMBRYO_DAYS;
  const embryoNote = notes[Math.min(day, notes.length - 1)];
  const affirmation = AFFIRMATIONS[Math.min(Math.max(day, 0), AFFIRMATIONS.length - 1)];
  const shareAffirmation = async () => {
    const text = `${affirmation} 🤍`;
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
    } catch {
      /* cancelled */
    }
  };
  const tip = partnerView ? PARTNER_TIPS[day % PARTNER_TIPS.length] : KINDNESS[day % KINDNESS.length];

  const saveTestDate = (v: string) => {
    setPickDate(v);
    if (!v) return;
    try {
      localStorage.setItem("ivf-test-date", v);
    } catch {
      /* storage blocked */
    }
    refresh((n) => n + 1);
  };

  return (
    <section style={embedded ? panel : card} aria-labelledby="tww-title">
      <p style={{ margin: 0, fontSize: 12, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: "#5f6447" }}>
        Two-week wait{total ? ` · Day ${day} of ${total}` : day > 0 ? ` · Day ${day}` : ""}
      </p>
      <h2 id="tww-title" style={{ margin: "6px 0 0", fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: embedded ? "1.35rem" : "1.6rem", lineHeight: 1.2, color: "#33291f" }}>
        {isTestDay
          ? "It's test day"
          : left !== null
            ? `${left} ${left === 1 ? "day" : "days"} until test day`
            : day === 0 ? "Welcome to the wait" : "You're in the wait"}
      </h2>
      {wait.test && (
        <p style={{ ...small, marginTop: 4 }}>
          Test day: {parseKey(wait.test).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
        </p>
      )}

      {total !== null && total > 0 && (
        <div aria-hidden="true" style={{ display: "flex", gap: 4, marginTop: 14 }}>
          {Array.from({ length: total + 1 }, (_, i) => (
            <span
              key={i}
              title={niceDate(addDays(wait.transfer, i))}
              style={{ flex: 1, height: 8, borderRadius: 999, background: i < day ? "#8f9b5d" : i === day ? "#6c7150" : "rgba(125,129,93,0.18)", outline: i === day ? "2px solid rgba(108,113,80,0.3)" : "none", outlineOffset: 1 }}
            />
          ))}
        </div>
      )}

      {isTestDay ? (
        <>
          <p style={{ ...p, marginTop: 14 }}>
            Whatever today brings, you've done something incredibly brave to get here. Follow your clinic's instructions for testing, and be gentle with
            {partnerView ? " each other" : " yourself"}.
          </p>
          <TestDayPlanToday />
          <TestDayResult inWait partnerView={partnerView} />
        </>
      ) : (
        <>
          <div style={{ marginTop: 16 }}>
            <h3 style={h3}>{day === 0 ? "Today" : `Day ${day} after ${isIui ? "IUI" : "transfer"}`}</h3>
            <p style={p}>{embryoNote}</p>
            <p style={small}>
              {isIui
                ? "A rough guide, as ovulation timing varies. None of this can be felt."
                : "Based on a day-5 embryo (blastocyst). Every embryo is different, and none of this can be felt."}
            </p>
          </div>
          <div style={{ marginTop: 14, padding: "14px 16px", borderRadius: 18, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.14)" }}>
            {!hideAffirm && (
              <>
                <blockquote style={{ margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontStyle: "italic", fontSize: "1.1rem", lineHeight: 1.45, color: "#4a3f33" }}>
                  “{affirmation}”
                </blockquote>
                <div style={{ display: "flex", gap: 16 }}>
                  {partnerView && (
                    <button type="button" onClick={() => void shareAffirmation()} style={{ border: "none", background: "none", padding: "6px 0", font: "inherit", fontSize: 13, fontWeight: 700, color: "#9f6d47", cursor: "pointer" }}>
                      Send it with love →
                    </button>
                  )}
                  <button type="button" onClick={() => setAffirmHidden(true)} style={{ border: "none", background: "none", padding: "6px 0", font: "inherit", fontSize: 12.5, fontWeight: 600, color: "#8a7a68", cursor: "pointer" }}>
                    Hide affirmations
                  </button>
                </div>
              </>
            )}
            <p style={{ ...p, fontSize: 14.5, marginTop: hideAffirm ? 0 : 4, paddingTop: hideAffirm ? 0 : 10, borderTop: hideAffirm ? "none" : "1px solid rgba(125,129,93,0.14)" }}>
              <strong style={{ color: "#5f6447" }}>{partnerView ? "A way to help: " : "Something kind: "}</strong>
              {tip}
            </p>
          </div>
          <TestDayPlan partnerView={partnerView} />
        </>
      )}

      {!wait.test && !partnerView && (
        <div style={{ marginTop: 14 }}>
          <p style={{ ...p, fontWeight: 700, marginBottom: 6 }}>When is your test day?</p>
          <DateField
            label="Test day"
            value={pickDate}
            onChange={saveTestDate}
            min={addDays(wait.transfer, 1)}
            placeholder="Add the date your clinic gave you"
            quick={[]}
          />
        </div>
      )}

      <div style={{ marginTop: 10, borderTop: "1px solid rgba(125,129,93,0.18)" }}>
        <details>
          <summary style={summary}>What's normal to feel</summary>
          <p style={p}>All of these are common, and can happen whether or not you're pregnant. Progesterone causes a lot of them.</p>
          <ul style={{ ...p, margin: "8px 0 0", paddingLeft: 20, listStyle: "disc" }}>
            <li>Mild cramps or twinges, like period pains</li>
            <li>Light spotting or brown discharge</li>
            <li>Sore or tender breasts</li>
            <li>Bloating and tiredness</li>
            <li>Big emotional ups and downs</li>
            <li>Feeling nothing at all, which is completely normal too</li>
          </ul>
          <p style={{ ...p, marginTop: 10 }}>
            <strong>Keep taking your medication</strong> (like progesterone) exactly as prescribed, even if you have some bleeding, until your clinic tells you to stop.
          </p>
        </details>
        <details style={{ borderTop: "1px solid rgba(125,129,93,0.18)" }}>
          <summary style={summary}>When to call your clinic straight away</summary>
          <ul style={{ ...p, margin: 0, paddingLeft: 20, listStyle: "disc" }}>
            <li>Heavy bleeding, like a heavy period or more</li>
            <li>Bad tummy pain, or a tummy that's swelling up</li>
            <li>Feeling short of breath</li>
            <li>Being sick a lot, or peeing much less than usual</li>
            <li>A temperature of 38°C or more</li>
            <li>A painful, swollen calf or leg</li>
          </ul>
          <p style={{ ...small, marginBottom: 12 }}>Out of hours, use your clinic's emergency number, call NHS 111, or call 999 if it's an emergency.</p>
        </details>
        <details style={{ borderTop: "1px solid rgba(125,129,93,0.18)" }}>
          <summary style={summary}>Why it's best not to test early</summary>
          <p style={{ ...p, marginBottom: 12 }}>
            A home test before test day can show a positive that's really left over from a trigger injection (if you had one), or a negative simply because it's too early.
            Your clinic's test day gives the clearest answer, and saves you a lot of worry.
          </p>
        </details>
        {hideAffirm && (
          <button type="button" onClick={() => setAffirmHidden(false)} style={{ border: "none", background: "none", padding: "8px 0 2px", font: "inherit", fontSize: 13.5, fontWeight: 700, color: "#5f6447", cursor: "pointer" }}>
            Show daily affirmations
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => {
          // The calm corner card is further down the home page: open it and scroll to it.
          const head = document.getElementById("calm-home-title");
          const btn = head?.querySelector("button");
          if (btn?.getAttribute("aria-expanded") === "false") btn.click();
          window.setTimeout(() => head?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
        }}
        style={{ display: "block", margin: "14px auto 0", minHeight: 44, padding: "0 16px", border: "none", background: "none", font: "inherit", fontSize: 14.5, fontWeight: 700, color: "#5f6544", cursor: "pointer" }}
      >
        <Icon name="leaf" size={16} /> Need a moment? Calm corner ›
      </button>
    </section>
  );
}
