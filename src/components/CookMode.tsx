import { Icon } from "./Icon";
import { useEffect, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { getCookingWords, type Recipe } from "../data/recipes";

const DISPLAY = "'DM Serif Text', Georgia, serif";
const SANS = "'DM Sans', ui-sans-serif, system-ui, sans-serif";

interface WakeLockLike {
  release: () => Promise<void>;
}

/** Keeps the phone screen on while cooking, where the browser allows it. */
function useScreenAwake() {
  useEffect(() => {
    let lock: WakeLockLike | null = null;
    let cancelled = false;
    const request = async () => {
      try {
        const nav = navigator as Navigator & { wakeLock?: { request: (type: "screen") => Promise<WakeLockLike> } };
        if (nav.wakeLock && document.visibilityState === "visible") {
          const l = await nav.wakeLock.request("screen");
          if (cancelled) void l.release();
          else lock = l;
        }
      } catch {
        /* not supported or not allowed: the screen just follows its normal timeout */
      }
    };
    void request();
    const onVisible = () => {
      if (document.visibilityState === "visible") void request();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      if (lock) void lock.release().catch(() => {});
    };
  }, []);
}

interface CookModeProps {
  recipe: Recipe;
  accent: string;
  soft: string;
  onClose: () => void;
}

export default function CookMode({ recipe, accent, soft, onClose }: CookModeProps) {
  // Screen 0 is "get everything ready", then one screen per step, then "all done".
  const total = recipe.method.length + 2;
  const [screen, setScreen] = useState(0);
  const [gathered, setGathered] = useState<Set<number>>(new Set());

  useScreenAwake();

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") setScreen((s) => Math.min(s + 1, total - 1));
      if (e.key === "ArrowLeft") setScreen((s) => Math.max(s - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, total]);

  const isReady = screen === 0;
  const isDone = screen === total - 1;
  const stepIndex = screen - 1;
  const stepText = !isReady && !isDone ? recipe.method[stepIndex] : "";
  const words = stepText ? getCookingWords(stepText) : [];
  const progress = screen / (total - 1);

  const toggleGathered = (i: number) =>
    setGathered((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  const navButton = (primary: boolean): CSSProperties => ({
    flex: 1,
    padding: "16px 12px",
    borderRadius: 18,
    border: primary ? "none" : "1px solid rgba(125,129,93,0.25)",
    background: primary ? "#33291f" : "rgba(255,255,255,0.8)",
    color: primary ? "#fbf8f2" : "#33291f",
    fontFamily: SANS,
    fontSize: "1.05rem",
    fontWeight: 700,
    cursor: "pointer",
  });

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Cooking ${recipe.title}`}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        background: "linear-gradient(180deg, #fbf8f2 0%, #f1f1e7 100%)",
        display: "flex",
        flexDirection: "column",
        fontFamily: SANS,
        color: "#4a3f33",
      }}
    >
      <div style={{ maxWidth: 600, width: "100%", margin: "0 auto", padding: "18px 20px 0", boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ margin: 0, fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: accent }}>
              {isReady ? "Get ready" : isDone ? "All done" : `Step ${stepIndex + 1} of ${recipe.method.length}`}
            </p>
            <p style={{ margin: "2px 0 0", fontSize: "0.92rem", color: "#766858", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {recipe.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cooking mode"
            style={{
              width: 44,
              height: 44,
              borderRadius: "50%",
              border: "1px solid rgba(125,129,93,0.25)",
              background: "rgba(255,255,255,0.8)",
              fontSize: "1.2rem",
              color: "#33291f",
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>
        <div style={{ height: 6, borderRadius: 999, background: "rgba(125,129,93,0.15)", overflow: "hidden" }}>
          <div style={{ width: `${progress * 100}%`, height: "100%", background: accent, borderRadius: 999, transition: "width 0.3s ease" }} />
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto" }}>
        <div style={{ maxWidth: 600, margin: "0 auto", padding: "28px 20px 20px", boxSizing: "border-box" }}>
          {isReady && (
            <>
              <h2 style={{ fontFamily: DISPLAY, fontSize: "1.7rem", fontWeight: 600, lineHeight: 1.25, margin: "0 0 8px", color: "#33291f" }}>
                Get everything out first
              </h2>
              <p style={{ margin: "0 0 18px", fontSize: "1rem", lineHeight: 1.6, color: "#766858" }}>
                Tick things off as you find them. It makes the cooking much calmer.
              </p>
              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {recipe.ingredients.map((item, i) => {
                  const done = gathered.has(i);
                  return (
                    <li key={i}>
                      <button
                        type="button"
                        onClick={() => toggleGathered(i)}
                        aria-pressed={done}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 14,
                          width: "100%",
                          padding: "13px 0",
                          border: "none",
                          borderBottom: "1px solid rgba(125,129,93,0.15)",
                          background: "none",
                          textAlign: "left",
                          cursor: "pointer",
                          fontFamily: SANS,
                          fontSize: "1.08rem",
                          lineHeight: 1.45,
                          color: done ? "#a09382" : "#33291f",
                          textDecoration: done ? "line-through" : "none",
                        }}
                      >
                        <span
                          aria-hidden="true"
                          style={{
                            flex: "0 0 26px",
                            height: 26,
                            borderRadius: 8,
                            border: `2px solid ${done ? "#7d815d" : "#c9c3b4"}`,
                            background: done ? "#7d815d" : "transparent",
                            display: "grid",
                            placeItems: "center",
                            color: "#fff",
                            fontSize: "0.85rem",
                          }}
                        >
                          {done ? "✓" : ""}
                        </span>
                        {item}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {!isReady && !isDone && (
            <>
              <div
                aria-hidden="true"
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  background: soft,
                  color: accent,
                  fontFamily: DISPLAY,
                  fontSize: "1.5rem",
                  fontWeight: 600,
                  marginBottom: 20,
                }}
              >
                {stepIndex + 1}
              </div>
              <p style={{ fontSize: "1.45rem", lineHeight: 1.55, color: "#33291f", margin: "0 0 24px" }}>{stepText}</p>
              {words.length > 0 && (
                <div style={{ padding: "16px 18px", borderRadius: 18, background: soft, border: "1px solid rgba(125,129,93,0.15)" }}>
                  <p style={{ margin: "0 0 8px", fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: accent }}>
                    What this means
                  </p>
                  {words.map((w) => (
                    <p key={w.term} style={{ margin: "0 0 8px", fontSize: "0.98rem", lineHeight: 1.6 }}>
                      <strong style={{ color: "#33291f" }}>{w.term}:</strong> {w.meaning}
                    </p>
                  ))}
                </div>
              )}
            </>
          )}

          {isDone && (
            <div style={{ textAlign: "center", paddingTop: 30 }}>
              <div aria-hidden="true" style={{ fontSize: "3rem", marginBottom: 12, color: accent }}>
                <Icon name="heart" size={48} stroke={1.5} />
              </div>
              <h2 style={{ fontFamily: DISPLAY, fontSize: "1.8rem", fontWeight: 600, margin: "0 0 10px", color: "#33291f" }}>
                You did it
              </h2>
              <p style={{ fontSize: "1.05rem", lineHeight: 1.6, color: "#766858", margin: "0 auto", maxWidth: 360 }}>
                Made with care. That means more than you know.
              </p>
              {recipe.tip && (
                <p style={{ fontFamily: DISPLAY, fontStyle: "italic", fontSize: "1rem", lineHeight: 1.6, color: "#4a3f33", margin: "22px auto 0", maxWidth: 400 }}>
                  {recipe.tip}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <div style={{ maxWidth: 600, width: "100%", margin: "0 auto", padding: "12px 20px calc(18px + env(safe-area-inset-bottom))", boxSizing: "border-box", display: "flex", gap: 12 }}>
        {screen > 0 && (
          <button type="button" onClick={() => setScreen((s) => s - 1)} style={navButton(false)}>
            ← Back
          </button>
        )}
        {isDone ? (
          <button type="button" onClick={onClose} style={navButton(true)}>
            Finish
          </button>
        ) : (
          <button type="button" onClick={() => setScreen((s) => s + 1)} style={navButton(true)}>
            {isReady ? "Start cooking →" : screen === total - 2 ? "Finish →" : "Next step →"}
          </button>
        )}
      </div>
    </div>,
    document.body,
  );
}
