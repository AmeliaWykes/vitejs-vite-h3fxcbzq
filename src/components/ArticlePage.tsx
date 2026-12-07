import { BackIcon } from "./PageBack";
import { Icon } from "./Icon";
import { DateField } from "./Pickers";
import { useEffect, useState } from "react";
import TalkingGames from "./TalkingGames";
import { communityArticles, getReadingMinutes, type Article } from "../data/communityArticles";
import { MESSAGE_GROUPS, READ_NEXT } from "../data/familyMessages";
import { markRead, savedArticles, toggleSaved } from "../lib/articleShelf";
import { COUPLE_ONLY_ARTICLES, useJourney } from "../lib/journey";
import HomeMoodCheckin from "../components/HomeMoodCheckin";
import DailyAffirmation from "../components/DailyAffirmation";
import CalmCorner from "../components/CalmCorner";


interface ArticlePageProps {
  article: Article;
  onBack: () => void;
  onOpenArticle?: (id: string) => void;
}





function getTodayKey(): string {
  // Local date (not UTC), so the checklist resets at midnight, not 1am in summer.
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Each day's ticks are kept under their own key; tidy away the older ones. */
function clearOldChecklists() {
  try {
    const keep = `injection-checklist-${getTodayKey()}`;
    for (let i = localStorage.length - 1; i >= 0; i -= 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith("injection-checklist-") && k !== keep) localStorage.removeItem(k);
    }
  } catch {
    /* ignore */
  }
}

function loadChecklistState(): Record<string, boolean> {
  clearOldChecklists();
  try {
    const raw = localStorage.getItem(`injection-checklist-${getTodayKey()}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveChecklistState(state: Record<string, boolean>) {
  try {
    localStorage.setItem(
      `injection-checklist-${getTodayKey()}`,
      JSON.stringify(state)
    );
  } catch {
    // ignore storage errors
  }
}

function InjectionChecklist({ items }: { items: string[] }) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setChecked(loadChecklistState());
  }, []);

  const toggleItem = (item: string) => {
    setChecked((prev) => {
      const next = { ...prev, [item]: !prev[item] };
      saveChecklistState(next);
      return next;
    });
  };

  const completedCount = items.filter((item) => checked[item]).length;
  const total = items.length;
  const allDone = completedCount === total;

  return (
    <div style={{ marginTop: 4 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <div aria-hidden="true" style={{ flex: 1, height: 6, borderRadius: 999, background: "#f3e7da", overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${(completedCount / total) * 100}%`, background: "#7d815d", borderRadius: 999, transition: "width 0.3s ease" }} />
        </div>
        <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#766858", whiteSpace: "nowrap" }}>
          {completedCount} of {total}
        </span>
      </div>

      <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {items.map((item, i) => {
          const isChecked = !!checked[item];
          // Split the steps into three easy chunks.
          const phase = i === 0 ? "Get ready" : i === 3 ? "Inject" : i === items.length - 2 ? "Afterwards" : "";
          return (
            <li key={item} style={{ borderTop: i === 0 || phase ? "none" : "1px solid rgba(125,129,93,0.14)" }}>
              {phase && (
                <p style={{ margin: i === 0 ? "6px 0 2px" : "16px 0 2px", fontSize: "0.72rem", fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: "#9f6d47" }}>
                  {phase}
                </p>
              )}
              <button
                type="button"
                onClick={() => toggleItem(item)}
                aria-pressed={isChecked}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 12,
                  width: "100%",
                  padding: "11px 0",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  textAlign: "left",
                  fontFamily: SANS,
                  fontSize: "0.97rem",
                  lineHeight: 1.5,
                  color: isChecked ? "#a09382" : "#4a3f33",
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    flex: "0 0 26px",
                    height: 26,
                    borderRadius: "50%",
                    display: "grid",
                    placeItems: "center",
                    background: isChecked ? "#7d815d" : "#f3e7da",
                    color: isChecked ? "#fff" : "#9f6d47",
                    fontSize: "0.78rem",
                    fontWeight: 700,
                  }}
                >
                  {isChecked ? "✓" : i + 1}
                </span>
                <span style={{ paddingTop: 2, textDecoration: isChecked ? "line-through" : "none" }}>{item}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 10 }}>
        <span style={{ fontSize: "0.88rem", fontWeight: 700, color: allDone ? "#5f6544" : "#a09382" }}>
          {allDone ? "All done. Well done you." : ""}
        </span>
        {completedCount > 0 && (
          <button
            type="button"
            onClick={() => {
              setChecked({});
              saveChecklistState({});
            }}
            style={{ border: "none", background: "none", padding: 0, fontFamily: SANS, fontSize: "0.82rem", fontWeight: 700, color: "#9f6d47", cursor: "pointer" }}
          >
            Start again
          </button>
        )}
      </div>
    </div>
  );
}


/** Injection how-to videos made by UK fertility clinics, so the medicines and terms match UK treatment. */
const UK_VIDEO_LIBRARIES: { name: string; where: string; covers: string; url: string }[] = [
  {
    name: "Coventry & Warwickshire",
    where: "NHS fertility clinic",
    covers: "Gonal-f, Ovitrelle and more",
    url: "https://www.uhcw.nhs.uk/ivf/injection-instruction-videos/",
  },
  {
    name: "Hewitt Fertility Centre",
    where: "NHS, Liverpool Women's Hospital",
    covers: "Gonal-f, Cetrotide, Ovitrelle and more",
    url: "https://thehewittfertilitycentre.org.uk/patient-information-leaflets-and-videos/video-guidance-how-to-take-your-drugs",
  },
  {
    name: "CARE Fertility",
    where: "UK clinic group",
    covers: "Step-by-step guides for each medicine",
    url: "https://carefertility.com/support/injection-teach",
  },
  {
    name: "London Women's Clinic",
    where: "UK clinic group",
    covers: "Bemfola, buserelin, Cetrotide, Fyremadel and more",
    url: "https://www.londonwomensclinic.com/about/video-faqs/",
  },
];

function VideoLibrary() {
  return (
    <div style={{ margin: "8px 0 26px" }}>
      <div style={{ fontFamily: DISPLAY, fontSize: "1.3rem", fontWeight: 600, color: "#33291f", marginBottom: 4 }}>
        Watch how it's done
      </div>
      <p style={{ margin: "0 0 12px", fontSize: "0.85rem", lineHeight: 1.5, color: "#766858" }}>
        Videos from UK clinics. Pick your medicine on their page.
      </p>
      <div style={{ borderRadius: 20, background: "#fffdf8", border: "1px solid rgba(98, 61, 32, 0.12)", boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)", overflow: "hidden" }}>
        {UK_VIDEO_LIBRARIES.map((v, i) => (
          <a
            key={v.url}
            href={v.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${v.name}, ${v.where}. Opens in a new tab`}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "13px 14px",
              borderTop: i === 0 ? "none" : "1px solid rgba(98, 61, 32, 0.08)",
              textDecoration: "none",
              color: "#33291f",
            }}
          >
            <span aria-hidden="true" style={{ flex: "none", width: 34, height: 34, borderRadius: 10, display: "grid", placeItems: "center", background: "#fbeff0", color: "#a65d68" }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5L8 5.5Z" /></svg>
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontWeight: 800, fontSize: "0.93rem" }}>{v.name}</span>
              <span style={{ display: "block", fontSize: "0.8rem", color: "#8a7a68" }}>{v.where}</span>
            </span>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9a8f80" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
              <path d="M7 17 17 7M9 7h8v8" />
            </svg>
          </a>
        ))}
      </div>

    </div>
  );
}
// --- Two-Week Wait: Test Date Countdown ---
function loadTestDate(): string {
  try {
    return localStorage.getItem("ivf-test-date") || "";
  } catch {
    return "";
  }
}

function saveTestDate(date: string) {
  try {
    if (date) {
      localStorage.setItem("ivf-test-date", date);
    } else {
      localStorage.removeItem("ivf-test-date");
    }
  } catch {
    // ignore storage errors
  }
}

function getDaysUntil(dateStr: string): number | null {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function TestDateCountdown() {
  const [testDate, setTestDate] = useState(loadTestDate());
  const [isEditing, setIsEditing] = useState(!loadTestDate());
  const [draftDate, setDraftDate] = useState(testDate);
  const daysUntil = getDaysUntil(testDate);

  const containerStyle: React.CSSProperties = {
    background: "#fdfbf6",
    border: "1px solid #e4dac8",
    borderRadius: "16px",
    padding: "18px 20px",
    margin: "0 0 28px",
    textAlign: "center",
    boxShadow: "0 2px 10px rgba(74, 90, 67, 0.08)",
  };

  if (isEditing) {
    return (
      <div style={containerStyle}>
        <p style={{ margin: "0 0 10px", fontWeight: 600, color: "#3f3a30" }}>
          When is your test day?
        </p>
        <p style={{ margin: "0 0 14px", fontSize: "0.9rem", color: "#6b6354" }}>
          This stays private, saved only on your device.
        </p>
        <div style={{ marginBottom: 12 }}>
          <DateField value={draftDate} onChange={setDraftDate} label="Test date" quick={["nextWeek"]} />
        </div>
        <button
          onClick={() => {
            setTestDate(draftDate);
            saveTestDate(draftDate);
            setIsEditing(false);
          }}
          disabled={!draftDate}
          style={{
            padding: "8px 18px",
            borderRadius: "999px",
            border: "none",
            background: "#D4A857",
            color: "#fff",
            fontWeight: 600,
            cursor: draftDate ? "pointer" : "not-allowed",
            opacity: draftDate ? 1 : 0.6,
          }}
        >
          Save
        </button>
      </div>
    );
  }

  let message = "";
  if (daysUntil !== null) {
    if (daysUntil > 1) message = `${daysUntil} days to go. Be gentle with yourself today.`;
    else if (daysUntil === 1) message = "1 day to go. You're almost there.";
    else if (daysUntil === 0) message = "Today's the day. However it goes, you've carried so much to get here.";
    else message = "However this wait has unfolded, you've shown real strength.";
  }

  return (
    <div style={containerStyle}>
      <p style={{ margin: "0 0 6px", fontSize: "1.1rem", fontWeight: 600, color: "#3f3a30" }}>
        {message}
      </p>
      <div style={{ marginTop: "10px" }}>
        <button
          onClick={() => { setDraftDate(testDate); setIsEditing(true); }}
          style={{ background: "none", border: "none", color: "#9a8c6d", fontSize: "0.82rem", textDecoration: "underline", cursor: "pointer", marginRight: "16px" }}
        >
          Change date
        </button>
        <button
          onClick={() => { setTestDate(""); saveTestDate(""); setDraftDate(""); setIsEditing(true); }}
          style={{ background: "none", border: "none", color: "#9a8c6d", fontSize: "0.82rem", textDecoration: "underline", cursor: "pointer" }}
        >
          Clear
        </button>
      </div>
    </div>
  );
}

// --- Two-Week Wait: Self-Care Checklist ---
const TWW_CHECKLIST_ITEMS = [
  "Make your favourite cup of tea, slowly",
  "Start a new TV series",
  "Take a short walk, get some fresh air",
  "Catch up with friends if you feel up to it",
  "Let yourself cry if it comes — then let it pass",
  "Put your phone down for an hour, limit social media",
  "Buy yourself something you've been thinking about for a while",
  "Say no to something you don't have energy for",
  "Start a book you can lose yourself in",
  "Start a new hobby, just to pass the time gently"
];

const HELPFUL_RESOURCES = [
  {
    name: "Fertility Network UK",
    description: "Peer support & a helpline for anyone going through fertility treatment",
    url: "https://fertilitynetworkuk.org",
  },
  {
    name: "Fertility Friends",
    description: "A community forum with threads just for the two-week wait",
    url: "https://www.fertilityfriends.co.uk",
  },
  {
    name: "HFEA",
    description: "The UK's fertility regulator — clear, plain-English treatment info",
    url: "https://www.hfea.gov.uk",
  },
  {
    name: "Mind",
    description: "Support for anxiety and low mood during stressful waiting periods",
    url: "https://www.mind.org.uk",
  },
  {
    name: "Tommy's",
    description: "Support around pregnancy, loss, and emotional wellbeing",
    url: "https://www.tommys.org",
  },
];

function HelpfulResources() {
  return (
    <div
      style={{
        background: "#fffaf7",
        border: "1px solid #f3e1da",
        borderRadius: "20px",
        padding: "24px 22px",
        marginBottom: "22px",
        boxShadow: "0 6px 20px rgba(168, 71, 90, 0.08)",
      }}
    >
      <h2
        style={{
          fontSize: "1.15rem",
          color: "#8c5363",
          marginBottom: "6px",
          display: "flex",
          alignItems: "center",
          gap: "10px",
          fontWeight: 600,
        }}
      >
        <span style={{ color: "#c98fa0" }}><Icon name="sparkle" size={16} /></span>
        A Few Places That Might Help
      </h2>

      <p
        style={{
          fontSize: "0.9rem",
          color: "#8c7278",
          fontStyle: "italic",
          marginBottom: "16px",
        }}
      >
        No pressure to visit any of these — just here if you want them.
      </p>

      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        {HELPFUL_RESOURCES.map((r) => (
          <a
            key={r.name}
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "block",
              padding: "12px 0",
              borderBottom: "1px solid #f3dde3",
              textDecoration: "none",
            }}
          >
            <div
              style={{
                fontSize: "0.95rem",
                color: "#a8475a",
                fontWeight: 600,
                marginBottom: "2px",
              }}
            >
              {r.name} ↗
            </div>
            <div style={{ fontSize: "0.85rem", color: "#6b5a5f", lineHeight: 1.5 }}>
              {r.description}
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

function TwwChecklist() {
  const storageKey = `tww-checklist-${getTodayKey()}`;
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const toggle = (item: string) => {
    const next = { ...checked, [item]: !checked[item] };
    setChecked(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const completedCount = TWW_CHECKLIST_ITEMS.filter((i) => checked[i]).length;
  const total = TWW_CHECKLIST_ITEMS.length;
  const allDone = completedCount === total;

  return (
    <div style={{ marginTop: "18px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          marginBottom: "10px",
        }}
      >
        <span style={{ fontSize: "0.8rem", color: "#8c5363", fontStyle: "italic" }}>
          {completedCount} of {total}
        </span>
      </div>

      <div
        style={{
          height: "5px",
          borderRadius: "999px",
          background: "#f3dde3",
          overflow: "hidden",
          marginBottom: "16px",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${(completedCount / total) * 100}%`,
            background: "linear-gradient(90deg, #c98fa0, #a8475a)",
            transition: "width 0.3s ease",
          }}
        />
      </div>

      <div style={{ display: "flex", flexDirection: "column" }}>
        {TWW_CHECKLIST_ITEMS.map((item) => {
          const isChecked = !!checked[item];
          return (
            <button
              key={item}
              onClick={() => toggle(item)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                background: "none",
                border: "none",
                padding: "10px 0",
                borderBottom: "1px solid #f3dde3",
                cursor: "pointer",
                textAlign: "left",
                width: "100%",
                fontFamily: "'DM Sans', ui-sans-serif, system-ui, sans-serif",
              }}
            >
              <span
                style={{
                  flexShrink: 0,
                  width: "22px",
                  height: "22px",
                  borderRadius: "50%",
                  border: isChecked ? "none" : "2px solid #d9a9b5",
                  background: isChecked
                    ? "linear-gradient(135deg, #c98fa0, #a8475a)"
                    : "transparent",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#fff",
                  fontSize: "0.7rem",
                }}
              >
                {isChecked ? <Icon name="heart" size={11} stroke={2.6} color="inherit" /> : ""}
              </span>
              <span
                style={{
                  fontSize: "0.93rem",
                  color: isChecked ? "#b89aa3" : "#5c4650",
                  fontStyle: isChecked ? "italic" : "normal",
                  textDecoration: isChecked ? "line-through" : "none",
                }}
              >
                {item}
              </span>
            </button>
          );
        })}
      </div>

      {allDone && (
        <div
          style={{
            marginTop: "16px",
            textAlign: "center",
            fontSize: "0.85rem",
            color: "#a8475a",
            fontStyle: "italic",
          }}
        >
          However today went, you showed up for yourself
        </div>
      )}
    </div>
  );
}

const DISPLAY = "'DM Serif Text', Georgia, serif";
const SANS = "'DM Sans', ui-sans-serif, system-ui, sans-serif";

interface ArticleTheme {
  accent: string;
  accentSoft: string;
  heading: string;
  body: string;
  muted: string;
  heroFallback: string;
  cardBorder: string;
}

const DEFAULT_THEME: ArticleTheme = {
  accent: "#9f6d47",
  accentSoft: "#f3e7da",
  heading: "#33291f",
  body: "#4a3f33",
  muted: "#766858",
  heroFallback: "linear-gradient(135deg, #a4a883 0%, #7d815d 100%)",
  cardBorder: "rgba(125,129,93,0.16)",
};

const TWW_THEME: ArticleTheme = {
  accent: "#a8566b",
  accentSoft: "#f8e6ea",
  heading: "#4d3540",
  body: "#5c4a50",
  muted: "#8c7278",
  heroFallback: "linear-gradient(135deg, #e3b9c3 0%, #b9788a 100%)",
  cardBorder: "rgba(168,86,107,0.16)",
};


const CLINIC_TICKS_KEY = "ivf-clinic-questions-asked";
const CLINIC_OWN_KEY = "ivf-clinic-questions-own";

function readStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeStringArray(key: string, value: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: changes just won't be remembered */
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function CopyButton({ text, accent }: { text: string; accent: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <button
      type="button"
      onClick={async () => {
        const ok = await copyText(text);
        setState(ok ? "copied" : "failed");
        window.setTimeout(() => setState("idle"), 1800);
      }}
      aria-label={`Copy: ${text}`}
      style={{
        flex: "0 0 auto",
        alignSelf: "center",
        padding: "5px 11px",
        borderRadius: 999,
        border: `1px solid ${accent}40`,
        background: "#fffdf9",
        color: accent,
        fontFamily: SANS,
        fontSize: "0.78rem",
        fontWeight: 700,
        cursor: "pointer",
        whiteSpace: "nowrap",
      }}
    >
      {state === "copied" ? "Copied ✓" : state === "failed" ? "Couldn't copy" : "Copy"}
    </button>
  );
}

function ShareListButton({ title, items }: { title: string; items: string[] }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const text = `${title}\n\n${items.map((i) => `• ${i}`).join("\n")}`;
  return (
    <button
      type="button"
      onClick={async () => {
        const nav = navigator as Navigator & { share?: (d: { title?: string; text?: string }) => Promise<void> };
        if (nav.share) {
          try {
            await nav.share({ title, text });
            return;
          } catch {
            /* cancelled or unavailable: fall back to copying */
          }
        }
        const ok = await copyText(text);
        setState(ok ? "copied" : "failed");
        window.setTimeout(() => setState("idle"), 2000);
      }}
      style={{
        marginTop: 12,
        padding: "11px 18px",
        borderRadius: 999,
        border: "none",
        background: "#33291f",
        color: "#fbf8f2",
        fontFamily: SANS,
        fontSize: "0.92rem",
        fontWeight: 700,
        cursor: "pointer",
      }}
    >
      {state === "copied" ? "Copied, ready to paste ✓" : state === "failed" ? "Couldn't copy" : "Share this list"}
    </button>
  );
}

function MessageLibrary({ accent, soft, border }: { accent: string; soft: string; border: string }) {
  const [group, setGroup] = useState(MESSAGE_GROUPS[0].id);
  const [flash, setFlash] = useState<string | null>(null);
  const current = MESSAGE_GROUPS.find((g) => g.id === group) ?? MESSAGE_GROUPS[0];
  const send = async (text: string) => {
    const nav = navigator as Navigator & { share?: (d: { text?: string }) => Promise<void> };
    if (nav.share) {
      try {
        await nav.share({ text });
        return;
      } catch {
        /* cancelled: fall back to copying */
      }
    }
    const ok = await copyText(text);
    setFlash(ok ? text : null);
    if (ok) window.setTimeout(() => setFlash(null), 1800);
  };
  return (
    <div style={{ marginTop: 12 }}>
      <div role="tablist" aria-label="Message topics" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
        {MESSAGE_GROUPS.map((g) => {
          const on = g.id === group;
          return (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setGroup(g.id)}
              style={{ padding: "7px 12px", borderRadius: 999, border: `1px solid ${on ? accent : border}`, background: on ? accent : "#fffdf9", color: on ? "#fff" : "#4a3f33", fontFamily: SANS, fontSize: "0.82rem", fontWeight: 700, cursor: "pointer" }}
            >
              {g.label}
            </button>
          );
        })}
      </div>
      <ul role="tabpanel" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 10 }}>
        {current.messages.map((m) => (
          <li key={m} style={{ padding: "12px 14px", borderRadius: 16, background: soft, border: `1px solid ${border}` }}>
            <p style={{ margin: "0 0 10px", fontSize: "0.95rem", lineHeight: 1.55, color: "#33291f" }}>{m}</p>
            <div style={{ display: "flex", gap: 8 }}>
              <CopyButton text={m} accent={accent} />
              <button
                type="button"
                onClick={() => void send(m)}
                style={{ padding: "5px 11px", borderRadius: 999, border: "none", background: accent, color: "#fff", fontFamily: SANS, fontSize: "0.78rem", fontWeight: 700, cursor: "pointer" }}
              >
                {flash === m ? "Copied ✓" : "Send"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReadNext({ ids, onOpen, t }: { ids: string[]; onOpen: (id: string) => void; t: ArticleTheme }) {
  const items = ids.map((id) => communityArticles.find((a) => a.id === id)).filter((a): a is Article => Boolean(a));
  if (!items.length) return null;
  return (
    <section aria-labelledby="read-next" style={{ marginTop: 26 }}>
      <h2 id="read-next" style={{ margin: "0 0 10px", fontFamily: DISPLAY, fontSize: "1.25rem", fontWeight: 600, color: t.heading }}>Read next</h2>
      <div style={{ display: "grid", gap: 10 }}>
        {items.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => onOpen(a.id)}
            style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: 10, borderRadius: 20, border: `1px solid ${t.cardBorder}`, background: "rgba(255,255,255,0.7)", textAlign: "left", cursor: "pointer", fontFamily: SANS }}
          >
            <img src={a.image} alt="" style={{ flex: "0 0 64px", width: 64, height: 64, borderRadius: 14, objectFit: "cover", background: t.accentSoft }} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontFamily: DISPLAY, fontSize: "1.02rem", color: t.heading }}>{a.title}</span>
              <span style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", fontSize: "0.84rem", lineHeight: 1.4, color: t.muted }}>{a.subtitle}</span>
              <span style={{ display: "block", marginTop: 2, fontSize: "0.76rem", fontWeight: 700, color: t.accent }}>{getReadingMinutes(a)} min read</span>
            </span>
            <span aria-hidden="true" style={{ color: t.accent, fontSize: "1.3rem" }}>›</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function OwnQuestions({ accent, soft, border }: { accent: string; soft: string; border: string }) {
  const [own, setOwn] = useState<string[]>(() => readStringArray(CLINIC_OWN_KEY));
  const [draft, setDraft] = useState("");
  const save = (next: string[]) => {
    setOwn(next);
    writeStringArray(CLINIC_OWN_KEY, next);
  };
  const add = () => {
    const q = draft.trim();
    if (!q) return;
    save([...own, q]);
    setDraft("");
  };
  return (
    <section
      style={{
        background: "rgba(255,255,255,0.7)",
        border: `1px solid ${border}`,
        borderRadius: 24,
        padding: "22px 20px",
        marginBottom: 18,
        boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
      }}
    >
      <h2 style={{ fontFamily: DISPLAY, fontSize: "1.3rem", fontWeight: 600, margin: "0 0 6px", color: "#33291f" }}>Your own questions</h2>
      <p style={{ margin: "0 0 12px", fontSize: "0.92rem", lineHeight: 1.6, color: "#766858" }}>
        Jot down anything else on your mind before your appointment.
      </p>
      {own.length > 0 && (
        <ul style={{ listStyle: "none", margin: "0 0 12px", padding: 0 }}>
          {own.map((q, i) => (
            <li key={`${q}-${i}`} style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "10px 0", borderTop: i === 0 ? "none" : `1px solid ${border}` }}>
              <span aria-hidden="true" style={{ flex: "0 0 8px", height: 8, borderRadius: "50%", background: accent, marginTop: 9 }} />
              <span style={{ flex: 1, fontSize: "0.98rem", lineHeight: 1.6, color: "#4a3f33" }}>{q}</span>
              <button
                type="button"
                onClick={() => save(own.filter((_, j) => j !== i))}
                aria-label={`Remove: ${q}`}
                style={{ border: "none", background: "none", color: "#776a5a", cursor: "pointer", fontSize: "0.9rem", padding: 4 }}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") add();
          }}
          placeholder="Type a question…"
          aria-label="Add your own question"
          style={{
            flex: 1,
            minWidth: 0,
            padding: "11px 14px",
            borderRadius: 14,
            border: `1px solid ${border}`,
            background: soft,
            fontFamily: SANS,
            fontSize: "0.98rem",
            color: "#33291f",
          }}
        />
        <button
          type="button"
          onClick={add}
          disabled={!draft.trim()}
          style={{
            padding: "0 18px",
            borderRadius: 999,
            border: "none",
            background: "#33291f",
            color: "#fbf8f2",
            fontFamily: SANS,
            fontWeight: 700,
            cursor: "pointer",
            opacity: draft.trim() ? 1 : 0.5,
          }}
        >
          Add
        </button>
      </div>
    </section>
  );
}

/** "Try:" and "Avoid:" get a small label, and "old → new" thought swaps show as two lines. */
function richItem(item: string, accent: string) {
  const tag = /^(Try|Avoid): (.*)$/.exec(item);
  if (tag) {
    const good = tag[1] === "Try";
    return (
      <>
        <span style={{ display: "inline-block", marginRight: 8, padding: "1px 8px", borderRadius: 999, background: good ? "#eef0e3" : "#fbeceb", color: good ? "#5f6544" : "#a3403a", fontSize: "0.72rem", fontWeight: 800, letterSpacing: "0.04em", textTransform: "uppercase", verticalAlign: "1px" }}>
          {tag[1]}
        </span>
        {tag[2]}
      </>
    );
  }
  const swap = item.split(" → ");
  if (swap.length === 2) {
    return (
      <>
        <span style={{ display: "block", color: "#8a7d6d", textDecoration: "line-through", textDecorationColor: "rgba(138,125,109,0.5)" }}>{swap[0]}</span>
        <span style={{ display: "block", marginTop: 4, fontWeight: 600, color: accent }}>{swap[1]}</span>
      </>
    );
  }
  return item;
}

const PLEDGES = [
  "Ask how they're feeling, and really listen",
  "Cook a meal or bring a treat",
  "Help with an injection, or keep them company",
  "Go to an appointment, or offer a lift",
  "Take one chore off their list",
  "Plan something fun that has nothing to do with IVF",
  "Send a kind message on a hard day",
  "Check in with yourself, and do something for you",
];

function mondayKey() {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** A weekly list of small ways to help, ticked off on this phone. Resets each Monday. */
const CLOSENESS_IDEAS = [
  "Have a long bath or shower together, no phones.",
  "Give each other a ten-minute hand or foot massage.",
  "Go to bed early just to talk, with a no-treatment-talk rule.",
  "Recreate your first date, or somewhere you went early on.",
  "Hold hands on a walk somewhere new.",
  "Cook something together and eat it by candlelight.",
  "Write each other a short note about something you love about them.",
  "Have a lazy morning in bed with breakfast.",
  "Slow dance in the kitchen to a song that means something to you.",
  "Watch a film under one blanket, properly cuddled up.",
  "Book a night away, or a night in with the house to yourselves.",
  "Take turns choosing a date night this month.",
  "Look through old photos together.",
  "Kiss for longer than you usually would, with no pressure for more.",
  "Brush each other's hair, or give a slow scalp massage.",
  "Read to each other in bed, a chapter each.",
  "Have a picnic, even if it's on the living room floor.",
  "Make a playlist of songs from your relationship and listen together.",
  "Spend twenty minutes lying together without talking, just breathing.",
  "Swap three things you're grateful for about each other.",
  "Go stargazing, or just sit outside together after dark.",
  "Plan a little trip for after treatment, just the two of you.",
  "Do a puzzle or play a board game with snacks and no screens.",
  "Leave a sweet message somewhere they'll find it later.",
  "Take a photo together, just because.",
  "Rub moisturiser into each other's hands, feet or back.",
  "Ask each other a question you've never asked before.",
  "Share your favourite memory of the two of you.",
  "Try a new café or restaurant neither of you has been to.",
  "Make breakfast in bed for them, or for each other.",
  "Go for a drive with the windows down and your favourite music on.",
  "Spoon on the sofa for a whole episode of something.",
  "Write down five reasons you'd choose them all over again.",
  "Take a class together, like pottery, dancing or cooking.",
  "Light some candles and have an early night with phones in another room.",
  "Have a long hug, at least twenty seconds. It really does help you relax.",
  "Go back to a place that's special to you both.",
  "Tell them something they did recently that made you feel loved.",
  "Plan a cosy night in where nobody mentions the clinic.",
  "Have a bubble bath with music and something nice to drink.",
  "Watch the sunrise or sunset together somewhere quiet.",
  "Share a dessert, with two spoons.",
  "Fall asleep holding hands.",
  "Talk about what makes you each feel close right now. It may have changed, and that's okay.",
];

function ClosenessIdea({ accent, soft, border }: { accent: string; soft: string; border: string }) {
  const [i, setI] = useState(() => Math.floor(Math.random() * CLOSENESS_IDEAS.length));
  return (
    <div style={{ marginTop: 12, padding: "16px 16px 14px", borderRadius: 18, background: soft, border: `1px solid ${border}` }}>
      <p aria-live="polite" style={{ margin: "0 0 12px", fontFamily: DISPLAY, fontSize: "1.12rem", lineHeight: 1.4, color: "#33291f" }}>
        {CLOSENESS_IDEAS[i]}
      </p>
      <button
        type="button"
        onClick={() => setI((n) => (n + 1 + Math.floor(Math.random() * (CLOSENESS_IDEAS.length - 1))) % CLOSENESS_IDEAS.length)}
        style={{ padding: "9px 16px", borderRadius: 999, border: "none", background: accent, color: "#fff", fontFamily: SANS, fontSize: "0.88rem", fontWeight: 700, cursor: "pointer" }}
      >
        Another idea
      </button>
    </div>
  );
}

function WeekPledges({ accent, soft, border }: { accent: string; soft: string; border: string }) {
  const key = `support-pledges-${mondayKey()}`;
  const [done, setDone] = useState<string[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  });
  const toggle = (item: string) => {
    const next = done.includes(item) ? done.filter((x) => x !== item) : [...done, item];
    setDone(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };
  return (
    <div style={{ marginTop: 12 }}>
      <p style={{ margin: "0 0 8px", fontSize: "0.82rem", fontWeight: 700, color: accent }}>
        {done.length} of {PLEDGES.length} this week{done.length >= 3 ? " · lovely work" : ""}
      </p>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
        {PLEDGES.map((item) => {
          const on = done.includes(item);
          return (
            <li key={item}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(item)}
                style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "11px 12px", borderRadius: 14, border: `1px solid ${border}`, background: on ? soft : "#fffdf9", textAlign: "left", cursor: "pointer", fontFamily: SANS, fontSize: "0.94rem", lineHeight: 1.45, color: "#33291f" }}
              >
                <span aria-hidden="true" style={{ flex: "0 0 24px", height: 24, borderRadius: 8, border: on ? "none" : `1.5px solid ${accent}`, background: on ? "#7d815d" : "transparent", color: "#fff", display: "grid", placeItems: "center", fontSize: "0.8rem", fontWeight: 800 }}>
                  {on ? "✓" : ""}
                </span>
                <span>{item}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function ArticlePage({ article, onBack, onOpenArticle }: ArticlePageProps) {
  const { solo } = useJourney();
  const isTWW = article.id === "two-week-wait";
  const isQuestions = article.id === "clinic-questions";
  const t = isTWW ? TWW_THEME : DEFAULT_THEME;
  const minutes = getReadingMinutes(article);
  const [saved, setSaved] = useState(() => savedArticles().includes(article.id));
  useEffect(() => {
    markRead(article.id);
  }, [article.id]);
  const lastIndex = article.sections.length - 1;

  let questionNumber = 0;
  const [openSections, setOpenSections] = useState<number[]>([]);
  const isStepChecklist = (heading?: string) => article.id === "injection-tips" && heading === "Today's Injection";
  const isHelpCard = (heading?: string) => (article.id === "injection-tips" && heading === "When to Get Help") || heading === "If You Need Help Now";
  const [asked, setAsked] = useState<string[]>(() => (isQuestions ? readStringArray(CLINIC_TICKS_KEY) : []));
  const toggleAsked = (q: string) => {
    const next = asked.includes(q) ? asked.filter((x) => x !== q) : [...asked, q];
    setAsked(next);
    writeStringArray(CLINIC_TICKS_KEY, next);
  };
  const isFamily = article.id === "family-friends";
  const totalQuestions = isQuestions ? article.sections.reduce((n, sec) => n + (sec.list?.length ?? 0), 0) : 0;
  const askedCount = isQuestions ? article.sections.flatMap((sec) => sec.list ?? []).filter((q) => asked.includes(q)).length : 0;

  return (
    <div
      style={{
        background: "linear-gradient(180deg, #fbf8f2 0%, #f1f1e7 100%)",
        padding: "16px 16px 0",
        fontFamily: SANS,
        color: t.body,
      }}
    >
      <div style={{ maxWidth: 600, margin: "0 auto" }}>
        {/* Hero */}
        <div
          style={{
            position: "relative",
            height: 280,
            borderRadius: 28,
            overflow: "hidden",
            background: t.heroFallback,
            boxShadow: "0 18px 40px -20px rgba(51,41,31,0.5)",
          }}
        >
          <img
            src={article.image}
            alt=""
            onError={(e) => (e.currentTarget.style.visibility = "hidden")}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(180deg, rgba(30,24,17,0.25) 0%, rgba(30,24,17,0) 35%)",
            }}
          />
          <button
            onClick={onBack}
            className="article-back"
            style={{
              position: "absolute",
              top: 14,
              left: 14,
              display: "grid",
              placeItems: "center",
              width: 42,
              height: 42,
              padding: 0,
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.4)",
              background: "rgba(255,255,255,0.25)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              color: "#fff",
              fontFamily: SANS,
              fontSize: "0.82rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <BackIcon label="Community" />
          </button>
          <button
            type="button"
            onClick={() => setSaved(toggleSaved(article.id))}
            aria-pressed={saved}
            aria-label={saved ? "Saved. Tap to remove from saved" : "Save for later"}
            style={{
              position: "absolute",
              top: 14,
              right: 14,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              height: 42,
              padding: "0 14px",
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.5)",
              background: saved ? "#33291f" : "rgba(255,255,255,0.7)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              color: saved ? "#fbf8f2" : "#33291f",
              fontFamily: SANS,
              fontSize: "0.82rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Icon name="bookmark" size={16} color="inherit" />
            {saved ? "Saved" : "Save"}
          </button>
        </div>

        {/* Title block, overlapping the hero */}
        <div
          style={{
            position: "relative",
            margin: "-48px 12px 28px",
            padding: "24px 22px 22px",
            borderRadius: 24,
            background: "#fffdf9",
            border: `1px solid ${t.cardBorder}`,
            boxShadow: "0 14px 34px -20px rgba(51,41,31,0.4)",
          }}
        >
          <p
            style={{
              margin: "0 0 10px",
              fontSize: "0.72rem",
              fontWeight: 700,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: t.accent,
            }}
          >
            Support Article · {minutes} min read
          </p>
          <h1
            style={{
              fontFamily: DISPLAY,
              fontSize: "1.85rem",
              lineHeight: 1.2,
              fontWeight: 600,
              margin: "0 0 10px",
              color: t.heading,
              letterSpacing: "-0.01em",
            }}
          >
            {article.title}
          </h1>
          <p style={{ margin: 0, fontSize: "1rem", lineHeight: 1.6, color: t.muted }}>
            {article.subtitle}
          </p>
        </div>

        {isTWW && <TestDateCountdown />}
        {isTWW && <DailyAffirmation />}

        {article.sections.map((section, index) => {
          const isClosing = index === lastIndex && !section.list && index > 0 && !isTWW;

          if (section.summary) {
            const isOpen = openSections.includes(index);
            const prevIsSummary = Boolean(article.sections[index - 1]?.summary);
            const nextIsSummary = Boolean(article.sections[index + 1]?.summary);
            return (
              <div key={index}>
                {!prevIsSummary && (
                  <h2 style={{ fontFamily: DISPLAY, fontSize: "1.2rem", fontWeight: 600, color: t.heading, margin: "26px 4px 10px" }}>
                    Good to know
                  </h2>
                )}
                <section
                  style={{
                    background: "rgba(255,255,255,0.7)",
                    border: `1px solid ${t.cardBorder}`,
                    borderRadius: 20,
                    marginBottom: nextIsSummary ? 10 : 18,
                    overflow: "hidden",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setOpenSections((prev) => (prev.includes(index) ? prev.filter((x) => x !== index) : [...prev, index]))}
                    aria-expanded={isOpen}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      width: "100%",
                      padding: "14px 18px",
                      border: "none",
                      background: "none",
                      textAlign: "left",
                      cursor: "pointer",
                      fontFamily: SANS,
                    }}
                  >
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: "block", fontFamily: DISPLAY, fontSize: "1.05rem", fontWeight: 600, color: t.heading }}>
                        {section.heading}
                      </span>
                      <span style={{ display: "block", marginTop: 2, fontSize: "0.88rem", lineHeight: 1.45, color: t.muted }}>{section.summary}</span>
                    </span>
                    <span aria-hidden="true" style={{ color: t.accent, fontSize: "1.1rem", transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s ease" }}>
                      ⌄
                    </span>
                  </button>
                  {isOpen && (
                    <div style={{ padding: "0 18px 16px" }}>
                      {section.paragraphs?.map((para, i) => (
                        <p key={i} style={{ fontSize: "0.96rem", lineHeight: 1.7, margin: "0 0 10px", color: t.body }}>
                          {para}
                        </p>
                      ))}
                      {section.list && (
                        <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                          {section.list.map((item, i) => (
                            <li key={i} style={{ display: "flex", gap: 12, padding: "7px 0", fontSize: "0.96rem", lineHeight: 1.6, color: t.body }}>
                              <span aria-hidden="true" style={{ flex: "0 0 7px", height: 7, borderRadius: "50%", background: t.accent, opacity: 0.7, marginTop: 9 }} />
                              <span>{richItem(item, t.accent)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </section>
              </div>
            );
          }

          if (isClosing) {
            return (
              <div key={index}>
                {isQuestions && <OwnQuestions accent={t.accent} soft={t.accentSoft} border={t.cardBorder} />}
                {article.id === "injection-tips" && <VideoLibrary />}

              <div
                key={index}
                style={{
                  position: "relative",
                  margin: "8px 0 0",
                  padding: "30px 24px 26px",
                  borderRadius: 24,
                  background: `linear-gradient(160deg, ${t.accentSoft} 0%, #fffdf9 100%)`,
                  border: `1px solid ${t.cardBorder}`,
                  textAlign: "center",
                }}
              >
                <div
                  aria-hidden="true"
                  style={{ fontFamily: DISPLAY, fontSize: "2.6rem", lineHeight: 0.6, color: t.accent, opacity: 0.5 }}
                >
                  “
                </div>
                {section.heading && (
                  <h2
                    style={{
                      fontFamily: DISPLAY,
                      fontSize: "1.2rem",
                      fontWeight: 600,
                      margin: "14px 0 10px",
                      color: t.heading,
                    }}
                  >
                    {section.heading}
                  </h2>
                )}
                {section.paragraphs?.map((p, i) => (
                  <p
                    key={i}
                    style={{
                      fontFamily: DISPLAY,
                      fontStyle: "italic",
                      fontSize: "1.02rem",
                      lineHeight: 1.75,
                      margin: "0 0 8px",
                      color: t.body,
                    }}
                  >
                    {p}
                  </p>
                ))}
              </div>
              </div>
            );
          }

          return (
            <section
              key={index}
              style={{
                background: isHelpCard(section.heading) ? "#fbf0ef" : "rgba(255,255,255,0.7)",
                border: isHelpCard(section.heading) ? "1px solid rgba(181,99,111,0.25)" : `1px solid ${t.cardBorder}`,
                borderRadius: 24,
                padding: "24px 22px",
                marginBottom: 18,
                boxShadow: "0 8px 24px -18px rgba(51,41,31,0.35)",
              }}
            >
              {section.heading && (
                <h2
                  style={{
                    fontFamily: DISPLAY,
                    fontSize: "1.3rem",
                    lineHeight: 1.3,
                    fontWeight: 600,
                    margin: "0 0 14px",
                    color: t.heading,
                  }}
                >
                  {section.heading}
                </h2>
              )}

              {section.paragraphs?.map((p, i) => (
                <p key={i} style={{ fontSize: "1rem", lineHeight: 1.75, margin: "0 0 12px", color: t.body }}>
                  {p}
                </p>
              ))}

              {section.list && isStepChecklist(section.heading) && <InjectionChecklist items={section.list} />}

              {section.list && !isStepChecklist(section.heading) && (
                <ul style={{ listStyle: "none", padding: 0, margin: "4px 0 0" }}>
                  {section.list.map((item, i) => {
                    if (isQuestions) questionNumber += 1;
                    if (isQuestions) {
                      const done = asked.includes(item);
                      return (
                        <li key={i} style={{ borderTop: i === 0 ? "none" : `1px solid ${t.cardBorder}` }}>
                          <button
                            type="button"
                            onClick={() => toggleAsked(item)}
                            aria-pressed={done}
                            style={{
                              display: "flex",
                              alignItems: "flex-start",
                              gap: 14,
                              width: "100%",
                              padding: "12px 0",
                              border: "none",
                              background: "none",
                              textAlign: "left",
                              cursor: "pointer",
                              fontFamily: SANS,
                              fontSize: "0.98rem",
                              lineHeight: 1.6,
                              color: done ? "#a09382" : t.body,
                            }}
                          >
                            <span
                              aria-hidden="true"
                              style={{
                                flex: "0 0 28px",
                                height: 28,
                                borderRadius: "50%",
                                display: "grid",
                                placeItems: "center",
                                background: done ? "#7d815d" : t.accentSoft,
                                color: done ? "#fff" : t.accent,
                                fontSize: "0.78rem",
                                fontWeight: 700,
                                marginTop: 1,
                              }}
                            >
                              {done ? "✓" : questionNumber}
                            </span>
                            <span style={{ textDecoration: done ? "line-through" : "none" }}>{item}</span>
                          </button>
                        </li>
                      );
                    }
                    const isReply = isFamily && section.heading === "Handling Questions (and Comments)";
                    return (
                      <li
                        key={i}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: 14,
                          padding: "12px 0",
                          borderTop: i === 0 ? "none" : `1px solid ${t.cardBorder}`,
                          fontSize: "0.98rem",
                          lineHeight: 1.6,
                          color: t.body,
                        }}
                      >
                        {isQuestions ? (
                          <span
                            aria-hidden="true"
                            style={{
                              flex: "0 0 28px",
                              height: 28,
                              borderRadius: "50%",
                              display: "grid",
                              placeItems: "center",
                              background: t.accentSoft,
                              color: t.accent,
                              fontSize: "0.78rem",
                              fontWeight: 700,
                              marginTop: 1,
                            }}
                          >
                            {questionNumber}
                          </span>
                        ) : (
                          <span
                            aria-hidden="true"
                            style={{
                              flex: "0 0 8px",
                              height: 8,
                              borderRadius: "50%",
                              background: t.accent,
                              opacity: 0.7,
                              marginTop: 9,
                            }}
                          />
                        )}
                        <span style={{ flex: 1 }}>{richItem(item, t.accent)}</span>
                        {isReply && <CopyButton text={item.replace(/^\u201c|\u201d.*$/g, "")} accent={t.accent} />}
                      </li>
                    );
                  })}
                </ul>
              )}

              {isFamily && section.heading === "What Helps (to Share With Them)" && section.list && (
                <ShareListButton title="Ways you can help us right now" items={section.list} />
              )}

              {isQuestions && section.heading === "Before You Start" && totalQuestions > 0 && (
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 4 }}>
                  <div aria-hidden="true" style={{ flex: 1, height: 6, borderRadius: 999, background: t.accentSoft, overflow: "hidden" }}>
                    <div style={{ width: `${(askedCount / totalQuestions) * 100}%`, height: "100%", background: "#7d815d", borderRadius: 999 }} />
                  </div>
                  <span style={{ fontSize: "0.82rem", fontWeight: 700, color: t.muted, whiteSpace: "nowrap" }}>
                    {askedCount} of {totalQuestions} answered
                  </span>
                  {askedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setAsked([]);
                        writeStringArray(CLINIC_TICKS_KEY, []);
                      }}
                      style={{ border: "none", background: "none", padding: 0, color: t.accent, fontFamily: SANS, fontSize: "0.8rem", fontWeight: 700, cursor: "pointer" }}
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}


              {article.id === "talking-together" && section.heading === "Try This: Conversation Cards" && <TalkingGames />}

              {article.id === "mental-health" && section.heading === "How Are You Today?" && (
                <div style={{ marginTop: 14 }}>
                  <HomeMoodCheckin />
                </div>
              )}

              {article.id === "mental-health" && section.heading === "Try It Now: A Calming Minute" && (
                <div style={{ marginTop: 14 }}>
                  <CalmCorner />
                </div>
              )}

              {article.id === "for-supporters" && section.heading === "This Week, I'll…" && <WeekPledges accent={t.accent} soft={t.accentSoft} border={t.cardBorder} />}
              {isFamily && section.heading === "Messages You Can Send" && <MessageLibrary accent={t.accent} soft={t.accentSoft} border={t.cardBorder} />}
              {article.id === "intimacy" && section.heading === "Ideas for Closeness" && <ClosenessIdea accent={t.accent} soft={t.accentSoft} border={t.cardBorder} />}

              {isTWW && section.heading === "Things That Might Help" && <TwwChecklist />}

              {isTWW && section.heading === "It's Okay to Feel Both" && (
                <div style={{ marginTop: 18 }}>
                  <HomeMoodCheckin />
                </div>
              )}
            </section>
          );
        })}

        {isTWW && <HelpfulResources />}

        {onOpenArticle && (
          <ReadNext
            ids={solo ? [...(READ_NEXT[article.id] ?? []).filter((id) => !COUPLE_ONLY_ARTICLES.includes(id)), "everyday-life", "mental-health", "family-friends", "hard-days"].filter((id, i, a) => id !== article.id && a.indexOf(id) === i).slice(0, 2) : READ_NEXT[article.id] ?? []}
            onOpen={onOpenArticle}
            t={t}
          />
        )}
      </div>
    </div>
  );
}
