import { readMedical, describeMedical, kindLabel } from "./MedicalHistory";
import { ageFrom } from "../lib/age";
import { readGp } from "./GpDetails";
import { latestSmear } from "./CervicalScreening";
import { bpCategory, readBp } from "./HealthExtras";
import { stageLabel } from "./JourneyMap";
import { getJourney } from "../lib/journey";
import { useState, type ReactNode } from "react";
import { readAppointments } from "./HomeAppointmentSummary";
import { showMessage } from "./ConfirmSheet";
import { addDays as addDaysKey, niceTime, readTestDate, todayKey, TRANSFER_MATCH, COLLECTION_MATCH, IUI_MATCH, daysBetween } from "../lib/treatmentDates";

/**
 * One page to show a GP, out-of-hours doctor, A&E or a new nurse:
 * current medication, key dates, recent results and anything else they should know.
 */

const NOTES_KEY = "ivf-summary-notes";

type Med = {
  name?: string;
  dose?: string;
  route?: string;
  frequency?: string;
  times?: string[];
  startDate?: string;
  endDate?: string;
  notes?: string;
};

type Result = {
  date?: string;
  resultFor?: string;
  customResultFor?: string;
  value?: string;
  unit?: string;
  endometrialScan?: { liningThickness?: string; appearance?: string };
  follicleMonitoring?: { leftCount?: string; rightCount?: string };
};

function read<T>(key: string, fallback: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "null");
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

const longDate = (key?: string) => {
  if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return "";
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

function cycleDayToday(profile: { cycleDay?: string; cycleDaySetOn?: string }) {
  const n = Number(profile.cycleDay);
  if (!n) return "";
  if (profile.cycleDaySetOn && /^\d{4}-\d{2}-\d{2}$/.test(profile.cycleDaySetOn)) {
    return String(n + Math.max(0, daysBetween(profile.cycleDaySetOn, todayKey())));
  }
  return String(n);
}

function resultLine(r: Result): string {
  const name = r.resultFor === "Other" && r.customResultFor ? r.customResultFor : r.resultFor || "Result";
  if (r.endometrialScan?.liningThickness) return `${name}: lining ${r.endometrialScan.liningThickness}mm${r.endometrialScan.appearance ? `, ${r.endometrialScan.appearance}` : ""}`;
  if (r.follicleMonitoring && (r.follicleMonitoring.leftCount || r.follicleMonitoring.rightCount)) {
    return `${name}: ${r.follicleMonitoring.leftCount || 0} left, ${r.follicleMonitoring.rightCount || 0} right follicles`;
  }
  if (r.value) return `${name}: ${r.value}${r.unit ? ` ${r.unit}` : ""}`;
  return name;
}

const css = `
  .tsum { max-width: 680px; margin: 0 auto; padding: 24px 18px 0; font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif; color: #33291f; }
  .tsum h1 { margin: 4px 0 6px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 2rem; line-height: 1.1; }
  .tsum .tsum-eyebrow { margin: 0; color: #8a5a37; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; }
  .tsum .tsum-intro { margin: 0 0 16px; color: #6f6457; font-size: 0.95rem; line-height: 1.55; }
  .tsum .tsum-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 16px; }
  .tsum .tsum-btn { min-height: 48px; border: none; border-radius: 999px; background: #6c7150; color: #fbf8f2; font: inherit; font-size: 0.95rem; font-weight: 700; cursor: pointer; }
  .tsum .tsum-btn--ghost { background: #fffdf9; color: #33291f; border: 1px solid rgba(125,129,93,0.3); }
  .tsum .tsum-sheet { background: #fffdf9; border: 1px solid rgba(125,129,93,0.18); border-radius: 22px; padding: 18px; }
  .tsum .tsum-sheet h2 { margin: 18px 0 8px; padding-top: 14px; border-top: 1px solid rgba(125,129,93,0.16); font-size: 0.78rem; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #5f6447; }
  .tsum .tsum-sheet h2:first-of-type { margin-top: 0; padding-top: 0; border-top: none; }
  .tsum .tsum-name { margin: 0; font-family: "DM Serif Text", Georgia, serif; font-size: 1.4rem; }
  .tsum .tsum-sub { margin: 2px 0 16px; color: #6f6457; font-size: 0.9rem; }
  .tsum dl { display: grid; grid-template-columns: max-content 1fr; gap: 6px 14px; margin: 0; font-size: 0.95rem; }
  .tsum dt { color: #6f6457; font-weight: 600; }
  .tsum dd { margin: 0; font-weight: 700; }
  .tsum .tsum-med { padding: 10px 0; border-bottom: 1px dashed rgba(125,129,93,0.22); }
  .tsum .tsum-med:last-child { border-bottom: none; }
  .tsum .tsum-med strong { display: block; font-size: 1rem; }
  .tsum .tsum-med span { display: block; color: #4a3f33; font-size: 0.92rem; line-height: 1.5; }
  .tsum ul.tsum-list { margin: 0; padding-left: 18px; font-size: 0.95rem; line-height: 1.6; }
  .tsum .tsum-empty { margin: 0; color: #6f6457; font-size: 0.92rem; }
  .tsum textarea { display: block; width: 100%; box-sizing: border-box; padding: 11px 13px; border-radius: 14px; border: 1px solid rgba(125,129,93,0.3); background: #fffdf9; font: inherit; font-size: 16px; color: #33291f; resize: vertical; }
  .tsum .tsum-foot { margin: 16px 0 0; color: #6f6457; font-size: 0.8rem; line-height: 1.5; }
  .tsum .tsum-notes-print { display: none; white-space: pre-line; font-size: 0.95rem; }
  @media print {
    body * { visibility: hidden !important; }
    .tsum-sheet, .tsum-sheet * { visibility: visible !important; }
    .tsum-sheet { position: absolute; left: 0; top: 0; width: 100%; border: none !important; padding: 0 !important; }
    .tsum textarea { display: none !important; }
    .tsum .tsum-notes-print { display: block; }
    .tsum .no-print { display: none !important; }
  }
`;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <h2>{title}</h2>
      {children}
    </>
  );
}

export default function TreatmentSummary({ canEditNotes = true }: { canEditNotes?: boolean }) {
  const today = todayKey();
  const profile = read<Record<string, string>>("ivf-profile", {});
  const rawProfile = read<{ reasons?: unknown; reasonsOther?: unknown }>("ivf-profile", {});
  const reasons = [
    ...(Array.isArray(rawProfile.reasons) ? rawProfile.reasons.filter((r): r is string => typeof r === "string" && r !== "Other") : []),
    ...(typeof rawProfile.reasonsOther === "string" && rawProfile.reasonsOther.trim() ? [rawProfile.reasonsOther.trim()] : []),
  ];
  const medical = readMedical();
  const conditions = medical.map(describeMedical);
  const gp = readGp();
  const gpLine = [gp.surgery, gp.doctor, gp.phone].filter(Boolean).join(", ");
  const twoMen = getJourney().twoMen;
  const smear = twoMen ? null : latestSmear();
  const meds = read<Med[]>("ivf-medications", []).filter((m) => m && m.name && (!m.endDate || m.endDate >= today));
  const bp = readBp().slice(-1)[0];
  const bpText = bp ? `${bp.sys}/${bp.dia}${bp.pulse ? `, pulse ${bp.pulse}` : ""} (${bpCategory(bp.sys, bp.dia).label.toLowerCase()}), ${longDate(bp.date)}` : "";
  /** Supplements ticked on the calendar in the last 2 weeks that aren't already in the medication list. */
  const loggedSupplements = (() => {
    const logs = read<Record<string, { supplements?: unknown }>>("ivf-cycle-logs", {});
    const since = addDaysKey(today, -14);
    const names = new Set<string>();
    Object.entries(logs).forEach(([date, log]) => {
      if (date >= since && Array.isArray(log?.supplements)) log.supplements.forEach((x) => typeof x === "string" && x.trim() && names.add(x.trim()));
    });
    const medNames = meds.map((m) => (m.name || "").toLowerCase());
    return [...names].filter((n) => !medNames.some((m) => m.includes(n.toLowerCase()) || n.toLowerCase().includes(m.split(" (")[0])));
  })();
  const appts = readAppointments();
  const upcoming = appts.filter((a) => a.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  const keyPast = appts
    .filter((a) => a.date < today && (TRANSFER_MATCH.test(a.type) || COLLECTION_MATCH.test(a.type) || IUI_MATCH.test(a.type)))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);
  const results = read<Result[]>("ivf-results", [])
    .filter((r) => r && r.date)
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
    .slice(0, 5);
  const testDate = readTestDate();
  const [notes, setNotes] = useState(() => {
    try {
      return localStorage.getItem(NOTES_KEY) || "";
    } catch {
      return "";
    }
  });

  const [notesSaved, setNotesSaved] = useState(false);
  const saveNotes = () => {
    try {
      localStorage.setItem(NOTES_KEY, notes);
    } catch {
      /* storage blocked */
    }
  };

  const protocol = profile.cycleStage === "Stimulation" ? profile.stimulationProtocol : profile.cycleStage === "Frozen embryo transfer" ? profile.frozenTransferProtocol : "";
  const cycleDay = cycleDayToday(profile);

  const asText = () => {
    const lines: string[] = [];
    lines.push(`IVF treatment summary${profile.preferredName ? ` for ${profile.preferredName}` : ""} (${longDate(today)})`);
    if (ageFrom(profile.dateOfBirth || "") !== null) lines.push(`Date of birth: ${longDate(profile.dateOfBirth)} (age ${ageFrom(profile.dateOfBirth)})`);
    if (profile.clinic) lines.push(`Clinic: ${profile.clinic}`);
    if (gp.nhsNumber) lines.push(`NHS number: ${gp.nhsNumber}`);
    lines.push(`Treatment: ${profile.treatmentType === "IUI" ? "IUI" : profile.treatmentType === "Surrogacy" ? "IVF with a surrogate" : "IVF"}`);
    if (profile.cycleStage) lines.push(`Stage: ${stageLabel(profile.cycleStage)}${protocol ? ` (${protocol})` : ""}${cycleDay ? `, cycle day ${cycleDay}` : ""}`);
    if (reasons.length) lines.push("", "REASONS FOR IVF", ...reasons.map((r) => `- ${r}`));
    if (conditions.length) lines.push("", "OTHER MEDICAL ISSUES", ...medical.map((m) => `- ${kindLabel(m.kind)}: ${describeMedical(m)}`));
    if (gpLine || gp.address) {
      lines.push("", "GP");
      if (gp.surgery) lines.push(gp.surgery);
      if (gp.doctor) lines.push(`Doctor: ${gp.doctor}`);
      if (gp.phone) lines.push(`Phone: ${gp.phone}`);
      if (gp.address) lines.push(`Address: ${gp.address.replace(/\s*\n\s*/g, ", ")}`);
    }
    if (smear) {
      lines.push("", "CERVICAL SCREENING (SMEAR TEST)", `Last test: ${smear.date}`, `Result: ${smear.result}`);
      if (smear.nextDue) lines.push(`Next due: around ${smear.nextDue}`);
      if (smear.notes) lines.push(`Notes: ${smear.notes}`);
    }
    if (bpText) lines.push("", "BLOOD PRESSURE", `Latest: ${bpText}`);
    lines.push("", "CURRENT MEDICATION");
    if (!meds.length) lines.push("None recorded");
    meds.forEach((m) => lines.push(`- ${m.name}: ${[m.dose, m.route?.toLowerCase(), m.frequency?.toLowerCase()].filter(Boolean).join(", ")}${m.times?.length ? ` at ${m.times.map(niceTime).join(", ")}` : ""}`));
    if (loggedSupplements.length) lines.push("", "SUPPLEMENTS (LOGGED IN THE LAST 2 WEEKS)", ...loggedSupplements.map((x) => `- ${x}`));
    if (keyPast.length || testDate) {
      lines.push("", "KEY DATES");
      keyPast.forEach((a) => lines.push(`- ${a.type}: ${longDate(a.date)}`));
      if (testDate) lines.push(`- Pregnancy test day: ${longDate(testDate)}`);
    }
    if (upcoming.length) {
      lines.push("", "UPCOMING APPOINTMENTS");
      upcoming.forEach((a) => lines.push(`- ${a.type}: ${longDate(a.date)}${a.time ? ` ${niceTime(a.time)}` : ""}`));
    }
    if (results.length) {
      lines.push("", "RECENT RESULTS");
      results.forEach((r) => lines.push(`- ${longDate(r.date)}: ${resultLine(r)}`));
    }
    if (notes.trim()) lines.push("", "OTHER NOTES", notes.trim());
    lines.push("", "Made with the Hatch & Bloom app. Not a medical record: please check with the clinic.");
    return lines.join("\n");
  };

  const share = async () => {
    saveNotes();
    const text = asText();
    try {
      if (navigator.share) {
        await navigator.share({ title: "IVF treatment summary", text });
        return;
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showMessage("Copied. You can paste it into a message or email.");
    } catch {
      showMessage("Sharing isn't available here. Try Print instead.");
    }
  };

  const row = (label: string, value?: string) =>
    value ? (
      <>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </>
    ) : null;

  return (
    <section className="tsum" aria-labelledby="tsum-title">
      <style>{css}</style>
      <p className="tsum-eyebrow">For doctors and nurses</p>
      <h1 id="tsum-title">Treatment summary</h1>
      <p className="tsum-intro">
        Everything a GP, out-of-hours doctor or new nurse needs to know, on one page. Show it on your phone, print it, or send it.
      </p>
      <div className="tsum-actions no-print">
        <button type="button" className="tsum-btn" onClick={() => void share()}>Share or copy</button>
        <button type="button" className="tsum-btn tsum-btn--ghost" onClick={() => { saveNotes(); window.print(); }}>Print</button>
      </div>

      <div className="tsum-sheet">
        <p className="tsum-name">{profile.preferredName || "Me"}</p>
        {ageFrom(profile.dateOfBirth || "") !== null && (
          <p className="tsum-sub">Born {longDate(profile.dateOfBirth)} · age {ageFrom(profile.dateOfBirth)}</p>
        )}
        <p className="tsum-sub">Summary made {longDate(today)}</p>

        <Section title="Treatment">
          {profile.clinic || profile.cycleStage || gp.nhsNumber ? (
            <dl>
              {row("Clinic", profile.clinic)}
              {row("NHS number", gp.nhsNumber)}
              {row("Treatment", profile.treatmentType === "IUI" ? "IUI (intrauterine insemination)" : profile.treatmentType === "Surrogacy" ? "IVF with a surrogate" : "IVF")}
              {row("Stage", profile.cycleStage ? stageLabel(profile.cycleStage) : "")}
              {row("Protocol", protocol)}
              {row("Cycle day", cycleDay)}
            </dl>
          ) : (
            <p className="tsum-empty">Add your clinic and stage in About me.</p>
          )}
        </Section>

        <Section title="Reasons for IVF and other medical issues">
          {reasons.length || conditions.length ? (
            <>
              {reasons.length > 0 && (
                <ul className="tsum-list">
                  {reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              )}
              {conditions.length > 0 && (
                <>
                  <p style={{ margin: reasons.length ? "10px 0 4px" : "0 0 4px" }}>
                    <strong>Other medical issues</strong>
                  </p>
                  <ul className="tsum-list">
                    {medical.map((m) => (
                      <li key={m.id} style={{ whiteSpace: "pre-wrap" }}>
                        {kindLabel(m.kind)}: {describeMedical(m)}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          ) : (
            <p className="tsum-empty">Add your reasons for IVF in About me, and other medical issues in About me → Health.</p>
          )}
        </Section>

        <Section title="GP">
          {gpLine || gp.address ? (
            <dl>
              {row("Surgery", gp.surgery)}
              {row("Doctor", gp.doctor)}
              {row("Phone", gp.phone)}
              {gp.address && (
                <>
                  <dt>Address</dt>
                  <dd style={{ whiteSpace: "pre-wrap" }}>{gp.address}</dd>
                </>
              )}
            </dl>
          ) : (
            <p className="tsum-empty">Add your GP in About me.</p>
          )}
        </Section>

        {!twoMen && <Section title="Cervical screening (smear test)">
          {smear ? (
            <dl>
              {row("Last test", smear.date)}
              {row("Result", smear.result)}
              {row("Next due", smear.nextDue ? `Around ${smear.nextDue}` : "")}
              {row("Notes", smear.notes)}
            </dl>
          ) : (
            <p className="tsum-empty">Add your last smear test in About me → Health.</p>
          )}
        </Section>}

        <Section title="Current medication">
          {meds.length ? (
            meds.map((m, i) => (
              <div className="tsum-med" key={i}>
                <strong>{m.name}</strong>
                <span>{[m.dose, m.route, m.frequency].filter(Boolean).join(" · ")}</span>
                {m.times?.length ? <span>At {m.times.map(niceTime).join(", ")}</span> : null}
                {m.endDate ? <span>Until {longDate(m.endDate)}</span> : null}
              </div>
            ))
          ) : (
            <p className="tsum-empty">No current medication recorded.</p>
          )}
        </Section>

        {loggedSupplements.length > 0 && (
          <Section title="Supplements">
            <ul className="tsum-list">
              {loggedSupplements.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p className="tsum-empty" style={{ marginTop: 6, fontSize: "0.85rem" }}>Logged on the calendar in the last 2 weeks.</p>
          </Section>
        )}

        {bpText && (
          <Section title="Blood pressure">
            <dl>{row("Latest", bpText)}</dl>
          </Section>
        )}

        {(keyPast.length > 0 || testDate) && (
          <Section title="Key dates">
            <dl>
              {keyPast.map((a) => row(a.type, longDate(a.date)))}
              {testDate && row("Pregnancy test day", longDate(testDate))}
            </dl>
          </Section>
        )}

        {upcoming.length > 0 && (
          <Section title="Upcoming appointments">
            <dl>
              {upcoming.map((a) => row(a.type, `${longDate(a.date)}${a.time ? `, ${niceTime(a.time)}` : ""}`))}
            </dl>
          </Section>
        )}

        {results.length > 0 && (
          <Section title="Recent results">
            <ul className="tsum-list">
              {results.map((r, i) => (
                <li key={i}>
                  <strong>{longDate(r.date)}</strong> · {resultLine(r)}
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section title="Other notes">
          {canEditNotes ? (
            <>
            <textarea
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setNotesSaved(false);
              }}
              onBlur={saveNotes}
              rows={3}
              placeholder="e.g. Had OHSS last cycle."
              aria-label="Other notes"
            />
            <div className="no-print" style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 10 }}>
              <button
                type="button"
                className="tsum-btn"
                style={{ minHeight: 42, padding: "0 22px" }}
                onClick={() => {
                  saveNotes();
                  setNotesSaved(true);
                }}
              >
                Save
              </button>
              {notesSaved && <span role="status" style={{ fontWeight: 700, color: "#5f6447" }}>Saved ✓</span>}
            </div>
            </>
          ) : (
            <p className="tsum-empty">{notes || "None added."}</p>
          )}
          <p className="tsum-notes-print">{notes || "None added."}</p>
        </Section>

        <p className="tsum-foot">
          Made with the Hatch & Bloom app from the details entered by the patient. It isn't a medical record, so please check anything important with the fertility clinic.
        </p>
      </div>
    </section>
  );
}
