import { useEffect, useState } from "react";
import { getSyncState } from "../lib/sync";
import { Icon } from "./Icon";
import { TOGETHER_EVENT, amSupporter, readAttendance, setAttendance } from "../lib/together";

type Appt = { id: string; type: string; date: string; time?: string };

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * "I'll be there" on an upcoming appointment. The supporter answers; the
 * person having treatment sees the answer and can ask them to come.
 */
export default function AppointmentAttend({ appt, otherName }: { appt: Appt; otherName: string }) {
  const [, setTick] = useState(0);
  const [justDone, setJustDone] = useState(false);
  useEffect(() => {
    const refresh = () => setTick((n) => n + 1);
    window.addEventListener(TOGETHER_EVENT, refresh);
    window.addEventListener("ivf-sync-changed", refresh);
    return () => {
      window.removeEventListener(TOGETHER_EVENT, refresh);
      window.removeEventListener("ivf-sync-changed", refresh);
    };
  }, []);

  const Them = cap(otherName.trim() || "your partner");
  const supporter = amSupporter();
  const { mine, theirs } = readAttendance(appt.id);
  const online = !!getSyncState().session;
  const set = (s: "yes" | "no" | "ask" | null) => {
    setAttendance(appt, s);
    setJustDone(!!s);
  };

  let body: React.ReactNode;
  if (supporter) {
    const answer = mine && mine.s !== "ask" ? mine.s : null;
    const asked = theirs?.s === "ask" && (!answer || theirs.at > (mine?.at ?? ""));
    body = answer ? (
      <div className="attend-row">
        <span className={`attend-status attend-status--${answer}`}>
          <Icon name={answer === "yes" ? "check" : "calendar"} size={15} color="inherit" />
          {answer === "yes" ? "You'll be there" : "You can't make this one"}
        </span>
        <button type="button" className="attend-link" onClick={() => set(null)}>Change</button>
      </div>
    ) : (
      <>
        <p className="attend-q">{asked ? `${Them} would love you to come. Can you make it?` : "Can you be there?"}</p>
        <div className="attend-btns">
          <button type="button" className="attend-btn attend-btn--yes" onClick={() => set("yes")}>
            <Icon name="check" size={16} color="inherit" /> I'll be there
          </button>
          <button type="button" className="attend-btn" onClick={() => set("no")}>Can't make it</button>
        </div>
      </>
    );
    if (answer && justDone && online) body = <>{body}<p className="attend-hint">{Them} will get a notification.</p></>;
  } else {
    const answer = theirs && theirs.s !== "ask" ? theirs.s : null;
    const askedAt = mine?.s === "ask" ? mine.at : "";
    body = answer && theirs!.at > askedAt ? (
      <span className={`attend-status attend-status--${answer}`}>
        <Icon name={answer === "yes" ? "heart" : "calendar"} size={15} color="inherit" />
        {answer === "yes" ? `${Them} will be there` : `${Them} can't make this one`}
      </span>
    ) : askedAt ? (
      <div className="attend-row">
        <span className="attend-status">Asked {Them}. Waiting to hear back.</span>
        <button type="button" className="attend-link" onClick={() => set(null)}>Undo</button>
      </div>
    ) : (
      <div className="attend-row">
        <span className="attend-status">{Them} hasn't said if they can come</span>
        <button type="button" className="attend-link" onClick={() => set("ask")}>Ask {Them}</button>
      </div>
    );
    if (askedAt && justDone && online) body = <>{body}<p className="attend-hint">{Them} will get a notification.</p></>;
  }

  return (
    <div className="attend">
      {body}
      <style>{`
        .attend { margin-top: 12px; padding: 10px 12px; border-radius: 16px; background: #faf6ee; }
        .attend-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
        .attend-status { display: inline-flex; align-items: center; gap: 6px; font-size: 0.88rem; font-weight: 700; color: #6a5e50; }
        .attend-status--yes { color: #4f6b3a; }
        .attend-status--no { color: #7a6c5c; }
        .attend-q { margin: 0 0 8px; font-size: 0.88rem; font-weight: 700; color: #4a3f33; }
        .attend-btns { display: flex; gap: 8px; flex-wrap: wrap; }
        .attend-btn {
          display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 14px; border-radius: 999px;
          border: 1px solid rgba(160, 138, 110, 0.35); background: #fffdf9; color: #4a3f33; font: inherit; font-size: 0.86rem; font-weight: 700; cursor: pointer;
        }
        .attend-btn--yes { background: #6c7150; border-color: #6c7150; color: #fbf8f2; }
        .attend-link { min-height: 36px; padding: 0; border: none; background: transparent; color: #9a6a2c; font: inherit; font-size: 0.86rem; font-weight: 700; cursor: pointer; }
        .attend-hint { margin: 6px 0 0; font-size: 0.78rem; color: #8a7a68; }
      `}</style>
    </div>
  );
}

/** A one-line summary for the home page, or null when there's nothing to say. */
export function attendLine(apptId: string, otherName: string): { text: string; yes: boolean } | null {
  const Them = cap(otherName.trim() || "your partner");
  const { mine, theirs } = readAttendance(apptId);
  if (amSupporter()) {
    if (mine?.s === "yes") return { text: "You'll be there", yes: true };
    if (theirs?.s === "ask" && mine?.s !== "no") return { text: `${Them} would love you to come`, yes: false };
    return null;
  }
  if (theirs?.s === "yes") return { text: `${Them} will be there`, yes: true };
  return null;
}
