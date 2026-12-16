import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { isModerator, listPendingPhotos, listReports } from "../lib/forum";
import { listTesterRequests } from "../lib/testers";
import { listFeedback } from "../lib/feedback";
import { listLeavingReasons } from "../lib/leaving";

/**
 * Home page, moderators only: anything in Moderator tools that's waiting,
 * with a link straight to it. Hidden when there's nothing to do.
 */
export const MOD_OPEN_KEY = "hb-open-mod"; // which Account sheet to open on arrival
export const SEEN_FEEDBACK_KEY = "hb-mod-seen-feedback";
export const SEEN_LEAVING_KEY = "hb-mod-seen-leaving";

export function markSeen(key: string) {
  try {
    localStorage.setItem(key, new Date().toISOString());
  } catch {
    /* ignore */
  }
}
function seenAt(key: string): number {
  try {
    return Date.parse(localStorage.getItem(key) || "") || 0;
  } catch {
    return 0;
  }
}

interface Item {
  id: string;
  icon: string;
  text: string;
  go: () => void;
}

const openAccountSheet = (sheet: "testers" | "feedback" | "leaving") => {
  try {
    sessionStorage.setItem(MOD_OPEN_KEY, sheet);
  } catch {
    /* ignore */
  }
  window.location.hash = "#/account/mod";
  window.scrollTo({ top: 0 });
};
const openForumMod = () => {
  try {
    sessionStorage.removeItem("hb-mod-from");
  } catch {
    /* ignore */
  }
  window.location.hash = "#/forum/mod";
  window.scrollTo({ top: 0 });
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function ModeratorAlerts() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    let live = true;
    const load = async () => {
      if (!(await isModerator())) return;
      const [requests, feedback, leaving, reports, photos] = await Promise.all([
        listTesterRequests().catch(() => null),
        listFeedback().catch(() => null),
        listLeavingReasons().catch(() => null),
        listReports().catch(() => []),
        listPendingPhotos().catch(() => []),
      ]);
      const out: Item[] = [];
      const newRequests = (requests ?? []).filter((r) => r.status === "new").length;
      if (newRequests) out.push({ id: "testers", icon: "envelope", text: `${plural(newRequests, "new person", "new people")} on the waiting list`, go: () => openAccountSheet("testers") });
      const reported = new Set(reports.map((r) => r.post_id ?? `r:${r.reply_id}`)).size;
      if (reported) out.push({ id: "reports", icon: "warning", text: `${plural(reported, "forum report", "forum reports")} to check`, go: openForumMod });
      if (photos.length) out.push({ id: "photos", icon: "camera", text: `${plural(photos.length, "forum photo", "forum photos")} to check`, go: openForumMod });
      const fbSeen = seenAt(SEEN_FEEDBACK_KEY);
      const newFeedback = (feedback ?? []).filter((f) => Date.parse(f.created_at) > fbSeen).length;
      if (newFeedback) out.push({ id: "feedback", icon: "chat", text: `${plural(newFeedback, "new piece of feedback", "new pieces of feedback")}`, go: () => openAccountSheet("feedback") });
      const lvSeen = seenAt(SEEN_LEAVING_KEY);
      const newLeaving = (leaving ?? []).filter((l) => Date.parse(l.created_at) > lvSeen).length;
      if (newLeaving) out.push({ id: "leaving", icon: "note", text: `${plural(newLeaving, "new reason for leaving", "new reasons for leaving")}`, go: () => openAccountSheet("leaving") });
      if (live) setItems(out);
    };
    void load();
    const onVisible = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  if (!items.length) return null;
  return (
    <section
      aria-labelledby="mod-alerts-title"
      style={{ padding: "14px 16px", borderRadius: 22, background: "#fffdf9", border: "1px solid rgba(166, 93, 104, 0.22)" }}
    >
      <p id="mod-alerts-title" style={{ margin: "0 0 8px", fontSize: 12, fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "#a65d68" }}>
        Moderator · waiting for you
      </p>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 6 }}>
        {items.map((it) => (
          <li key={it.id}>
            <button
              type="button"
              onClick={it.go}
              style={{
                display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 44, padding: "6px 4px", border: "none",
                background: "none", font: "inherit", fontSize: "0.95rem", color: "#33291f", textAlign: "left", cursor: "pointer",
              }}
            >
              <span aria-hidden="true" style={{ flex: "0 0 auto", width: 34, height: 34, borderRadius: "50%", display: "grid", placeItems: "center", background: "#fbeff0", color: "#a65d68" }}>
                <Icon name={it.icon} size={17} color="#a65d68" />
              </span>
              <span style={{ flex: 1, fontWeight: 600 }}>{it.text}</span>
              <span aria-hidden="true" style={{ color: "#a65d68", fontWeight: 800 }}>›</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
