import { otherPersonName } from "../lib/sync";
import { useJourney } from "../lib/journey";
import { Icon } from "./Icon";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { niceDate, todayKey } from "../lib/treatmentDates";
import { CollapsibleCard } from "./CollapsibleCard";

/**
 * A quiet corner for hard moments: a two-minute breathing exercise, a gentle writing
 * prompt, and a list of things that have helped before. Private to this account.
 */

const JOURNAL_KEY = "ivf-calm-journal";
const HELPED_KEY = "ivf-calm-helped";

const PROMPTS = [
  "What's taking up the most space in your head today?",
  "Name one small thing that went okay today.",
  "What would you say to a friend going through this right now?",
  "What are you hoping for this week, however small?",
  "What's one thing your body has done for you lately?",
  "Who made you feel looked after recently, and how?",
  "What do you need more of this week? Less of?",
  "Write down a worry, then one thing you can actually control about it.",
  "What's something you're looking forward to that has nothing to do with treatment?",
  "How are you really feeling, in three words?",
  "What did you do today that took courage?",
  "What would make tomorrow feel a little easier?",
];

const HELPED_IDEAS = ["A walk outside", "A warm bath", "Talking to my partner", "A funny film", "Calling a friend", "An early night", "Time off social media", "Cooking something nice"];

type Entry = { id: string; date: string; prompt: string; text: string };

function read<T>(key: string, fallback: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "null");
    return v ?? fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage blocked */
  }
}

const PHASES = [
  { label: "Breathe in", secs: 4, scale: 1 },
  { label: "Hold", secs: 2, scale: 1 },
  { label: "Breathe out", secs: 6, scale: 0.6 },
] as const;
const TOTAL = 120;

function Breathe() {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!running) return;
    timer.current = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(timer.current);
  }, [running]);
  useEffect(() => {
    if (elapsed >= TOTAL) setRunning(false);
  }, [elapsed]);

  const cycle = PHASES.reduce((n, p) => n + p.secs, 0);
  let t = elapsed % cycle;
  let phase: (typeof PHASES)[number] = PHASES[0];
  for (const p of PHASES) {
    if (t < p.secs) {
      phase = p;
      break;
    }
    t -= p.secs;
  }
  const left = TOTAL - elapsed;
  const done = elapsed >= TOTAL;

  return (
    <div style={{ display: "grid", justifyItems: "center", gap: 14, padding: "8px 0 4px" }}>
      <div aria-hidden="true" style={{ display: "grid", placeItems: "center", width: 170, height: 170 }}>
        <div
          style={{
            width: 160,
            height: 160,
            borderRadius: 999,
            background: "radial-gradient(circle at 35% 30%, #e7ecda, #b9c49a)",
            boxShadow: "0 18px 40px -24px rgba(79,90,53,0.7)",
            transform: `scale(${running ? phase.scale : 0.75})`,
            transition: running ? `transform ${phase.secs}s ease-in-out` : "transform 0.6s ease",
          }}
        />
      </div>
      <p role="status" aria-live="polite" style={{ margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontSize: "1.4rem", color: "#33291f" }}>
        {done ? "Well done" : running ? phase.label : elapsed ? "Paused" : "Two minutes, just breathing"}
      </p>
      <p style={{ margin: 0, fontSize: 13.5, color: "#6f6457" }}>
        {done ? "Notice how you feel now." : running || elapsed ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} left` : "In for 4, hold for 2, out for 6."}
      </p>
      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" style={S.primary} onClick={() => (done ? (setElapsed(0), setRunning(true)) : setRunning(!running))}>
          {done ? "Again" : running ? "Pause" : elapsed ? "Carry on" : "Start"}
        </button>
        {elapsed > 0 && !done && (
          <button type="button" style={S.ghost} onClick={() => { setRunning(false); setElapsed(0); }}>
            Stop
          </button>
        )}
      </div>
    </div>
  );
}

function Write() {
  const [entries, setEntries] = useState<Entry[]>(() => {
    const v = read<Entry[]>(JOURNAL_KEY, []);
    return Array.isArray(v) ? v : [];
  });
  const dayIndex = Math.floor(new Date(`${todayKey()}T12:00:00`).getTime() / 86400000);
  const [offset, setOffset] = useState(0);
  const prompt = PROMPTS[(dayIndex + offset) % PROMPTS.length];
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);
  const [showPast, setShowPast] = useState(false);

  const save = () => {
    if (!text.trim()) return;
    const id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`;
    const next = [{ id, date: todayKey(), prompt, text: text.trim() }, ...entries].slice(0, 200);
    setEntries(next);
    write(JOURNAL_KEY, next);
    setText("");
    setSaved(true);
  };
  const remove = (id: string) => {
    const next = entries.filter((e) => e.id !== id);
    setEntries(next);
    write(JOURNAL_KEY, next);
  };

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <p style={{ margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontSize: "1.2rem", lineHeight: 1.35, color: "#33291f" }}>{prompt}</p>
      <button type="button" style={{ ...S.link, justifySelf: "start" }} onClick={() => setOffset((o) => o + 1)}>
        Try a different question
      </button>
      <textarea
        value={text}
        onChange={(e) => { setText(e.target.value); setSaved(false); }}
        rows={4}
        placeholder="Write as much or as little as you like…"
        aria-label={prompt}
        style={{ width: "100%", boxSizing: "border-box", padding: 12, borderRadius: 16, border: "1px solid #d8cebf", background: "#fffdf9", font: "inherit", fontSize: 16, lineHeight: 1.5, color: "#33291f", resize: "vertical" }}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <button type="button" style={{ ...S.primary, opacity: text.trim() ? 1 : 0.5 }} disabled={!text.trim()} onClick={save}>
          Save
        </button>
        {saved && <span role="status" style={{ fontSize: 14, fontWeight: 700, color: "#5f6447" }}>Saved ✓</span>}
      </div>
      {entries.length > 0 && (
        <>
          <button type="button" style={{ ...S.link, justifySelf: "start" }} aria-expanded={showPast} onClick={() => setShowPast(!showPast)}>
            {showPast ? "Hide" : "Read"} what you've written ({entries.length})
          </button>
          {showPast && (
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 10 }}>
              {entries.map((e) => (
                <li key={e.id} style={{ padding: "10px 12px", borderRadius: 14, background: "#f8f4ec" }}>
                  <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "#8a7a68" }}>{niceDate(e.date, false)} · {e.prompt}</p>
                  <p style={{ margin: "4px 0 0", fontSize: 14.5, lineHeight: 1.5, color: "#33291f", whiteSpace: "pre-wrap" }}>{e.text}</p>
                  <button type="button" style={{ ...S.link, color: "#9a4a55", fontSize: 13 }} onClick={() => remove(e.id)}>
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <p style={{ margin: 0, fontSize: 12.5, color: "#776a5a" }}><Icon name="lock" size={14} /> Only you can see this. It isn't shared with {otherPersonName() || "anyone you link with"}.</p>
    </div>
  );
}

function Helped() {
  const [list, setList] = useState<string[]>(() => {
    const v = read<string[]>(HELPED_KEY, []);
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  });
  const [draft, setDraft] = useState("");
  const save = (next: string[]) => {
    setList(next);
    write(HELPED_KEY, next);
  };
  const add = (v: string) => {
    const t = v.trim();
    if (!t || list.some((x) => x.toLowerCase() === t.toLowerCase())) return;
    save([...list, t]);
    setDraft("");
  };
  const { solo } = useJourney();
  const ideas = HELPED_IDEAS.map((i) => (solo && i === "Talking to my partner" ? "Talking to someone I trust" : i)).filter((i) => !list.some((x) => x.toLowerCase() === i.toLowerCase()));

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "#6f6457" }}>
        Keep a list of what's helped on hard days, so it's here when your head is too full to think of it.
      </p>
      {list.length > 0 && (
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexWrap: "wrap", gap: 8 }}>
          {list.map((x) => (
            <li key={x} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 8px 8px 14px", borderRadius: 999, background: "#eef0e3", fontSize: 14, fontWeight: 700, color: "#4f5a2f" }}>
              {x}
              <button type="button" aria-label={`Remove ${x}`} onClick={() => save(list.filter((y) => y !== x))} style={{ width: 26, height: 26, border: "none", borderRadius: 999, background: "rgba(255,255,255,0.7)", color: "#6f6457", cursor: "pointer", font: "inherit" }}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <div style={{ display: "flex", gap: 8 }}>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add(draft)}
          placeholder="Something that helped…"
          aria-label="Something that helped"
          style={{ flex: 1, minWidth: 0, minHeight: 46, padding: "10px 12px", borderRadius: 14, border: "1px solid #d8cebf", background: "#fffdf9", font: "inherit", fontSize: 16, color: "#33291f" }}
        />
        <button type="button" style={{ ...S.primary, opacity: draft.trim() ? 1 : 0.5 }} disabled={!draft.trim()} onClick={() => add(draft)}>
          Add
        </button>
      </div>
      {ideas.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {ideas.slice(0, 6).map((i) => (
            <button key={i} type="button" onClick={() => add(i)} style={{ minHeight: 36, padding: "0 12px", borderRadius: 999, border: "1px dashed rgba(125,129,93,0.45)", background: "transparent", font: "inherit", fontSize: 13, fontWeight: 600, color: "#5f6544", cursor: "pointer" }}>
              + {i}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const S = {
  primary: { minHeight: 46, padding: "0 22px", border: "none", borderRadius: 999, background: "#33291f", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  ghost: { minHeight: 46, padding: "0 18px", border: "1px solid rgba(125,129,93,0.3)", borderRadius: 999, background: "#fffdf9", color: "#5f6544", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  link: { border: "none", background: "none", padding: "4px 0", font: "inherit", fontSize: 14, fontWeight: 700, color: "#6c7150", cursor: "pointer" } as CSSProperties,
};

const TABS = [
  { id: "breathe", label: "Breathe" },
  { id: "write", label: "Write" },
  { id: "helped", label: "What helps" },
] as const;

export default function CalmCorner({ collapsible = false }: { collapsible?: boolean }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("breathe");
  const tabs = (
    <>
      <div role="tablist" aria-label="Calm corner" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 4, padding: 4, borderRadius: 999, background: "rgba(125,129,93,0.1)", margin: collapsible ? "12px 0 14px" : "0 0 14px" }}>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            style={{ minHeight: 38, border: "none", borderRadius: 999, background: tab === t.id ? "#fffdf9" : "transparent", boxShadow: tab === t.id ? "0 2px 8px -4px rgba(51,41,31,0.4)" : "none", font: "inherit", fontSize: 13.5, fontWeight: 700, color: tab === t.id ? "#33291f" : "#6f6457", cursor: "pointer" }}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === "breathe" && <Breathe />}
        {tab === "write" && <Write />}
        {tab === "helped" && <Helped />}
      </div>
    </>
  );
  if (collapsible) {
    return (
      <CollapsibleCard id="calm-home-title" title="Calm corner" icon="🌿" storageKey="ui-home-calm-open" summary="Breathe, write, or remember what helps">
        {tabs}
      </CollapsibleCard>
    );
  }
  return (
    <section
      id="calm-corner"
      aria-labelledby="calm-title"
      style={{ padding: 18, borderRadius: 26, background: "linear-gradient(160deg, #fffdf9 0%, #f3f0e4 100%)", border: "1px solid rgba(125,129,93,0.16)", boxShadow: "0 10px 26px -22px rgba(51,41,31,0.5)", fontFamily: '"DM Sans", ui-sans-serif, system-ui, sans-serif' }}
    >
      <p style={{ margin: 0, fontSize: 11.5, fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7d815d" }}>For hard moments</p>
      <h2 id="calm-title" style={{ margin: "4px 0 12px", fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.4rem", color: "#33291f" }}>
        Calm corner
      </h2>
      {tabs}
    </section>
  );
}
