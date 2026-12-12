import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { openSection } from "./Minimise";
import { theirLatestNote } from "./HomePartnerNote";
import { TOGETHER_EVENT, readLoveForMe, readNeeds, readTheirCheckin } from "../lib/together";

/**
 * A small banner at the top of the home page when the other person has left
 * something new: a note, what they need today, or a "thinking of you". Tapping
 * it opens and scrolls to the "You & …" section. Remembered on this phone only.
 */
const SEEN_KEY = "together-seen";
type Seen = { note?: string; needs?: string; love?: string; checkin?: string };

function readSeen(): Seen {
  try {
    const v = JSON.parse(localStorage.getItem(SEEN_KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

function joinParts(parts: string[]) {
  if (parts.length < 2) return parts[0] ?? "";
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

export default function HomeTogetherNudge({ otherName }: { otherName?: string }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const refresh = () => setTick((n) => n + 1);
    window.addEventListener(TOGETHER_EVENT, refresh);
    window.addEventListener("ivf-sync-changed", refresh);
    return () => {
      window.removeEventListener(TOGETHER_EVENT, refresh);
      window.removeEventListener("ivf-sync-changed", refresh);
    };
  }, []);

  const note = theirLatestNote();
  const needs = readNeeds().theirs;
  const love = readLoveForMe();
  const checkin = readTheirCheckin();
  const seen = readSeen();
  const isNew = (at?: string, last?: string) => !!at && (!last || at > last);
  const fresh = {
    note: isNew(note?.at, seen.note),
    needs: isNew(needs?.at, seen.needs),
    love: isNew(love?.at, seen.love),
    checkin: isNew(checkin?.at, seen.checkin),
  };
  const parts = [
    fresh.note && "left you a note",
    fresh.checkin && "checked in",
    fresh.needs && "shared what they need today",
    fresh.love && "is thinking of you",
  ].filter(Boolean) as string[];
  if (!parts.length) return null;

  const name = otherName?.trim() || note?.name || needs?.name || love?.name || checkin?.name || "Your supporter";
  const Name = name.charAt(0).toUpperCase() + name.slice(1);

  const markSeen = () => {
    try {
      localStorage.setItem(SEEN_KEY, JSON.stringify({ note: note?.at || seen.note, needs: needs?.at || seen.needs, love: love?.at || seen.love, checkin: checkin?.at || seen.checkin }));
    } catch {
      /* storage blocked */
    }
    setTick((n) => n + 1);
  };
  const open = () => {
    markSeen();
    openSection("together");
    window.setTimeout(() => document.getElementById("section-together")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  return (
    <div className="together-nudge">
      <button type="button" className="together-nudge__main" onClick={open}>
        <span className="together-nudge__icon" aria-hidden="true">
          <Icon name={fresh.note ? "envelope" : "heart"} size={18} />
        </span>
        <span className="together-nudge__text">
          <strong>{Name} {joinParts(parts)}</strong>
          <span>Tap to see</span>
        </span>
        <span className="together-nudge__arrow" aria-hidden="true">›</span>
      </button>
      <button type="button" className="together-nudge__close" onClick={markSeen} aria-label="Dismiss">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
      <style>{`
        .together-nudge {
          display: flex; align-items: center; gap: 4px; padding: 4px 4px 4px 0; border-radius: 22px;
          background: linear-gradient(160deg, #fbefee 0%, #fdf8f2 100%);
          border: 1px solid rgba(181, 99, 111, 0.2);
          box-shadow: 0 10px 24px -20px rgba(120, 60, 60, 0.5);
        }
        .together-nudge__main {
          flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; min-height: 60px; padding: 8px 6px 8px 12px;
          border: none; background: none; font: inherit; text-align: left; cursor: pointer;
        }
        .together-nudge__icon { flex: none; width: 38px; height: 38px; display: grid; place-items: center; border-radius: 50%; background: #fffdf9; box-shadow: 0 4px 12px -8px rgba(181, 99, 111, 0.6); }
        .together-nudge__text { flex: 1; min-width: 0; display: grid; gap: 1px; }
        .together-nudge__text strong { font-size: 0.95rem; line-height: 1.35; color: #33291f; }
        .together-nudge__text span { font-size: 0.8rem; color: #8a6a66; }
        .together-nudge__arrow { color: #a65d68; font-size: 1.4rem; }
        .together-nudge__close { flex: none; width: 40px; height: 40px; display: grid; place-items: center; border: none; border-radius: 50%; background: none; color: #a08a6e; cursor: pointer; }
      `}</style>
    </div>
  );
}
