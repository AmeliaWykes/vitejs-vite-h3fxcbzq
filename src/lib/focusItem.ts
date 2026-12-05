/**
 * Jump from one page to a specific item on another (e.g. tapping an appointment on
 * the calendar opens the Appointments page scrolled to that appointment).
 */
import { useEffect } from "react";

const KEY = "ui-focus-item";

export function goToItem(page: "appointments" | "medication", id: string) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ page, id }));
  } catch {
    /* ignore */
  }
  window.location.hash = `#${page}`;
}

/** On the target page: scroll to and briefly highlight the item, if one was asked for. */
export function useFocusItem(page: "appointments" | "medication", ifHidden?: (id: string) => void) {
  useEffect(() => {
    let wanted: { page: string; id: string } | null = null;
    try {
      wanted = JSON.parse(sessionStorage.getItem(KEY) || "null");
      if (wanted?.page === page) sessionStorage.removeItem(KEY);
    } catch {
      return;
    }
    if (!wanted || wanted.page !== page) return;
    const id = wanted.id;
    // Not on screen yet (e.g. in a folded-away "past" list): let the page open it.
    if (!document.querySelector(`[data-focus-id="${CSS.escape(id)}"]`)) ifHidden?.(id);
    const t = window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`[data-focus-id="${CSS.escape(id)}"]`);
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("focus-flash");
      window.setTimeout(() => el.classList.remove("focus-flash"), 2200);
    }, 250);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
