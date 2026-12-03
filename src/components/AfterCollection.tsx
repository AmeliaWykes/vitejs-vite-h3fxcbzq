import type { CSSProperties } from "react";
import ClinicContacts, { readContacts } from "./ClinicContacts";
import { COLLECTION_MATCH, daysBetween, niceDate, todayKey } from "../lib/treatmentDates";
import { readAppointments } from "./HomeAppointmentSummary";

/**
 * For the week after egg collection: what's normal, and the warning signs (including OHSS)
 * that mean calling the clinic straight away. Information only, not a diagnosis.
 */

const DAYS_SHOWN = 7;

export function recentCollection(today = todayKey()): string | null {
  const dates = readAppointments()
    .filter((a) => COLLECTION_MATCH.test(a.type) && /^\d{4}-\d{2}-\d{2}$/.test(a.date) && a.date <= today)
    .map((a) => a.date)
    .sort();
  const last = dates.pop();
  return last && daysBetween(last, today) <= DAYS_SHOWN ? last : null;
}

const S = {
  card: { borderRadius: 26, background: "linear-gradient(160deg, #fbeff0 0%, #fffdf9 60%)", border: "1px solid rgba(166,93,104,0.2)", padding: 20, boxShadow: "0 12px 28px -22px rgba(51,41,31,0.55)" } as CSSProperties,
  eyebrow: { margin: 0, fontSize: 12, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: "#8a4a55" } as CSSProperties,
  h2: { margin: "6px 0 0", fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.45rem", lineHeight: 1.2, color: "#33291f" } as CSSProperties,
  p: { margin: "6px 0 0", fontSize: 15, lineHeight: 1.55, color: "#4a3f33" } as CSSProperties,
  small: { margin: "8px 0 0", fontSize: 13, lineHeight: 1.5, color: "#6f6457" } as CSSProperties,
  ul: { margin: "0 0 12px", paddingLeft: 20, fontSize: 15, lineHeight: 1.55, color: "#4a3f33", listStyle: "disc" } as CSSProperties,
  summary: { cursor: "pointer", padding: "12px 0", fontSize: 15, fontWeight: 700, color: "#33291f", listStylePosition: "inside" } as CSSProperties,
  urgent: { marginTop: 14, padding: "12px 14px", borderRadius: 16, background: "#fffdf9", border: "1px solid rgba(166,93,104,0.25)" } as CSSProperties,
};

const PANEL: CSSProperties = {
  marginTop: 16,
  borderRadius: 20,
  background: "linear-gradient(160deg, #fbeff0 0%, #fffdf9 70%)",
  border: "1px solid rgba(166,93,104,0.2)",
  padding: 16,
};

/**
 * embedded: sits inside the journey card instead of being its own card.
 * folded: a single "still recovering" row, for when the two-week wait panel is already showing.
 */
export default function AfterCollection({
  partnerView = false,
  embedded = false,
  folded = false,
}: {
  partnerView?: boolean;
  embedded?: boolean;
  folded?: boolean;
}) {
  const today = todayKey();
  const collection = recentCollection(today);
  if (!collection) return null;
  const day = daysBetween(collection, today);
  const hasNumbers = readContacts().length > 0;

  const intro =
    day === 0
      ? partnerView
        ? "Today's a rest day. Cramping, bloating and tiredness are all normal. Keep them comfy, with a hot water bottle, snacks and plenty of fluids."
        : "Today's a rest day. Cramping, bloating and tiredness are all normal. Hot water bottle, sofa, plenty of fluids."
      : day <= 3
        ? "Feeling sore and bloated for a few days is normal. It should slowly get better, not worse."
        : "Most people feel much better by now. If you're feeling worse instead, call your clinic.";

  const warningList = (
    <ul style={{ ...S.ul, margin: "6px 0 0" }}>
      <li>Severe or worsening tummy pain or swelling</li>
      <li>Feeling sick or being sick, so you can't keep fluids down</li>
      <li>Peeing much less than usual, or very dark pee</li>
      <li>Shortness of breath</li>
      <li>Heavy bleeding (soaking a pad an hour)</li>
      <li>A temperature of 38°C or more, or feeling shivery and unwell</li>
      <li>Weight going up by more than 1kg (2lb) a day</li>
    </ul>
  );
  const ohss = (
    <p style={S.small}>
      Severe bloating, pain and peeing less can be signs of OHSS (ovarian hyperstimulation syndrome), when the ovaries over-react to the medication. It's treatable, and getting help early matters.
    </p>
  );
  const nhs = (
    <p style={{ ...S.small, fontWeight: 700, color: "#4a3f33" }}>
      If you can't reach your clinic, call NHS 111. If you're struggling to breathe, have chest pain or feel very unwell, call 999.
    </p>
  );

  if (folded) {
    return (
      <details style={{ ...PANEL, padding: "0 16px" }}>
        <summary style={{ ...S.summary, color: "#8a4a55" }}>Still recovering from egg collection · Day {day}</summary>
        <p style={{ ...S.p, marginTop: 0 }}>{intro}</p>
        <p style={{ margin: "12px 0 0", fontSize: 15, fontWeight: 800, color: "#8a4a55" }}>Call your clinic straight away if {partnerView ? "they have" : "you have"}:</p>
        {warningList}
        {ohss}
        {hasNumbers && (
          <div style={{ marginTop: 10 }}>
            <ClinicContacts compact />
          </div>
        )}
        <div style={{ paddingBottom: 14 }}>{nhs}</div>
      </details>
    );
  }

  if (embedded) {
    return (
      <section style={PANEL} aria-labelledby="after-collection-title">
        <p style={S.eyebrow}>After egg collection · Day {day}</p>
        <h3 id="after-collection-title" style={{ ...S.h2, fontSize: "1.3rem" }}>{day === 0 ? "Rest and recover" : "How are you feeling?"}</h3>
        <p style={S.p}>{intro}</p>
        <div style={{ ...S.urgent, padding: "4px 14px" }}>
          <details open={day <= 1}>
            <summary style={{ ...S.summary, color: "#8a4a55" }}>When to call your clinic straight away</summary>
            {warningList}
            {ohss}
            {hasNumbers && (
              <div style={{ marginTop: 10 }}>
                <ClinicContacts compact />
              </div>
            )}
            <div style={{ paddingBottom: 12 }}>{nhs}</div>
          </details>
        </div>
        <div style={{ marginTop: 4 }}>
          <details>
            <summary style={S.summary}>What's normal, and what helps</summary>
            <ul style={S.ul}>
              <li>Cramping like period pain, for a day or two</li>
              <li>Mild bloating, a little spotting, tiredness</li>
              <li>Rest today, then gentle walking if you feel up to it</li>
              <li>Drink plenty, little and often, plus salty snacks or soup</li>
              <li>Paracetamol for pain, unless your clinic said otherwise. Avoid ibuprofen</li>
              <li>No driving or alcohol for 24 hours after sedation</li>
            </ul>
          </details>
        </div>
      </section>
    );
  }

  return (
    <section style={S.card} aria-labelledby="after-collection-title">
      <p style={S.eyebrow}>After egg collection · Day {day}</p>
      <h2 id="after-collection-title" style={S.h2}>{day === 0 ? "Rest and recover" : "How are you feeling?"}</h2>
      <p style={S.p}>{intro}</p>

      <div style={S.urgent}>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#8a4a55" }}>Call your clinic straight away if {partnerView ? "they have" : "you have"}:</p>
        <ul style={{ ...S.ul, margin: "6px 0 0" }}>
          <li>Severe or worsening tummy pain or swelling</li>
          <li>Feeling sick or being sick, so you can't keep fluids down</li>
          <li>Peeing much less than usual, or very dark pee</li>
          <li>Shortness of breath</li>
          <li>Heavy bleeding (soaking a pad an hour)</li>
          <li>A temperature of 38°C or more, or feeling shivery and unwell</li>
          <li>Weight going up by more than 1kg (2lb) a day</li>
        </ul>
        <p style={S.small}>
          Severe bloating, pain and peeing less can be signs of OHSS (ovarian hyperstimulation syndrome), when the ovaries over-react to the medication. It's treatable, and getting help early matters.
        </p>
        {hasNumbers && (
          <div style={{ marginTop: 10 }}>
            <ClinicContacts compact />
          </div>
        )}
        <p style={{ ...S.small, fontWeight: 700, color: "#4a3f33" }}>
          If you can't reach your clinic, call NHS 111. If you're struggling to breathe, have chest pain or feel very unwell, call 999.
        </p>
      </div>

      <div style={{ marginTop: 6 }}>
        <details>
          <summary style={S.summary}>What's normal</summary>
          <ul style={S.ul}>
            <li>Cramping like period pain, for a day or two</li>
            <li>Mild bloating and feeling full</li>
            <li>A little spotting or light bleeding</li>
            <li>Tiredness, especially on the day</li>
            <li>Feeling a bit constipated</li>
          </ul>
        </details>
        <details style={{ borderTop: "1px solid rgba(166,93,104,0.15)" }}>
          <summary style={S.summary}>Things that help</summary>
          <ul style={S.ul}>
            <li>Rest today. Gentle walking from tomorrow, if you feel up to it</li>
            <li>Drink plenty, little and often, plus salty snacks or soup</li>
            <li>Paracetamol for pain, unless your clinic said otherwise. Avoid ibuprofen</li>
            <li>A hot water bottle on your tummy (not too hot)</li>
            <li>No driving or alcohol for 24 hours after sedation</li>
          </ul>
        </details>
      </div>
      <p style={S.small}>Egg collection was {niceDate(collection)}. Always follow your clinic's own advice.</p>
    </section>
  );
}
