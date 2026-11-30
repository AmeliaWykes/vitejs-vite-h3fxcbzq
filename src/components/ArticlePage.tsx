import { useEffect, useState } from "react";
import type { Article } from "../data/communityArticles";
import HomeMoodCheckin from "../components/HomeMoodCheckin";
import DailyAffirmation from "../components/DailyAffirmation";


interface ArticlePageProps {
  article: Article;
  onBack: () => void;
}

interface VideoItem {
  label: string;
  youtubeId: string;
}

const INJECTION_VIDEOS: VideoItem[] = [
  { label: "Gonal-F Pen", youtubeId: "K_MvNC3y1t0" },
  { label: "Menopur", youtubeId: "HBrRpb436A0" },
  { label: "Cetrotide", youtubeId: "UZlMyra_WNc" },
  { label: "Lupron", youtubeId: "XY0pVZ0OoE8" },
  { label: "Trigger Shot", youtubeId: "g6prlFXWDlU" },
  { label: "PIO Injection", youtubeId: "jr1Y5o7C6a4" },
];

const CHECKLIST_ITEMS = [
  "Wash your hands thoroughly",
  "Gather all your supplies in one place",
  "Check the medication name and dose",
  "Let the medication reach room temperature",
  "Clean the injection site with an alcohol wipe",
  "Have your sharps container within reach",
];

const SITE_OPTIONS = [
  { id: "left-stomach", label: "Left stomach" },
  { id: "right-stomach", label: "Right stomach" },
  { id: "left-thigh", label: "Left thigh" },
  { id: "right-thigh", label: "Right thigh" },
];

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadChecklistState(): Record<string, boolean> {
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

interface SiteLogEntry {
  siteId: string;
  dateKey: string;
}

function loadSiteLog(): SiteLogEntry[] {
  try {
    const raw = localStorage.getItem("injection-site-log");
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSiteLog(log: SiteLogEntry[]) {
  try {
    localStorage.setItem("injection-site-log", JSON.stringify(log));
  } catch {
    // ignore storage errors
  }
}

function InjectionChecklist() {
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

  const completedCount = CHECKLIST_ITEMS.filter((item) => checked[item]).length;
  const total = CHECKLIST_ITEMS.length;
  const allDone = completedCount === total;

  return (
    <div
      style={{
        background: "linear-gradient(135deg, #fdf8ee 0%, #f6ecd9 100%)",
        border: "1px solid #e3cfa0",
        borderRadius: "18px",
        padding: "20px 18px",
        margin: "20px 0",
        boxShadow: "0 2px 10px rgba(212, 168, 87, 0.12)",
      }}
    >
      <div
        style={{
          fontFamily: "Georgia, 'Times New Roman', serif",
          fontSize: "0.95rem",
          fontWeight: 600,
          color: "#8a6a2f",
          marginBottom: "12px",
          letterSpacing: "0.02em",
        }}
      >
        Today's Checklist
      </div>

      <div
        style={{
          height: "6px",
          borderRadius: "999px",
          background: "#efe2c4",
          overflow: "hidden",
          marginBottom: "16px",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${(completedCount / total) * 100}%`,
            background: "linear-gradient(90deg, #d4a857, #c99a3e)",
            transition: "width 0.3s ease",
          }}
        />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {CHECKLIST_ITEMS.map((item) => {
          const isChecked = !!checked[item];
          return (
            <button
              key={item}
              onClick={() => toggleItem(item)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                background: "none",
                border: "none",
                padding: 0,
                cursor: "pointer",
                textAlign: "left",
                fontFamily: "Georgia, 'Times New Roman', serif",
              }}
            >
              <span
                style={{
                  flexShrink: 0,
                  width: "22px",
                  height: "22px",
                  borderRadius: "50%",
                  border: isChecked ? "none" : "2px solid #d4a857",
                  background: isChecked
                    ? "linear-gradient(135deg, #d4a857, #c99a3e)"
                    : "transparent",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#fffaf1",
                  fontSize: "0.75rem",
                }}
              >
                {isChecked ? "✓" : ""}
              </span>
              <span
                style={{
                  fontSize: "0.92rem",
                  color: isChecked ? "#a69878" : "#4a4232",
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

      <div
        style={{
          marginTop: "16px",
          textAlign: "center",
          fontSize: "0.85rem",
          color: allDone ? "#a8475a" : "#8a7a5a",
          fontStyle: "italic",
        }}
      >
        {allDone
          ? "✦ All set — you're ready when you are ✦"
          : `${completedCount} of ${total} complete`}
      </div>
    </div>
  );
}

function SiteRotationTracker() {
  const [log, setLog] = useState<SiteLogEntry[]>([]);

  useEffect(() => {
    setLog(loadSiteLog());
  }, []);

  const logSite = (siteId: string) => {
    const entry: SiteLogEntry = { siteId, dateKey: getTodayKey() };
    const next = [...log, entry];
    setLog(next);
    saveSiteLog(next);
  };

  const lastEntry = log.length > 0 ? log[log.length - 1] : null;
  const lastSite = lastEntry
    ? SITE_OPTIONS.find((site) => site.id === lastEntry.siteId)
    : null;
  const isToday = lastEntry ? lastEntry.dateKey === getTodayKey() : false;

  return (
    <div
      style={{
        background: "linear-gradient(135deg, #fdf8ee 0%, #f6ecd9 100%)",
        border: "1px solid #e3cfa0",
        borderRadius: "18px",
        padding: "20px 18px",
        margin: "20px 0",
        boxShadow: "0 2px 10px rgba(212, 168, 87, 0.12)",
      }}
    >
      <div
        style={{
          fontFamily: "Georgia, 'Times New Roman', serif",
          fontSize: "0.95rem",
          fontWeight: 600,
          color: "#8a6a2f",
          marginBottom: "4px",
          letterSpacing: "0.02em",
        }}
      >
        Site Rotation
      </div>

      <div
        style={{
          fontSize: "0.85rem",
          color: "#8a7a5a",
          fontStyle: "italic",
          marginBottom: "14px",
        }}
      >
        {lastSite
          ? `Last logged: ${lastSite.label}${isToday ? " (today)" : ""}`
          : "No sites logged yet"}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "10px",
        }}
      >
        {SITE_OPTIONS.map((site) => {
          const isLast = lastEntry?.siteId === site.id;
          return (
            <button
              key={site.id}
              onClick={() => logSite(site.id)}
              style={{
                padding: "12px 10px",
                borderRadius: "12px",
                border: isLast ? "2px solid #d4a857" : "1px solid #e3cfa0",
                background: isLast ? "#fbead0" : "#fffdf8",
                color: "#4a4232",
                fontFamily: "Georgia, 'Times New Roman', serif",
                fontSize: "0.88rem",
                cursor: "pointer",
                boxShadow: isLast
                  ? "0 0 0 3px rgba(212, 168, 87, 0.15)"
                  : "none",
                transition: "all 0.2s ease",
              }}
            >
              {site.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function VideoLibrary() {
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);

  return (
    <div style={{ margin: "24px 0" }}>
      <div
        style={{
          fontFamily: "Georgia, 'Times New Roman', serif",
          fontSize: "0.95rem",
          fontWeight: 600,
          color: "#5c6e4c",
          marginBottom: "12px",
          letterSpacing: "0.02em",
        }}
      >
        How-To Videos
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "12px",
        }}
      >
        {INJECTION_VIDEOS.map((video) => (
          <button
            key={video.youtubeId}
            onClick={() => setActiveVideo(video)}
            style={{
              background: "#fffdf8",
              border: "1px solid #e3cfa0",
              borderRadius: "14px",
              overflow: "hidden",
              cursor: "pointer",
              padding: 0,
              textAlign: "left",
              boxShadow: "0 2px 8px rgba(74, 90, 67, 0.08)",
            }}
          >
            <div style={{ position: "relative" }}>
              <img
                src={`https://img.youtube.com/vi/${video.youtubeId}/mqdefault.jpg`}
                alt={video.label}
                style={{
                  width: "100%",
                  height: "90px",
                  objectFit: "cover",
                  display: "block",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  width: "32px",
                  height: "32px",
                  borderRadius: "50%",
                  background: "rgba(212, 168, 87, 0.9)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#fffaf1",
                  fontSize: "0.75rem",
                }}
              >
                ▶
              </div>
            </div>
            <div
              style={{
                padding: "8px 10px",
                fontSize: "0.82rem",
                color: "#4a4232",
                fontFamily: "Georgia, 'Times New Roman', serif",
              }}
            >
              {video.label}
            </div>
          </button>
        ))}
      </div>

      <div
        style={{
          fontSize: "0.75rem",
          color: "#9a8f78",
          fontStyle: "italic",
          marginTop: "10px",
          textAlign: "center",
        }}
      >
        Always follow the instructions provided by your clinic and pharmacist.
      </div>

      {activeVideo && (
        <div
          onClick={() => setActiveVideo(null)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0, 0, 0, 0.75)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ position: "relative", width: "100%", maxWidth: "480px" }}
          >
            <button
              onClick={() => setActiveVideo(null)}
              style={{
                position: "absolute",
                top: "-36px",
                right: 0,
                background: "none",
                border: "none",
                color: "#fff",
                fontSize: "1.5rem",
                cursor: "pointer",
              }}
            >
              ✕
            </button>
            <div
              style={{
                position: "relative",
                paddingBottom: "56.25%",
                height: 0,
                borderRadius: "12px",
                overflow: "hidden",
              }}
            >
              <iframe
                src={`https://www.youtube.com/embed/${activeVideo.youtubeId}?autoplay=1`}
                title={activeVideo.label}
                allow="autoplay; encrypted-media"
                allowFullScreen
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "100%",
                  height: "100%",
                  border: "none",
                }}
              />
            </div>
          </div>
        </div>
      )}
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
        <input
          type="date"
          value={draftDate}
          onChange={(e) => setDraftDate(e.target.value)}
          style={{
            padding: "8px 12px",
            borderRadius: "10px",
            border: "1px solid #d1c5b4",
            fontFamily: "inherit",
            fontSize: "0.95rem",
            marginRight: "10px",
          }}
        />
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
        <span style={{ color: "#c98fa0", fontSize: "0.9rem" }}>✦</span>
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
                fontFamily: "Georgia, 'Times New Roman', serif",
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
                {isChecked ? "♥" : ""}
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
          ✦ However today went, you showed up for yourself ✦
        </div>
      )}
    </div>
  );
}

export default function ArticlePage({ article, onBack }: ArticlePageProps) {
  const [backHover, setBackHover] = useState(false);
  const isTWW = article.id === "two-week-wait";

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(to bottom, #fdfaf4, #eef2e6)",
        padding: "24px 20px 100px",
        fontFamily: "Georgia, 'Times New Roman', serif",
        color: "#3f3a30",
      }}
    >
      <button
        onClick={onBack}
        onMouseEnter={() => setBackHover(true)}
        onMouseLeave={() => setBackHover(false)}
        style={{
          background: "none",
          border: "none",
          color: "#5c6e4c",
          fontSize: "0.85rem",
          letterSpacing: "0.04em",
          textTransform: "uppercase",
          marginBottom: "18px",
          cursor: "pointer",
          padding: "0 0 2px 0",
          fontFamily: "Georgia, 'Times New Roman', serif",
          borderBottom: backHover ? "1px solid #d4a857" : "1px solid transparent",
          transition: "border-color 0.2s ease",
        }}
      >
        ← Back to Community
      </button>

      <img
        src={article.image}
        alt={article.title}
        style={{
          width: "100%",
          height: "200px",
          objectFit: "cover",
          borderRadius: "18px",
          marginBottom: "18px",
          boxShadow: isTWW
            ? "0 10px 26px rgba(168, 71, 90, 0.18)"
            : "0 6px 18px rgba(63, 58, 48, 0.15)",
        }}
      />

      <h1
        style={{
          fontSize: "1.5rem",
          marginBottom: "10px",
          color: isTWW ? "#5c4650" : "#3f3a30",
          fontWeight: 600,
        }}
      >
        {article.title}
      </h1>

      <div
        style={{
          width: "48px",
          height: "3px",
          background: isTWW
            ? "linear-gradient(90deg, #c98fa0, transparent)"
            : "linear-gradient(90deg, #d4a857, transparent)",
          borderRadius: "999px",
          marginBottom: "16px",
        }}
      />

      <p
        style={{
          fontSize: "0.95rem",
          color: isTWW ? "#8c7278" : "#6b6354",
          marginBottom: "24px",
          fontStyle: "italic",
        }}
      >
        {article.subtitle}
      </p>

      {isTWW && <TestDateCountdown />}
      {isTWW && <DailyAffirmation />}

      {article.sections.map((section, index) => (
        <div
          key={index}
          style={
            isTWW
              ? {
                  background: "#fffaf7",
                  border: "1px solid #f3e1da",
                  borderRadius: "20px",
                  padding: "24px 22px",
                  marginBottom: "22px",
                  boxShadow: "0 6px 20px rgba(168, 71, 90, 0.08)",
                }
              : { marginBottom: "22px" }
          }
        >
          {section.heading && (
            <h2
              style={{
                fontSize: "1.15rem",
                color: isTWW ? "#8c5363" : "#5c6e4c",
                marginBottom: "14px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontWeight: 600,
                letterSpacing: "0.01em",
              }}
            >
              <span style={{ color: isTWW ? "#c98fa0" : "#d4a857", fontSize: "0.9rem" }}>
                ✦
              </span>
              {section.heading}
            </h2>
          )}

          {section.paragraphs?.map((p, i) => (
            <p
              key={i}
              style={{
                fontSize: "0.96rem",
                lineHeight: 1.75,
                marginBottom: "10px",
                color: isTWW ? "#6b5a5f" : "#3f3a30",
              }}
            >
              {p}
            </p>
          ))}

          {section.list && (
            <ul
              style={{
                paddingLeft: isTWW ? 0 : "20px",
                marginTop: "10px",
                listStyle: isTWW ? "none" : "disc",
              }}
            >
              {section.list.map((item, i) => (
                <li
                  key={i}
                  style={{
                    fontSize: "0.96rem",
                    lineHeight: 1.7,
                    marginBottom: isTWW ? "10px" : "4px",
                    display: isTWW ? "flex" : "list-item",
                    alignItems: "flex-start",
                    gap: "9px",
                    color: isTWW ? "#6b5a5f" : "#3f3a30",
                  }}
                >
                  {isTWW && <span style={{ color: "#c98fa0" }}>♥</span>}
                  {item}
                </li>
              ))}
            </ul>
          )}

          {article.id === "injection-tips" &&
            section.heading === "Before You Begin" && <InjectionChecklist />}

          {article.id === "injection-tips" &&
            section.heading === "During the Injection" && <SiteRotationTracker />}

          {isTWW && section.heading === "Things That Might Help" && (
            <>
            
              <TwwChecklist />
            </>
          )}

          {isTWW && section.heading === "It's Okay to Feel Both" && (
            <div style={{ marginTop: "18px" }}>
              <HomeMoodCheckin />
            </div>
          )}
        </div>
      ))}
{isTWW && <HelpfulResources />}
      {article.id === "injection-tips" && <VideoLibrary />}
    </div>
  );
}