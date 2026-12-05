import { useOtherName } from "../lib/sync";
import { useState, type CSSProperties, type ReactNode } from "react";

/**
 * Conversation cards and short exercises for the "Talking to Each Other" guide.
 * Pick a deck, take turns drawing a card. Nothing is saved.
 */

const DECKS = [
  {
    id: "light",
    label: "Light and fun",
    icon: "☀️",
    colour: "#fbf0dc",
    ink: "#9f6d47",
    cards: [
      "What's a meal you'd happily eat every week for the rest of your life?",
      "If we could teleport anywhere for one afternoon, where would we go?",
      "What's the silliest thing that's made you laugh this month?",
      "Which song always reminds you of us?",
      "What would your perfect lazy Sunday look like?",
      "If we started a tiny business together, what would it sell?",
      "What's a small thing I do that you secretly love?",
      "Which of our friends would survive longest on a desert island?",
      "What's a hobby you'd love to try if time and money didn't matter?",
      "What's your favourite memory of a trip we took together?",
      "If our week had a theme tune, what would it be?",
      "What did you want to be when you were 8?",
    ],
  },
  {
    id: "closer",
    label: "Getting closer",
    icon: "💛",
    colour: "#f4e4e0",
    ink: "#9a4a55",
    cards: [
      "When did you last feel really close to me?",
      "What's something you've never quite said out loud to me?",
      "What makes you feel most loved: words, touch, time or help?",
      "What's one thing about us you're really proud of?",
      "When I'm having a hard day, what helps you know what I need?",
      "What's a moment from our early days you still think about?",
      "What's something you'd like us to do more of?",
      "What do you think I find hardest to ask for?",
      "What's something I've done recently that meant a lot to you?",
      "How can I make you feel more looked after this week?",
    ],
  },
  {
    id: "treatment",
    label: "Treatment talk",
    icon: "🌱",
    colour: "#eef0e3",
    ink: "#5f6544",
    cards: [
      "What part of treatment has surprised you most so far?",
      "Is there anything you're worried about that we haven't talked about?",
      "What's one thing that would make the next appointment easier?",
      "How are you really doing, on a scale of 1 to 10? What would move it up 1?",
      "Is there anything you'd like me to stop asking about?",
      "What's helped you cope that we should keep doing?",
      "Who do you feel comfortable talking to about this, apart from me?",
      "How do you want us to spend the evening after test day, whatever happens?",
      "Do you feel we're in this together? What would help it feel more that way?",
      "What do you need from me on injection days?",
    ],
  },
  {
    id: "future",
    label: "Dreams and plans",
    icon: "✨",
    colour: "#e9e6f2",
    ink: "#5b5480",
    cards: [
      "What's something you're looking forward to that has nothing to do with treatment?",
      "Where would you love us to be living in 5 years?",
      "What's a tradition from your childhood you'd love to keep?",
      "What's a trip we should plan for later this year?",
      "What's one thing on your bucket list I don't know about?",
      "What does a really good ordinary day look like for us?",
      "What's something new you'd like us to learn together?",
      "What are you most grateful for in our life right now?",
    ],
  },
] as const;

/** Simple drawn icons for the quick exercises, in the app's own colours. */
const EX_TINTS = [
  { bg: "#fbeff0", ink: "#a65d68" },
  { bg: "#f6ead9", ink: "#9a6d3f" },
  { bg: "#eef0e3", ink: "#5f6544" },
  { bg: "#fbeff0", ink: "#a65d68" },
  { bg: "#eef0e3", ink: "#5f6544" },
  { bg: "#efedf7", ink: "#5d5786" },
];
const EX_PATHS = [
  // rose, thorn, bud: a budding stem
  <><path d="M12 21v-8" /><path d="M12 13c-3.5 0-5-2.5-5-5 2.5 0 5 1.5 5 5Z" /><path d="M12 11c0-3 1.8-5.5 5-6 0 3.2-2 6-5 6Z" /><path d="M12 17l-2.5-1.5" /></>,
  // three good things: three small stars
  <><path d="M7 4.5l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L4.1 6.6l2-.3Z" /><path d="M17 8.5l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2-1.45-1.4 2-.3Z" /><path d="M9.5 14.5l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2-1.45-1.4 2-.3Z" /></>,
  // the 2-minute vent: a timer
  <><circle cx="12" cy="13.5" r="7" /><path d="M12 13.5V10" /><path d="M10 3.5h4" /><path d="M12 3.5v3" /></>,
  // appreciation swap: two hearts
  <><path d="M9 19s-5.5-3.3-5.5-7.2A3 3 0 0 1 9 10a3 3 0 0 1 5.5 1.8" /><path d="M15.5 20s-4-2.4-4-5.2a2.2 2.2 0 0 1 4-1.3 2.2 2.2 0 0 1 4 1.3c0 2.8-4 5.2-4 5.2Z" /></>,
  // walk and talk: footsteps
  <><path d="M8 4c1.7 0 2.5 1.8 2.5 3.8S9.7 11 8.3 11 6 9.6 6 7.6 6.6 4 8 4Z" /><path d="M6.6 13.2h3.4" /><path d="M16 9c1.7 0 2.5 1.8 2.5 3.8S17.7 16 16.3 16 14 14.6 14 12.6 14.6 9 16 9Z" /><path d="M14.6 18.2H18" /></>,
  // would you rather: a path that splits
  <><path d="M12 21v-6" /><path d="M12 15 6.5 8.5" /><path d="M12 15l5.5-6.5" /><path d="M5 11V7.5h3.5" /><path d="M19 11V7.5h-3.5" /></>,
];
/** Drawn icons for the conversation decks, matching the exercise icons. */
const DECK_PATHS: Record<string, ReactNode> = {
  // light and fun: a small sun
  light: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>,
  // getting closer: two linked rings
  closer: <><circle cx="9" cy="12" r="5" /><circle cx="15" cy="12" r="5" /></>,
  // treatment talk: a speech bubble with a leaf
  treatment: <><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4 3.5V16h0a2 2 0 0 1-2-2Z" /><path d="M9 12.5c0-2.5 2-4 6-4 0 3-2 4.5-6 4Z" /></>,
  // dreams and plans: a crescent moon and star
  future: <><path d="M15 4.5A7.5 7.5 0 1 0 19.5 16 6 6 0 0 1 15 4.5Z" /><path d="M18 3.5v3M16.5 5h3" /></>,
};
function DeckIcon({ id, colour }: { id: string; colour?: string }) {
  return (
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none", color: colour }}>
      {DECK_PATHS[id]}
    </svg>
  );
}

function ExerciseIcon({ index }: { index: number }) {
  const t = EX_TINTS[index % EX_TINTS.length];
  return (
    <span aria-hidden="true" style={{ display: "grid", placeItems: "center", width: 38, height: 38, borderRadius: 12, background: t.bg, color: t.ink, flex: "none" }}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {EX_PATHS[index % EX_PATHS.length]}
      </svg>
    </span>
  );
}

const EXERCISES = [
  {
    icon: "🌹",
    title: "Rose, thorn, bud",
    time: "5 minutes",
    how: "Each share a rose (something good from today), a thorn (something hard) and a bud (something you're looking forward to). Just listen, no fixing.",
  },
  {
    icon: "🙏",
    title: "Three good things",
    time: "3 minutes, at bedtime",
    how: "Take turns naming three good things from the day, however small. A nice cup of tea counts. It gently trains your brain to notice the good bits.",
  },
  {
    icon: "⏱️",
    title: "The 2-minute vent",
    time: "4 minutes",
    how: "Set a timer for 2 minutes. One of you lets it all out, the other only listens and says “That sounds really hard.” Then swap. When the timer ends, it's done for today.",
  },
  {
    icon: "💌",
    title: "Appreciation swap",
    time: "2 minutes",
    how: "Finish this sentence for each other: “Something you did this week that I really appreciated was…”. Be specific. It means more than you'd think.",
  },
  {
    icon: "🚶",
    title: "Walk and talk",
    time: "20 minutes",
    how: "Some conversations are easier side by side than face to face. Go for a walk and pick one card from the deck above to talk about on the way.",
  },
  {
    icon: "🎲",
    title: "Would you rather",
    time: "As long as you like",
    how: "Take turns making up silly “Would you rather…” questions. Would you rather only whisper or only shout for a week? Laughing together is a great reset on a heavy day.",
  },
];

const S = {
  wrap: { marginTop: 14, display: "grid", gap: 14 } as CSSProperties,
  chip: { display: "inline-flex", alignItems: "center", gap: 6, minHeight: 40, padding: "0 14px", borderRadius: 999, border: "1px solid rgba(125,129,93,0.25)", background: "#fffdf9", font: "inherit", fontSize: 14, fontWeight: 700, color: "#4a3f33", cursor: "pointer", whiteSpace: "nowrap" } as CSSProperties,
  btn: { minHeight: 46, padding: "0 20px", border: "none", borderRadius: 999, background: "#33291f", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
  ghost: { minHeight: 46, padding: "0 16px", border: "1px solid rgba(125,129,93,0.3)", borderRadius: 999, background: "#fffdf9", color: "#5f6544", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" } as CSSProperties,
};

const shuffled = (n: number) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export default function TalkingGames() {
  const otherName = useOtherName("Their");
  const [deckId, setDeckId] = useState<string>(DECKS[0].id);
  const deck = DECKS.find((d) => d.id === deckId) ?? DECKS[0];
  const [order, setOrder] = useState<number[]>(() => shuffled(DECKS[0].cards.length));
  const [pos, setPos] = useState(0);
  const [turn, setTurn] = useState(0);
  const [openEx, setOpenEx] = useState<number | null>(null);

  const pick = (id: string) => {
    const d = DECKS.find((x) => x.id === id) ?? DECKS[0];
    setDeckId(id);
    setOrder(shuffled(d.cards.length));
    setPos(0);
  };
  const next = () => {
    if (pos + 1 >= order.length) {
      setOrder(shuffled(deck.cards.length));
      setPos(0);
    } else setPos(pos + 1);
    setTurn((t) => 1 - t);
  };

  return (
    <div style={S.wrap}>
      <div style={{ display: "flex", gap: 8, overflowX: "auto", scrollbarWidth: "none", paddingBottom: 2 }} role="group" aria-label="Choose a deck">
        {DECKS.map((d) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={d.id === deckId}
            onClick={() => pick(d.id)}
            style={{ ...S.chip, ...(d.id === deckId ? { background: "#33291f", color: "#fbf8f2", borderColor: "#33291f" } : {}) }}
          >
            <DeckIcon id={d.id} colour={d.id === deckId ? undefined : d.ink} />
            {d.label}
          </button>
        ))}
      </div>

      <div
        aria-live="polite"
        style={{
          position: "relative",
          minHeight: 190,
          padding: "22px 22px 18px",
          borderRadius: 26,
          background: `linear-gradient(160deg, ${deck.colour} 0%, #fffdf9 100%)`,
          border: "1px solid rgba(125,129,93,0.16)",
          boxShadow: "0 14px 30px -20px rgba(51,41,31,0.45)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <p style={{ margin: 0, fontSize: 12, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: deck.ink }}>
          {turn === 0 ? "Your turn to answer" : `${otherName}'s turn`} · card {pos + 1} of {order.length}
        </p>
        <p style={{ margin: 0, fontFamily: '"DM Serif Text", Georgia, serif', fontSize: "1.35rem", lineHeight: 1.35, color: "#33291f" }}>
          {deck.cards[order[pos]]}
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" style={S.btn} onClick={next}>
            Next card
          </button>
          <button type="button" style={S.ghost} onClick={() => pick(deck.id)}>
            Shuffle
          </button>
        </div>
      </div>
      <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5, color: "#6f6457" }}>
        Take turns. It's fine to skip a card. There are no right answers, and it's not a test.
      </p>

      <h3 style={{ margin: "6px 0 0", fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400, fontSize: "1.15rem", color: "#33291f" }}>Quick exercises</h3>
      <div style={{ display: "grid", gap: 8 }}>
        {EXERCISES.map((ex, i) => {
          const isOpen = openEx === i;
          return (
            <div key={ex.title} style={{ borderRadius: 18, background: "rgba(255,255,255,0.75)", border: "1px solid rgba(125,129,93,0.14)", overflow: "hidden" }}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenEx(isOpen ? null : i)}
                style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", padding: "12px 16px", border: "none", background: "none", textAlign: "left", font: "inherit", cursor: "pointer" }}
              >
                <ExerciseIcon index={i} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", fontWeight: 700, fontSize: 15, color: "#33291f" }}>{ex.title}</span>
                  <span style={{ display: "block", fontSize: 13, color: "#776a5a" }}>{ex.time}</span>
                </span>
                <span aria-hidden="true" style={{ color: "#6c7150", transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s ease" }}>⌄</span>
              </button>
              {isOpen && <p style={{ margin: 0, padding: "0 16px 14px 66px", fontSize: 14.5, lineHeight: 1.6, color: "#4a3f33" }}>{ex.how}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
