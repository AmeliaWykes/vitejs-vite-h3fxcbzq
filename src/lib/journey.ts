/**
 * Reads the "Our path to a family" answers in About me, so parts of the app that
 * assume sperm from a partner can be hidden or reworded for donor sperm,
 * same-sex couples and people doing it on their own.
 */
import { useEffect, useState } from "react";

const DONOR_SPERM = ["Donor sperm", "Donor embryos", "Same-sex couple (two women)", "Solo parent by choice"];

function profile(): { reasons?: unknown; treatmentType?: unknown; surrogateName?: unknown } {
  try {
    const p = JSON.parse(localStorage.getItem("ivf-profile") || "{}");
    return p && typeof p === "object" ? p : {};
  } catch {
    return {};
  }
}

function reasons(): string[] {
  const r = profile().reasons;
  return Array.isArray(r) ? r : [];
}

/**
 * Surrogacy (built mainly for two men) is switched off for now: the "Two men" sign-up
 * choice and the Surrogacy treatment type are hidden. Set to true to turn it back on.
 */
export const SURROGACY_ENABLED = false;

/** Guides written for couples: left out of suggestions for someone doing this on their own. */
export const COUPLE_ONLY_ARTICLES = ["talking-together", "intimacy"];

export interface Journey {
  /** No partner's sperm involved: donor sperm or embryos, two women, or solo. */
  donorSperm: boolean;
  /** Doing it on their own. */
  solo: boolean;
  /** Two men. */
  twoMen: boolean;
  /** Embryos carried by a surrogate: medication and appointments are the surrogate's. */
  surrogacy: boolean;
  /** "Sarah's", or "your surrogate's" when no name is saved. */
  surrogateOwn: string;
}

export function getJourney(): Journey {
  const r = reasons();
  const p = profile();
  const name = typeof p.surrogateName === "string" ? p.surrogateName.trim() : "";
  return {
    donorSperm: r.some((x) => DONOR_SPERM.includes(x)),
    solo: r.includes("Solo parent by choice"),
    twoMen: r.includes("Same-sex couple (two men)"),
    surrogacy: p.treatmentType === "Surrogacy",
    surrogateOwn: name ? `${name}'s` : "your surrogate's",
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
