import type { CSSProperties, ReactNode } from "react";

/**
 * The app's own line icons, drawn on a 24px grid in the same style throughout
 * (rounded 1.8px strokes, coloured by the surrounding text). Used instead of emoji.
 */

const P: Record<string, ReactNode> = {
  leaf: <><path d="M5 19c0-8 5-13 14-14-.5 9-5.5 14-13 14Z" /><path d="M5 19c3-4 6-7 9.5-9.5" /></>,
  sprout: <><path d="M12 21v-8" /><path d="M12 13c-3.5 0-6-2.2-6-6 3.5 0 6 2.2 6 6Z" /><path d="M12 11c0-3.5 2.2-6 6-6 0 3.5-2.2 6-6 6Z" /></>,
  phone: <path d="M6.5 3.5h2.6l1.4 4-2 1.3a11 11 0 0 0 6.7 6.7l1.3-2 4 1.4v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2Z" />,
  chart: <><path d="M4 4v16h16" /><path d="m7.5 14.5 3.5-4 3 2.5 5-6" /></>,
  blood: <><path d="M12 3.5s-6 6.6-6 10.8a6 6 0 0 0 12 0c0-4.2-6-10.8-6-10.8Z" /><path d="M9.3 15a2.8 2.8 0 0 0 2.4 2.6" /></>,
  drop: <><path d="M12 3.5s-6 6.6-6 10.8a6 6 0 0 0 12 0c0-4.2-6-10.8-6-10.8Z" /></>,
  moon: <path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z" />,
  people: <><circle cx="8.5" cy="8" r="3" /><circle cx="16.5" cy="9" r="2.5" /><path d="M3 19.5c0-3.2 2.5-5.5 5.5-5.5s5.5 2.3 5.5 5.5" /><path d="M14.5 14.3a4.6 4.6 0 0 1 6.5 4.2" /></>,
  scales: <><path d="M12 4v16M7 20h10M5 7h14" /><path d="m5 7-2.5 6a2.5 2.5 0 0 0 5 0Z" /><path d="m19 7-2.5 6a2.5 2.5 0 0 0 5 0Z" /></>,
  steps: <><path d="M8 4c1.7 0 2.5 1.8 2.5 3.8S9.7 11 8.3 11 6 9.6 6 7.6 6.6 4 8 4Z" /><path d="M6.6 13.2h3.4" /><path d="M16 9c1.7 0 2.5 1.8 2.5 3.8S17.7 16 16.3 16 14 14.6 14 12.6 14.6 9 16 9Z" /><path d="M14.6 18.2H18" /></>,
  stethoscope: <><path d="M6 3.5v5a4 4 0 0 0 8 0v-5" /><path d="M10 12.5v2a5 5 0 0 0 10 0v-2" /><circle cx="20" cy="10.5" r="2" /></>,
  flower: <><circle cx="12" cy="12" r="2.2" /><path d="M12 9.8C10 6 12 3.5 12 3.5s2 2.5 0 6.3M14.2 12c3.8-2 6.3 0 6.3 0s-2.5 2-6.3 0M12 14.2c2 3.8 0 6.3 0 6.3s-2-2.5 0-6.3M9.8 12c-3.8 2-6.3 0-6.3 0s2.5-2 6.3 0" /></>,
  hospital: <><path d="M4 20.5V8l8-4.5L20 8v12.5" /><path d="M3 20.5h18" /><path d="M12 9v6M9 12h6" /></>,
  warning: <><path d="M12 4 2.8 19.5h18.4Z" /><path d="M12 10v4.5" /><path d="M12 17.2v.1" /></>,
  note: <><path d="M6 3.5h8l4 4v13H6Z" /><path d="M14 3.5v4h4" /><path d="M9 12h6M9 15.5h6" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>,
  camera: <><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.3L9.5 4.8h5L16.2 7h2.3A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5Z" /><circle cx="12" cy="12.8" r="3.3" /></>,
  box: <><path d="m12 3.5 8 4v9l-8 4-8-4v-9Z" /><path d="m4 7.5 8 4 8-4M12 11.5v9" /></>,
  snow: <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6.5l2.5-2M9.5 19.5l2.5-2 2.5 2" />,
  bag: <><rect x="3.5" y="8" width="17" height="12" rx="2.5" /><path d="M8.5 8V6.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V8" /><path d="M3.5 13h17" /></>,
  chat: <path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 17 16h-6.5l-4.5 4v-4h0a1.5 1.5 0 0 1-1.5-1.5Z" />,
  cup: <><path d="M5 9h11v5.5a4.5 4.5 0 0 1-4.5 4.5h-2A4.5 4.5 0 0 1 5 14.5Z" /><path d="M16 10.5h1.3a2.3 2.3 0 0 1 0 4.6H16" /><path d="M8.5 3.5c-.8 1 .8 2 0 3M12 3.5c-.8 1 .8 2 0 3" /></>,
  pill: <><rect x="3.3" y="8.5" width="17.4" height="7" rx="3.5" transform="rotate(-40 12 12)" /><path d="m9.5 9 5 6" /></>,
  calendar: <><rect x="4" y="5.5" width="16" height="15" rx="2.5" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></>,
  basket: <><path d="M3.5 9.5h17l-1.8 9a2 2 0 0 1-2 1.5H7.3a2 2 0 0 1-2-1.5Z" /><path d="m8 9.5 3-5.5M16 9.5l-3-5.5M9 13.5v3M15 13.5v3" /></>,
  bowl: <><path d="M3.5 11.5h17a8.5 8.5 0 0 1-17 0Z" /><path d="M9 20h6" /><path d="M9.5 8.5c-.8-1.2.8-2.2 0-3.5M14.5 8.5c-.8-1.2.8-2.2 0-3.5" /></>,
  pan: <><circle cx="10" cy="13" r="6.5" /><path d="m15 17.5 5.5 3" /><circle cx="10" cy="13" r="2" /></>,
  wind: <path d="M3.5 9h11a2.5 2.5 0 1 0-2.5-2.5M3.5 13h15a2.5 2.5 0 1 1-2.5 2.5M3.5 17h7" />,
  chef: <><path d="M7.5 14.5A4 4 0 0 1 8 6.6a4.5 4.5 0 0 1 8 0 4 4 0 0 1 .5 7.9Z" /><path d="M7.5 14.5v5h9v-5M7.5 17h9" /></>,
  sparkle: <path d="M12 3.5c.6 4.4 2.6 6.4 7 7-4.4.6-6.4 2.6-7 7-.6-4.4-2.6-6.4-7-7 4.4-.6 6.4-2.6 7-7Z" />,
  bookmark: <path d="M7 3.5h10a1.5 1.5 0 0 1 1.5 1.5v15.5L12 16.5l-6.5 4V5A1.5 1.5 0 0 1 7 3.5Z" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  heart: <path d="M12 20s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20Z" />,
  clock: <><circle cx="12" cy="12.5" r="7.5" /><path d="M12 8.5v4l2.8 1.8" /><path d="M5 4.5 3 6.5M19 4.5l2 2" /></>,
  timer: <><circle cx="12" cy="13.5" r="7" /><path d="M12 13.5V10" /><path d="M10 3.5h4" /><path d="M12 3.5v3" /></>,
  hourglass: <><path d="M6.5 3.5h11M6.5 20.5h11" /><path d="M7.5 3.5c0 5 4.5 5.5 4.5 8.5s-4.5 3.5-4.5 8.5M16.5 3.5c0 5-4.5 5.5-4.5 8.5s4.5 3.5 4.5 8.5" /></>,
  egg: <path d="M12 3.5c3.6 0 6.5 6 6.5 10a6.5 6.5 0 0 1-13 0c0-4 2.9-10 6.5-10Z" />,
  sofa: <><path d="M5.5 11V8.5a2.5 2.5 0 0 1 2.5-2.5h8a2.5 2.5 0 0 1 2.5 2.5V11" /><path d="M3.5 13a2 2 0 0 1 4 0v1.5h9V13a2 2 0 0 1 4 0v4.5h-17Z" /><path d="M5.5 17.5v2M18.5 17.5v2" /></>,
  dove: <><path d="M3.5 13.5c4 0 6-1.5 8-5 1-2 2.5-3.5 4.5-3.5 1.6 0 2.5 1 3 2l1.5.5-1.5 1c0 5-3.5 9-9 9-3 0-5-1.5-6.5-4Z" /><path d="M10 12.5c2 .5 3.5 0 5-1.5" /></>,
  car: <><path d="M4.5 16.5v-4l2-5a2 2 0 0 1 1.9-1.3h7.2a2 2 0 0 1 1.9 1.3l2 5v4" /><path d="M3.5 16.5h17v2h-17Z" /><path d="M4.5 12.5h15" /><circle cx="7.5" cy="14.5" r=".3" /><circle cx="16.5" cy="14.5" r=".3" /></>,
  stop: <><path d="M8.3 3.5h7.4l4.8 4.8v7.4l-4.8 4.8H8.3l-4.8-4.8V8.3Z" /><path d="M8.5 12h7" /></>,
  dish: <><ellipse cx="12" cy="12" rx="8.5" ry="5" /><path d="M3.5 12v1.5c0 2.8 3.8 5 8.5 5s8.5-2.2 8.5-5V12" /><circle cx="10" cy="11.5" r="1.2" /><circle cx="14" cy="12.5" r="1" /></>,
  tube: <><path d="M9 3.5h6M10 3.5v13.5a2 2 0 0 0 4 0V3.5" /><path d="M10 11.5h4" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>,
  olive: <><path d="M4 20c4-4 8-6 16-8" /><ellipse cx="9.5" cy="12" rx="2" ry="3.2" transform="rotate(-30 9.5 12)" /><ellipse cx="15" cy="8.5" rx="2" ry="3.2" transform="rotate(-50 15 8.5)" /></>,
  greens: <><path d="M12 20.5V10" /><path d="M12 20.5c-5 0-8-3.5-8-8.5 3.5 0 8 2 8 8.5ZM12 20.5c5 0 8-3.5 8-8.5-3.5 0-8 2-8 8.5Z" /><path d="M12 13c-2-2-2-6.5 0-9.5 2 3 2 7.5 0 9.5Z" /></>,
  fish: <><path d="M3.5 12c3-4.5 8.5-6 13-2.5l4-2.5v10l-4-2.5c-4.5 3.5-10 2-13-2.5Z" /><circle cx="8" cy="11.3" r=".4" /></>,
  berries: <><circle cx="8.5" cy="14.5" r="3.5" /><circle cx="15.5" cy="15" r="3.5" /><circle cx="12" cy="9" r="3.5" /><path d="M12 5.5V3.5" /></>,
  grain: <><path d="M12 21V6" /><path d="M12 9c-2.5 0-3.5-2-3.5-4 2.5 0 3.5 2 3.5 4ZM12 9c2.5 0 3.5-2 3.5-4-2.5 0-3.5 2-3.5 4ZM12 14c-2.5 0-3.5-2-3.5-4 2.5 0 3.5 2 3.5 4ZM12 14c2.5 0 3.5-2 3.5-4-2.5 0-3.5 2-3.5 4ZM12 19c-2.5 0-3.5-2-3.5-4 2.5 0 3.5 2 3.5 4ZM12 19c2.5 0 3.5-2 3.5-4-2.5 0-3.5 2-3.5 4Z" /></>,
  syringe: <><path d="m17 3.5 3.5 3.5M18.8 5.2l-3 3" /><path d="m15.8 8.2-9 9-2.5.5.5-2.5 9-9Z" /><path d="m10 10.5 1.5 1.5M8 12.5 9.5 14M3.5 20.5l1.3-1.3" /></>,
  rainbow: <><path d="M3 18a9 9 0 0 1 18 0" /><path d="M6.5 18a5.5 5.5 0 0 1 11 0" /><path d="M10 18a2 2 0 0 1 4 0" /></>,
  hands: <><path d="M12 11s-3.5-2.1-3.5-4.7A2 2 0 0 1 12 5.2a2 2 0 0 1 3.5 1.1C15.5 8.9 12 11 12 11Z" /><path d="M3.5 13.5 7 17c1.3 1.3 3 2 5 2s3.7-.7 5-2l3.5-3.5" /><path d="M7 17V14M17 17v-3" /></>,
  thermometer: <><path d="M10 13.8V5a2 2 0 0 1 4 0v8.8a4 4 0 1 1-4 0Z" /><path d="M12 9v7" /></>,
  bell: <><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15Z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>,
  envelope: <><rect x="3.5" y="6" width="17" height="12.5" rx="2.5" /><path d="m4.5 7.5 7.5 6 7.5-6" /></>,
  pencil: <><path d="m15 4.5 4.5 4.5L9 19.5l-5 1 1-5Z" /><path d="m13 6.5 4.5 4.5" /></>,
  shoe: <><path d="M3.5 17.5V8.5h4l2 3 5 1.5c3 .8 6 1.8 6 4.5H3.5Z" /><path d="M3.5 17.5h17M9.5 12l1.5-1.5M12 13l1.5-1.5" /></>,
  // Faces for mood and sleep quality
  faceGood: <><circle cx="12" cy="12" r="8.5" /><path d="M8.5 13.5a4 4 0 0 0 7 0" /><path d="M9 9.8v.4M15 9.8v.4" /></>,
  faceCalm: <><circle cx="12" cy="12" r="8.5" /><path d="M9 14.2c1.8 1.2 4.2 1.2 6 0" /><path d="M7.8 10.2c.8-.6 1.7-.6 2.4 0M13.8 10.2c.8-.6 1.7-.6 2.4 0" /></>,
  faceOkay: <><circle cx="12" cy="12" r="8.5" /><path d="M9 14.5h6" /><path d="M9 9.8v.4M15 9.8v.4" /></>,
  faceLow: <><circle cx="12" cy="12" r="8.5" /><path d="M8.8 15.5a4 4 0 0 1 6.4 0" /><path d="M9 9.8v.4M15 9.8v.4" /></>,
  faceHard: <><circle cx="12" cy="12" r="8.5" /><path d="M8.8 15.8a4 4 0 0 1 6.4 0" /><path d="m8 8.8 2 1.2M16 8.8l-2 1.2" /></>,
};

/** Emoji the app used to use, mapped to the drawn icon that replaces each one. */
const FROM_EMOJI: Record<string, string> = {
  "🌿": "leaf", "🌱": "sprout", "📞": "phone", "📈": "chart", "🩸": "blood", "💧": "drop", "🌙": "moon",
  "🤝": "people", "⚖️": "scales", "⚖": "scales", "👟": "shoe", "🩺": "stethoscope", "🌸": "flower", "🏥": "hospital",
  "⚠️": "warning", "⚠": "warning", "📝": "note", "🔒": "lock", "📷": "camera", "📦": "box", "❄": "snow", "❄︎": "snow",
  "👜": "bag", "💼": "bag", "💬": "chat", "☕": "cup", "💊": "pill", "🗓️": "calendar", "📅": "calendar", "🛒": "basket",
  "🥗": "bowl", "🥣": "bowl", "🍲": "bowl", "🍳": "pan", "💨": "wind", "👩‍🍳": "chef", "✨": "sparkle", "✦": "sparkle",
  "💛": "heart", "🤍": "heart", "♥": "heart", "❤": "heart", "💙": "heart", "⏰": "clock", "⏱": "timer", "⏱️": "timer",
  "⏳": "hourglass", "🥚": "egg", "🛋️": "sofa", "🕊️": "dove", "🚗": "car", "🛑": "stop", "🧫": "dish", "🧪": "tube",
  "☀️": "sun", "🫒": "olive", "🥬": "greens", "🐟": "fish", "🫐": "berries", "🌾": "grain", "💉": "syringe", "🌈": "rainbow",
  "🫶": "hands", "🌡": "thermometer", "💌": "envelope", "😊": "faceGood", "☺": "faceGood", "😌": "faceCalm", "😐": "faceOkay",
  "😔": "faceLow", "😣": "faceHard",
};

/** Each icon's own soft colour, so they brighten the page a little. */
const PINK = "#c2697a", SAGE = "#6f8a4a", BLUE = "#5b8db0", LILAC = "#7d72b3", AMBER = "#c0893a", CLAY = "#b5704f", RED = "#b5525f";
const TONE: Record<string, string> = {
  heart: PINK, blood: PINK, flower: PINK, hands: PINK, envelope: PINK, egg: AMBER, calendar: PINK, people: PINK, dove: LILAC,
  leaf: SAGE, sprout: SAGE, greens: SAGE, olive: SAGE, grain: AMBER, stethoscope: SAGE, scales: SAGE, steps: SAGE, shoe: SAGE, bowl: SAGE,
  drop: BLUE, snow: BLUE, fish: BLUE, wind: BLUE, cup: CLAY, thermometer: BLUE, hospital: BLUE, phone: BLUE, car: BLUE,
  moon: LILAC, sparkle: LILAC, dish: LILAC, tube: LILAC, berries: LILAC, rainbow: LILAC, chat: LILAC, hourglass: LILAC, bell: LILAC,
  sun: AMBER, chart: AMBER, clock: AMBER, timer: AMBER, pan: AMBER, chef: AMBER, basket: AMBER, box: AMBER, note: AMBER, pencil: AMBER,
  bag: CLAY, camera: CLAY, lock: CLAY, pill: CLAY, sofa: CLAY, syringe: CLAY,
  warning: RED, stop: RED,
  faceGood: "#6f8f4a", faceCalm: "#8a9e62", faceOkay: "#c0963f", faceLow: "#5f86a8", faceHard: "#c06676",
};

export function hasIcon(name?: string) {
  return !!name && (name in P || name in FROM_EMOJI);
}

/** Coloured by default; pass color="inherit" to follow the text colour (e.g. on a dark button). */
export function Icon({ name, size = 20, stroke = 1.8, style, title, color }: { name: string; size?: number; stroke?: number; style?: CSSProperties; title?: string; color?: string }) {
  const key = name in P ? name : FROM_EMOJI[name];
  if (!key) return <span aria-hidden="true">{name}</span>;
  const ink = color === "inherit" ? "currentColor" : color ?? TONE[key] ?? "currentColor";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={ink}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      aria-label={title}
      style={{ display: "inline-block", flex: "none", verticalAlign: "-0.2em", ...style }}
    >
      {P[key]}
    </svg>
  );
}

/** An icon in a soft rounded tile, for card headers and list rows. */
export function IconTile({ name, size = 38, bg = "#f3f0e4", ink, radius = 12 }: { name: string; size?: number; bg?: string; ink?: string; radius?: number }) {
  return (
    <span aria-hidden="true" style={{ display: "grid", placeItems: "center", width: size, height: size, borderRadius: radius, background: bg, color: ink, flex: "none" }}>
      <Icon name={name} size={Math.round(size * 0.55)} color={ink} />
    </span>
  );
}
