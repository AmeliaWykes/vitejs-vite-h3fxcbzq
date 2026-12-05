import { Icon } from "./Icon";
import { useEffect, useState, type CSSProperties } from "react";
import { askConfirm, showMessage } from "./ConfirmSheet";
import ClinicContacts, { readContacts } from "./ClinicContacts";
import { addDays, daysBetween, lastWait, niceDate, todayKey } from "../lib/treatmentDates";

/**
 * Test day: record the result, then gentle next steps either way.
 * Shown inside the two-week wait card on test day, and on its own for a few weeks after.
 */

export const RESULT_KEY = "ivf-test-result";
const CHANGED = "ivf-test-result-updated";

type Outcome = "positive" | "negative" | "unsure";

interface TestResult {
  transfer: string;
  outcome: Outcome;
  recordedOn: string; // YYYY-MM-DD
}

function readResult(): TestResult | null {
  try {
    const v = JSON.parse(localStorage.getItem(RESULT_KEY) || "null");
    return v && typeof v.transfer === "string" && ["positive", "negative", "unsure"].includes(v.outcome) ? v : null;
  } catch {
    return null;
  }
}

function writeResult(r: TestResult | null) {
  try {
    localStorage.setItem(RESULT_KEY, JSON.stringify(r));
  } catch {
    /* storage blocked */
  }
  window.dispatchEvent(new Event(CHANGED));
}

function useResult() {
  const [r, setR] = useState<TestResult | null>(readResult);
  useEffect(() => {
    const refresh = () => setR(readResult());
    window.addEventListener(CHANGED, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(CHANGED, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return r;
}

/**
 * Pregnancy dates after a day-5 (blastocyst) transfer. Pregnancy is counted from an imagined
 * "first day of last period" 19 days before a day-5 transfer, so transfer day is 2 weeks 5 days.
 */
export function pregnancyDates(transfer: string, today = todayKey(), kind: "transfer" | "iui" = "transfer") {
  // After IUI, conception is around the day of insemination, so the count starts 14 days before.
  const start = addDays(transfer, kind === "iui" ? -14 : -19);
  const days = daysBetween(start, today);
  return {
    weeks: Math.floor(days / 7),
    days: days % 7,
    scan: addDays(start, 7 * 7), // about 7 weeks
    due: addDays(start, 280),
  };
}

function addAppointment(type: string, date: string) {
  try {
    const raw = JSON.parse(localStorage.getItem("ivf-appointments") || "[]");
    const list = Array.isArray(raw) ? raw : raw?.appointments ?? [];
    const now = new Date().toISOString();
    const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}`;
    list.push({
      id, type, roundNumber: 1, date, time: "", clinic: "", location: "", notes: "Date to confirm with the clinic",
      hcgResult: "", eggsCollected: "", eggsMature: "", eggsFertilised: "", blastocysts: "", documents: [], createdAt: now, updatedAt: now,
    });
    localStorage.setItem("ivf-appointments", JSON.stringify(list));
    window.dispatchEvent(new Event("ivf-appointments-updated"));
    return true;
  } catch {
    return false;
  }
}

const S = {
  card: { borderRadius: 26, background: "linear-gradient(165deg, #eef0e3 0%, #fffdf9 60%)", border: "1px solid rgba(125,129,93,0.2)", padding: 20, boxShadow: "0 12px 28px -22px rgba(51,41,31,0.55)" } as CSSProperties,
  eyebrow: { margin: 0, fontSize: 12, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: "#5f6447" } as CSSProperties,
  h2: { margin: "6px 0 0", fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.5rem", lineHeight: 1.2, color: "#33291f" } as CSSProperties,
  h3: { margin: "16px 0 6px", fontSize: 14, fontWeight: 800, color: "#4a3f33" } as CSSProperties,
  p: { margin: "6px 0 0", fontSize: 15, lineHeight: 1.55, color: "#4a3f33" } as CSSProperties,
  small: { margin: "8px 0 0", fontSize: 13, lineHeight: 1.5, color: "#6f6457" } as CSSProperties,
  ul: { margin: "4px 0 0", paddingLeft: 20, fontSize: 15, lineHeight: 1.55, color: "#4a3f33", listStyle: "disc" } as CSSProperties,
  choice: { minHeight: 50, padding: "0 16px", borderRadius: 16, border: "1px solid rgba(125,129,93,0.3)", background: "#fffdf9", font: "inherit", fontSize: 16, fontWeight: 700, color: "#33291f", cursor: "pointer", textAlign: "left" } as CSSProperties,
  btn: { minHeight: 46, padding: "0 18px", border: "none", borderRadius: 999, background: "#6c7150", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  link: { border: "none", background: "none", padding: "8px 0", font: "inherit", fontSize: 14, fontWeight: 700, color: "#5f6447", cursor: "pointer" } as CSSProperties,
  a: { color: "#5f6447", fontWeight: 700 } as CSSProperties,
  box: { marginTop: 14, padding: "12px 14px", borderRadius: 16, background: "#fffdf9" } as CSSProperties,
};

function Positive({ transfer, partnerView, kind }: { transfer: string; partnerView: boolean; kind: "transfer" | "iui" }) {
  const d = pregnancyDates(transfer, todayKey(), kind);
  const long = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  return (
    <>
      <p style={S.p}>
        {partnerView ? "What wonderful news. Take a moment together." : "What wonderful news. Take a moment to let it sink in."} It's still early days, and it's completely normal to feel happy and nervous at the same time.
      </p>
      <div style={S.box}>
        <p style={{ ...S.p, margin: 0 }}>
          <strong>
            About {d.weeks} {d.weeks === 1 ? "week" : "weeks"}
            {d.days ? ` and ${d.days} ${d.days === 1 ? "day" : "days"}` : ""} pregnant
          </strong>{" "}
          today
        </p>
        <p style={S.small}>
          {kind === "iui"
            ? "Pregnancy is counted from about 2 weeks before conception, so IUI day counts as about 2 weeks."
            : "Pregnancy is counted from about 2 weeks before conception, so a day-5 embryo transfer counts as 2 weeks 5 days."}{" "}
          Estimated due date: {new Date(`${d.due}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.
        </p>
      </div>
      <h3 style={S.h3}>What usually happens next</h3>
      <ul style={S.ul}>
        <li><strong>Keep taking all your medication</strong> exactly as prescribed until your clinic tells you to stop.</li>
        <li>Your clinic may repeat the blood test in a couple of days to check the hCG level is rising.</li>
        <li>An early scan is usually around 7 weeks, so around {long(d.scan)}.</li>
        <li>Most clinics then hand your care to your GP or midwife. You can usually self-refer to your local maternity unit.</li>
      </ul>
      {!partnerView && (
        <button
          type="button"
          style={{ ...S.btn, width: "100%", marginTop: 14 }}
          onClick={() => addAppointment("Early pregnancy scan", d.scan) && showMessage("Early scan added to your appointments. Change the date once your clinic confirms it.")}
        >
          Add early scan to my appointments
        </button>
      )}
      <p style={S.small}>
        Call your clinic if you have heavy bleeding or bad tummy pain, especially pain on one side.
      </p>
    </>
  );
}

function Negative({ partnerView }: { partnerView: boolean }) {
  return (
    <>
      <p style={S.p}>
        {partnerView
          ? "We're so sorry. However you're both feeling right now is OK. There's no right way to take this news."
          : "We're so sorry. However you're feeling right now is OK. There's no right way to take this news, and you don't have to do anything today."}
      </p>
      <h3 style={S.h3}>What usually happens next</h3>
      <ul style={S.ul}>
        <li>Tell your clinic the result. They'll say when to stop your medication. Don't stop until they do.</li>
        <li>Your period usually comes within about a week of stopping progesterone.</li>
        <li>
          You can book a follow-up (review) appointment to talk through what happened and what could come next. Your clinic will usually suggest waiting at least one period before trying again.
        </li>
      </ul>
      <h3 style={S.h3}>Support</h3>
      <ul style={S.ul}>
        <li>Every licensed UK clinic must offer you counselling. Ask your clinic how to book it.</li>
        <li>
          <a style={S.a} href="https://fertilitynetworkuk.org/" target="_blank" rel="noreferrer">Fertility Network UK</a> has a support line, local groups and online meet-ups.
        </li>
        <li>
          <a style={S.a} href="https://www.hfea.gov.uk/" target="_blank" rel="noreferrer">HFEA</a> has information about your options and other clinics.
        </li>
      </ul>
      {partnerView ? (
        <div style={S.box}>
          <h3 style={{ ...S.h3, marginTop: 0 }}>A way to help</h3>
          <p style={{ ...S.p, margin: 0 }}>Be there without trying to fix it. Take over the practical jobs for a few days, and remember it's your loss too.</p>
        </div>
      ) : (
        <p style={S.small}>
          When you feel ready, you can add your follow-up appointment on the Appointments page, where there are suggested questions to ask.
        </p>
      )}
    </>
  );
}

function Unsure() {
  return (
    <>
      <p style={S.p}>
        Sometimes the answer isn't clear straight away, for example a faint line or a low hCG level. That's a really hard place to be.
      </p>
      <ul style={{ ...S.ul, marginTop: 10 }}>
        <li>Keep taking all your medication until your clinic tells you otherwise.</li>
        <li>Clinics usually repeat the blood test after about 48 hours to see how the level is changing.</li>
      </ul>
    </>
  );
}

/**
 * `inWait`: rendered inside the two-week-wait card on test day (no outer card).
 * Otherwise a home screen card, shown for 3 days after test day if nothing is recorded,
 * and for 4 weeks after a result is recorded.
 */
export default function TestDayResult({ inWait = false, partnerView = false }: { inWait?: boolean; partnerView?: boolean }) {
  const saved = useResult();
  const today = todayKey();
  const wait = lastWait(today);

  if (!wait) return null;
  const result = saved && saved.transfer === wait.transfer ? saved : null;

  if (!inWait) {
    if (!wait.test || wait.test >= today) return null; // the wait card covers it
    if (result ? daysBetween(result.recordedOn, today) > 28 : daysBetween(wait.test, today) > 3) return null;
    if (!result && partnerView) return null;
  }

  const choose = (outcome: Outcome) => writeResult({ transfer: wait.transfer, outcome, recordedOn: today });
  const change = async () => {
    const ok = await askConfirm({ title: "Change your result?", yes: "Change it" });
    if (ok) writeResult(null);
  };

  const content = !result ? (
    partnerView ? (
      <p style={S.p}>Nothing recorded yet. Whatever the result, today's a big day. Stay close.</p>
    ) : (
      <>
        <p style={S.p}>When you're ready, you can record the result here, and the app will show what usually happens next. Only when you're ready.</p>
        <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
          <button type="button" style={S.choice} onClick={() => choose("positive")}>Positive</button>
          <button type="button" style={S.choice} onClick={() => choose("negative")}>Negative</button>
          <button type="button" style={S.choice} onClick={() => choose("unsure")}>Not clear yet</button>
        </div>
      </>
    )
  ) : (
    <>
      {result.outcome === "positive" && <Positive transfer={wait.transfer} partnerView={partnerView} kind={wait.kind} />}
      {result.outcome === "negative" && <Negative partnerView={partnerView} />}
      {result.outcome === "unsure" && <Unsure />}
      {readContacts().length > 0 && (
        <>
          <h3 style={S.h3}>Your clinic</h3>
          <ClinicContacts compact />
        </>
      )}
      {!partnerView && (
        <button type="button" style={S.link} onClick={() => void change()}>
          Change result
        </button>
      )}
    </>
  );

  const heading = !result
    ? "Test day"
    : result.outcome === "positive"
      ? "Congratulations"
      : result.outcome === "negative"
        ? "We're so sorry"
        : "Waiting for a clearer answer";

  if (inWait)
    return (
      <div style={{ marginTop: 14 }}>
        {result && <h3 style={{ ...S.h2, fontSize: "1.3rem" }}>{heading}</h3>}
        {content}
      </div>
    );

  return (
    <section style={S.card} aria-labelledby="test-result-title">
      <p style={S.eyebrow}>Test day · {niceDate(wait.test!, false)}</p>
      <h2 id="test-result-title" style={S.h2}>{heading}</h2>
      {content}
    </section>
  );
}
