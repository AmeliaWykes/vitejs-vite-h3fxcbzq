import { Icon } from "./Icon";
import { type CSSProperties } from "react";
import { addDays, COLLECTION_MATCH, IUI_MATCH, niceTime, readTestDate, todayKey, TRANSFER_MATCH } from "../lib/treatmentDates";
import { readTrigger } from "./TriggerCountdown";

/**
 * Small, practical nudges for the supporting partner on the big days:
 * trigger night, the day before and the day of each procedure, and test day.
 */

interface Prompt {
  icon: string;
  title: string;
  tips: string[];
  link?: { href: string; label: string };
}

interface Appt {
  date: string;
  time?: string;
  type: string;
}

function readAppointments(): Appt[] {
  try {
    const v = JSON.parse(localStorage.getItem("ivf-appointments") || "[]");
    return Array.isArray(v) ? v.filter((a) => a && typeof a.date === "string" && typeof a.type === "string") : [];
  } catch {
    return [];
  }
}

const at = (t?: string) => (t ? ` at ${niceTime(t)}` : "");

/** Every nudge that applies today, most pressing first. */
export function partnerPrompts(today = todayKey()): Prompt[] {
  const out: Prompt[] = [];
  const tomorrow = addDays(today, 1);
  const yesterday = addDays(today, -1);
  const appts = readAppointments();
  const on = (day: string, re: RegExp) => appts.find((a) => a.date === day && re.test(a.type));

  const trigger = readTrigger();
  if (trigger && trigger.date === today && !trigger.takenAt) {
    out.push({
      icon: "⏰",
      title: `Trigger injection tonight${at(trigger.time)}`,
      tips: ["Set an alarm on your phone too, as a back-up.", "Be there for it. It's a big moment.", "Check the pen or syringe is ready a little before."],
    });
  }

  const collectToday = on(today, COLLECTION_MATCH);
  const collectTomorrow = on(tomorrow, COLLECTION_MATCH);
  if (collectToday) {
    out.push({
      icon: "🥚",
      title: `Egg collection is today${at(collectToday.time)}`,
      tips: [
        "Be the calm one: keep track of times, paperwork and the bag.",
        "Afterwards, take charge of the rest of the day so they can just rest.",
        "Ask the nurse what to look out for at home tonight.",
      ],
      link: { href: "#/appointments/clinic-bag", label: "Clinic bag" },
    });
  } else if (collectTomorrow) {
    out.push({
      icon: "🥚",
      title: `Egg collection is tomorrow${at(collectTomorrow.time)}`,
      tips: [
        "Check the fasting time and when you need to leave.",
        "Pack the clinic bag together tonight.",
        "Sort out transport home, as they can't drive after sedation.",
        "Get the sofa ready: hot water bottle, snacks and blankets.",
      ],
      link: { href: "#/appointments/clinic-bag", label: "Clinic bag" },
    });
  }
  if (on(yesterday, COLLECTION_MATCH)) {
    out.push({
      icon: "🛋️",
      title: "The day after egg collection",
      tips: [
        "Keep the drinks coming. Lots of fluids help.",
        "Watch for bad pain, a swelling tummy or breathlessness, and call the clinic if so.",
        "The clinic may call with a fertilisation update. Be with them for it if you can.",
      ],
    });
  }

  const transferToday = on(today, TRANSFER_MATCH);
  const transferTomorrow = on(tomorrow, TRANSFER_MATCH);
  if (transferToday) {
    out.push({
      icon: "🤍",
      title: `It's transfer day${at(transferToday.time)}`,
      tips: ["Ask if you can have a photo of the embryo.", "Drive or sort transport, so you can head straight home.", "Plan a cosy evening in, with nothing to do but rest."],
      link: { href: "#/appointments/clinic-bag", label: "Clinic bag" },
    });
  } else if (transferTomorrow) {
    out.push({
      icon: "🤍",
      title: `Transfer is tomorrow${at(transferTomorrow.time)}`,
      tips: [
        "Check what time to arrive and how much to drink beforehand.",
        "Pack the RI Witness card and both your IDs.",
        "Plan something gentle for the evening.",
      ],
      link: { href: "#/appointments/clinic-bag", label: "Clinic bag" },
    });
  }

  const iuiToday = on(today, IUI_MATCH);
  const iuiTomorrow = on(tomorrow, IUI_MATCH);
  if (iuiToday) {
    out.push({ icon: "🤍", title: `IUI is today${at(iuiToday.time)}`, tips: ["Check where and when the sample is needed.", "Go together if you can.", "Plan a relaxed rest of the day."] });
  } else if (iuiTomorrow) {
    out.push({
      icon: "🤍",
      title: `IUI is tomorrow${at(iuiTomorrow.time)}`,
      tips: ["Follow the clinic's instructions on not ejaculating beforehand.", "Check where and when the sample is needed.", "Pack the clinic bag together."],
      link: { href: "#/appointments/clinic-bag", label: "Clinic bag" },
    });
  }

  const test = readTestDate();
  if (test === today) {
    out.push({
      icon: "🕊️",
      title: "It's test day",
      tips: ["Be together when you find out, if you can.", "There's no right way to feel, for either of you.", "Follow the plan you made together."],
    });
  } else if (test === tomorrow) {
    out.push({
      icon: "🕊️",
      title: "Test day is tomorrow",
      tips: ["Look at your test day plan together tonight.", "Clear tomorrow if you can.", "Whatever happens, just be there."],
    });
  }

  return out;
}

const card: CSSProperties = {
  marginTop: 14,
  borderRadius: 24,
  background: "linear-gradient(160deg, #f6e4e3 0%, #fffdf9 70%)",
  border: "1px solid rgba(154,85,96,0.18)",
  padding: 18,
  boxShadow: "0 10px 24px -22px rgba(51,41,31,0.5)",
};

/** `partnerView`: shown on the partner's own phone. Otherwise it's a preview of what they'll see. */
export default function PartnerPrompts({ partnerView = false, partnerName }: { partnerView?: boolean; partnerName?: string }) {
  const prompts = partnerPrompts();
  if (!prompts.length) return null;
  return (
    <section style={card} aria-labelledby="partner-prompts-title">
      <p id="partner-prompts-title" style={{ margin: 0, fontSize: 11.5, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: "#9a5560" }}>
        {partnerView ? "How you can help today" : `How ${partnerName || "your supporter"} can help today`}
      </p>
      {prompts.map((pr, i) => (
        <div key={pr.title} style={{ marginTop: i ? 16 : 8, paddingTop: i ? 14 : 0, borderTop: i ? "1px solid rgba(154,85,96,0.15)" : "none" }}>
          <h3 style={{ display: "flex", alignItems: "center", gap: 8, margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.2rem", color: "#33291f" }}>
            <span aria-hidden="true" style={{ color: "#a65d68", display: "inline-flex" }}><Icon name={pr.icon} size={20} /></span>
            {pr.title}
          </h3>
          <ul style={{ margin: "8px 0 0", padding: 0, listStyle: "none" }}>
            {pr.tips.map((t) => (
              <li key={t} style={{ display: "flex", gap: 10, padding: "4px 0", fontSize: 14.5, lineHeight: 1.5, color: "#4a3f33" }}>
                <span aria-hidden="true" style={{ flex: "0 0 6px", height: 6, marginTop: 8, borderRadius: "50%", background: "#c98fa0" }} />
                <span>{t}</span>
              </li>
            ))}
          </ul>
          {pr.link && (
            <a href={pr.link.href} style={{ display: "inline-block", marginTop: 6, fontSize: 14, fontWeight: 700, color: "#9a5560" }}>
              {pr.link.label} →
            </a>
          )}
        </div>
      ))}
      {!partnerView && <p style={{ margin: "12px 0 0", fontSize: 12.5, color: "#8a7a68" }}>If you've linked phones, they'll see this on theirs too.</p>}
    </section>
  );
}
