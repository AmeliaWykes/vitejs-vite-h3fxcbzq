/**
 * Reads the "Our path to a family" answers in About me, so parts of the app that
 * assume sperm from a partner can be hidden or reworded for donor sperm,
 * same-sex couples and people doing it on their own.
 */
import { useEffect, useState } from "react";

const DONOR_SPERM = ["Donor sperm", "Donor embryos", "Same-sex couple (two women)", "Solo parent by choice"];

function reasons(): string[] {
  try {
    const p = JSON.parse(localStorage.getItem("ivf-profile") || "{}");
    return Array.isArray(p?.reasons) ? p.reasons : [];
  } catch {
    return [];
  }
}

/** Guides written for couples: left out of suggestions for someone doing this on their own. */
export const COUPLE_ONLY_ARTICLES = ["talking-together", "intimacy"];

export interface Journey {
  /** No partner's sperm involved: donor sperm or embryos, two women, or solo. */
  donorSperm: boolean;
  /** Doing it on their own. */
  solo: boolean;
}

export function getJourney(): Journey {
  const r = reasons();
  return {
    donorSperm: r.some((x) => DONOR_SPERM.includes(x)),
    solo: r.includes("Solo parent by choice"),
  };
}

export function useJourney(): Journey {
  const [j, setJ] = useState(getJourney);
  useEffect(() => {
    const refresh = () => setJ(getJourney());
    window.addEventListener("ivf-sync-changed", refresh);
    window.addEventListener("ivf-profile-changed", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("ivf-sync-changed", refresh);
      window.removeEventListener("ivf-profile-changed", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return j;
}
