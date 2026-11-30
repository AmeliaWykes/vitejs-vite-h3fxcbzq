import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

import BottomNav from "./components/BottomNav";
import MedicationTracker from "./components/MedicationTracker";
import CalendarPage from "./components/CalendarPage";
import AppointmentTracker from "./components/AppointmentTracker";
import HomeWeekCalendar from './components/HomeWeekCalendar';
import HomeMedicationSummary from "./components/HomeMedicationSummary";
import HomeAppointmentSummary from "./components/HomeAppointmentSummary";
import CommunityPage from "./components/CommunityPage"; 
import IvfGuidePage from "./components/IvfGuidePage";
import EmbryoBank from "./components/EmbryoBank";
import Results from "./components/Results";
import Expenses from "./components/Expenses";
import HomePaymentsDue from "./components/HomePaymentDue";
import HomeStageTracker from './components/HomeStageTracker';
import HomeAffirmation from './components/HomeAffirmation';
import HomeMoodCheckin from './components/HomeMoodCheckin';
import HomePartnerNote from './components/HomePartnerNote';
import HomeKeyDate from './components/HomeKeyDate';
import ArticlePage from "./components/ArticlePage";
import RecipesPage from "./components/RecipesPage";
import { communityArticles } from "./data/communityArticles";

type Page =
  | "home"
  | "about"
  | "medication"
  | "calendar"
  | "appointments"
  | "community"
  | "ivf-guide"
  | "injection-tips"
  | "two-week-wait"
  | "family-friends"
  | "clinic-questions"
  | "recipes";

  const activePages: Page[] = [
    "home",
    "about",
    "medication",
    "calendar",
    "appointments",
    "community",
    "ivf-guide",
    "injection-tips",
    "two-week-wait",
    "family-friends",
    "clinic-questions",
    "recipes",
  ];
  
  interface Profile {
    preferredName: string;
    pronouns: string;
    cycleStage: string;
    cycleDay: string;
    /** The date (YYYY-MM-DD) cycleDay was correct on, so it can count up by itself. */
    cycleDaySetOn: string;
    clinic: string;
    reasons: string[];
    reasonsOther: string;
    stimulationProtocol: string;
    frozenTransferProtocol: string;
  }

const PROFILE_STORAGE_KEY = "ivf-profile";
const MEDICATION_STORAGE_KEY = "ivf-medications";


const emptyProfile: Profile = {
  preferredName: "",
  pronouns: "",
  cycleStage: "",
  cycleDay: "",
  cycleDaySetOn: "",
  clinic: "",
  reasons: [],
reasonsOther: "",
stimulationProtocol: "",
frozenTransferProtocol: "",
};

const cycleStages = [
  "Preparing",
  "Stimulation",
  "Egg collection",
  "Fertilisation",
  "Fresh embryo transfer",
  "Frozen embryo transfer",
  "Two-week wait",
  "Recovery",
];
const stimulationProtocols = [
  "Antagonist protocol",
  "Long agonist protocol",
  "Short agonist / flare protocol",
  "Mild stimulation",
  "Natural-cycle IVF",
  "DuoStim",
  "Not sure",
  "Other",
];

const frozenTransferProtocols = [
  "Natural cycle",
  "Modified natural cycle",
  "Medicated / programmed cycle",
  "Stimulated cycle",
  "Not sure",
  "Other",
];

const pronounOptions = [
  "She/her",
  "He/him",
  "They/them",
  "She/they",
  "He/they",
  "Other",
  "Prefer not to say",

];

type ReasonCategory = {
  label: string;
  options: string[];
};

const REASON_CATEGORIES: ReasonCategory[] = [
  {
    label: "Female Factors",
    options: [
      "PMOS (Polyendorine Metabolic Ovarian Syndrome)",
      "POI (Premature Ovarian Insufficiency)",
      "DOR (Diminished Ovarian Reserve)",
      "Endometriosis",
      "Tubal Factor Infertility",
      "Uterine Fibroids",
      "Uterine Abnormalities",
      "Ovulatory Disorders",
      "Asherman's Syndrome",
    ],
  },
  {
    label: "Male Factors",
    options: [
      "Male Factor Infertility",
      "Oligospermia",
      "Azoospermia",
      "Asthenozoospermia",
      "Teratozoospermia",
      "Previous Vasectomy",
    ],
  },
  {
    label: "Other Medical Factors",
    options: [
      "Advanced Maternal Age",
      "Recurrent Pregnancy Loss (RPL)",
      "Unexplained Infertility",
      "Secondary Infertility",
      "Genetic Condition (PGT)",
      "Previous Cancer Treatment",
    ],
  },
  {
    label: "Family Building Paths",
    options: [
      "Donor Conception",
      "Gestational Surrogacy",
      "Same-Sex Couple (Female)",
      "Same-Sex Couple (Male)",
      "Single Parent by Choice",
      "Transgender/Non-Binary Family Building",
      "Fertility Preservation (elective/social freezing)",
    ],
  },
  {
    label: "Other",
    options: ["Other"],
  },
];

function isPage(value: string): value is Page {
  return [
    "home",
    "about",
    "medication",
    "calendar",
    "appointments",
    "community",
    "ivf-guide",
    "injection-tips",
    "two-week-wait",
    "family-friends",
    "clinic-questions",
    "recipes",
  ].includes(value);
}

function getPageFromHash(): Page {
  if (typeof window === "undefined") {
    return "home";
  }

  const value = window.location.hash
    .replace(/^#\/?/, "")
    .split("/")[0]
    .toLowerCase();

  if (isPage(value) && activePages.includes(value)) {
    return value;
  }

  return "home";
}


const HOME_STYLES = `
  .home-v2 .home-header { align-items: flex-start; margin-bottom: 22px; }
  .home-v2 .eyebrow { color: #9f6d47; font-weight: 700; letter-spacing: 0.16em; font-size: 0.72rem; }
  .home-v2 .home-title { color: #33291f; font-size: clamp(2rem, 8.5vw, 2.6rem); letter-spacing: -0.01em; }
  .home-v2 .affirmation-card { background: none; border: none; padding: 0; margin: 10px 0 0; gap: 0; }
  .home-v2 .affirmation-icon { display: none; }
  .home-v2 .affirmation-text { color: #766858; font-size: 1rem; }
  .home-v2 .header-mark {
    width: 46px; height: 46px; margin-top: 2px;
    background: rgba(255, 253, 249, 0.85);
    border: 1px solid rgba(125, 129, 93, 0.2) !important;
    color: #6c7150;
    box-shadow: 0 6px 16px -10px rgba(51, 41, 31, 0.4);
  }
  .home-v2 .header-mark svg { width: 22px; height: 22px; }

  .home-v2 .home-stack > * { margin-bottom: 16px; }
  .home-v2 .home-stack > *:last-child { margin-bottom: 0; }

  .home-v2 .home-section-title {
    margin: 14px 2px 0;
    font-family: "Lora", Georgia, serif;
    font-size: 1.25rem;
    font-weight: 600;
    color: #33291f;
  }
  .home-v2 .home-stack > .home-section-title { margin-bottom: 12px; }

  /* One card style for everything */
  .home-v2 .journey-card,
  .home-v2 .home-card,
  .home-v2 .mood-checkin-card,
  .home-v2 .home-payments-due {
    border: 1px solid rgba(125, 129, 93, 0.16);
    border-radius: 24px;
    background: rgba(255, 253, 249, 0.85);
    box-shadow: 0 8px 24px -18px rgba(51, 41, 31, 0.35);
  }

  .home-v2 .journey-card {
    padding: 24px 22px 22px;
    background: linear-gradient(155deg, #eef0e3 0%, #fffdf9 62%);
    color: #33291f;
  }
  .home-v2 .journey-card::after { display: none; }
  .home-v2 .journey-art {
    position: absolute; top: -6px; right: -8px;
    width: 150px; height: 132px; pointer-events: none;
  }
  .home-v2 .journey-card-label {
    margin: 0 0 8px; color: #7d815d;
    font-size: 0.72rem; font-weight: 700; letter-spacing: 0.16em;
  }
  .home-v2 .journey-stage { font-size: 1.65rem; max-width: 70%; color: #33291f; }
  .home-v2 .journey-meta { color: #766858; font-weight: 600; max-width: 70%; }
  .home-v2 .journey-tags { position: relative; z-index: 1; display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; max-width: 72%; }
  .home-v2 .journey-tag {
    padding: 4px 10px; border-radius: 999px;
    background: #e7ead9; color: #4f5a2f;
    font-size: 0.78rem; font-weight: 700;
  }
  .home-v2 .journey-link {
    position: relative; z-index: 1; margin-top: 14px; padding: 0;
    border: none; background: none; cursor: pointer;
    font: inherit; font-size: 0.88rem; font-weight: 700; color: #6c7150;
  }
  .home-v2 .journey-button {
    min-height: 40px; margin-top: 18px; padding: 0 18px;
    border: 1px solid rgba(125, 129, 93, 0.35);
    background: #fffdf9; color: #33291f; font-weight: 700;
  }

  .home-v2 .home-grid { gap: 16px; }
  .home-v2 .home-card { padding: 20px; }
  .home-v2 .home-card h3 { color: #33291f; font-size: 1.08rem; }
  .home-v2 .card-icon { border-radius: 50%; width: 38px; height: 38px; }
  .home-v2 .card-icon.sage { background: #e7ead9; color: #5f6544; }
  .home-v2 .card-icon:not(.sage) { background: #f6e6de !important; color: #a0553a !important; }
  .home-v2 .card-link { color: #6c7150; font-weight: 700; font-size: 0.88rem; }

  .home-v2 .home-support-section {
    background: none; border: none; border-radius: 0; padding: 0;
  }
  .home-v2 .home-support-section .home-section-title { margin: 14px 2px 12px; }
  .home-v2 .home-support-grid { gap: 16px; }

  .home-v2 .mood-checkin-card { padding: 18px 16px; }
  .home-v2 .mood-checkin-title {
    margin: 0 0 4px; font-family: "Lora", Georgia, serif;
    font-size: 1.05rem; font-weight: 600; color: #33291f;
  }
  .home-v2 .mood-option {
    border: 1px solid rgba(125, 129, 93, 0.16);
    background: #fbf8f2; border-radius: 16px; min-height: 66px;
  }
  .home-v2 .mood-option:hover { background: #f4efe4; }
  .home-v2 .mood-option--active {
    border-color: #7d815d; background: #eef0e3;
    box-shadow: 0 0 0 2px rgba(125, 129, 93, 0.18);
  }

  .home-v2 .mood-option__label { font-size: 11.5px; }
  .home-v2 .mood-week {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    margin-top: 14px; padding-top: 12px; border-top: 1px solid rgba(125, 129, 93, 0.12);
  }
  .home-v2 .mood-week__label { font-size: 0.8rem; font-weight: 700; color: #766858; }
  .home-v2 .mood-week__days { display: flex; gap: 8px; }
  .home-v2 .mood-week__day { display: flex; flex-direction: column; align-items: center; gap: 3px; }
  .home-v2 .mood-week__dot { width: 14px; height: 14px; border-radius: 50%; border: 1.5px dashed #d8cfbf; box-sizing: border-box; }
  .home-v2 .mood-week__letter { font-size: 10px; font-weight: 700; color: #a09382; }

  .home-v2 .mood-write-box__save {
    background: #33291f !important; color: #fbf8f2 !important;
    border: none !important; border-radius: 999px !important; font-weight: 700;
  }
  .home-v2 .mood-write-box__cancel {
    border-radius: 999px !important; background: #fffdf9 !important;
    border: 1px solid rgba(125, 129, 93, 0.3) !important; color: #33291f !important;
  }

  .home-v2 .support-note {
    margin: 4px 0 0; padding: 4px 8px 0;
    border: none; background: none; border-radius: 0;
  }
  .home-v2 .support-note p {
    margin: 0; text-align: center;
    color: #a09382; font-size: 0.82rem; line-height: 1.55;
  }
`;

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Works out today's cycle day from the day that was entered and when it was entered. */
function currentCycleDay(cycleDay: string, setOn: string): { cycleDay: string; cycleDaySetOn: string } {
  const base = Number(cycleDay);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(setOn);
  if (!cycleDay || !Number.isFinite(base) || !match) {
    return { cycleDay, cycleDaySetOn: cycleDay ? todayKey() : "" };
  }
  const then = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const days = Math.max(0, Math.round((now.getTime() - then.getTime()) / 86400000));
  return { cycleDay: String(base + days), cycleDaySetOn: todayKey() };
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function readProfile(): Profile {
  try {
    const savedProfile = localStorage.getItem(PROFILE_STORAGE_KEY);

    if (!savedProfile) {
      return emptyProfile;
    }

    const parsed = JSON.parse(savedProfile) as Partial<Profile>;

    return {
      preferredName:
        typeof parsed.preferredName === "string"
          ? parsed.preferredName
          : "",
      pronouns:
        typeof parsed.pronouns === "string" ? parsed.pronouns : "",
      cycleStage:
        typeof parsed.cycleStage === "string" ? parsed.cycleStage : "",
      ...currentCycleDay(
        typeof parsed.cycleDay === "string" ||
          typeof parsed.cycleDay === "number"
          ? String(parsed.cycleDay)
          : "",
        typeof parsed.cycleDaySetOn === "string" ? parsed.cycleDaySetOn : "",
      ),
      clinic:
        typeof parsed.clinic === "string" ? parsed.clinic : "",
      reasons:
        Array.isArray(parsed.reasons)
          ? parsed.reasons.filter((r): r is string => typeof r === "string")
          : [],
      reasonsOther:
        typeof parsed.reasonsOther === "string"
          ? parsed.reasonsOther
          : "",
      stimulationProtocol:
        typeof parsed.stimulationProtocol === "string"
          ? parsed.stimulationProtocol
          : "",
      frozenTransferProtocol:
        typeof parsed.frozenTransferProtocol === "string"
          ? parsed.frozenTransferProtocol
          : "",
    };
  } catch {
    return emptyProfile;
  }
}

function readMedicationCount(): number {
  try {
    const savedEntries = localStorage.getItem(MEDICATION_STORAGE_KEY);

    if (!savedEntries) {
      return 0;
    }

    const parsed = JSON.parse(savedEntries);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

export default function App() {
  const [appointmentToEditId, setAppointmentToEditId] = useState<string | null>(
    null
  );
  const [currentPage, setCurrentPage] = useState<Page>(getPageFromHash);
  const [calendarSelectedDateKey, setCalendarSelectedDateKey] =
  useState<string>();
  const [profile, setProfile] = useState<Profile>(readProfile);
  const [profileDraft, setProfileDraft] = useState<Profile>(readProfile);
  const [profileSaved, setProfileSaved] = useState(false);
  const [reasonsDropdownOpen, setReasonsDropdownOpen] = useState(false);
  const [medicationCount, setMedicationCount] = useState(
    readMedicationCount,
  );
  const refreshSavedData = useCallback(() => {
    setProfile(readProfile());
    setMedicationCount(readMedicationCount());
  }, []);

  const advanceCycleStage = (nextStage: string) => {
    const updatedProfile = { ...profile, cycleStage: nextStage };
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updatedProfile));
    setProfile(updatedProfile);
    setProfileDraft(updatedProfile);
  };

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentPage(getPageFromHash());
    };

    const handleStorageChange = () => {
      refreshSavedData();
    };

    const handleFocus = () => {
      refreshSavedData();
    };

    window.addEventListener("hashchange", handleHashChange);
    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, [refreshSavedData]);

  useEffect(() => {
    if (currentPage === "home") {
      refreshSavedData();
    }
  }, [currentPage, refreshSavedData]);

  const navigate = (page: Page) => {
    if (!activePages.includes(page)) {
      return;
    }
  
    setCurrentPage(page);
  
    const nextHash = `#/${page}`;
  
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };
  
  useEffect(() => {
    const handleHashChange = () => {
      setCurrentPage(getPageFromHash());
    };
  
    const handleStorageChange = () => {
      refreshSavedData();
    };
  
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('storage', handleStorageChange);
  
    // optional: run once on mount (safe)
    handleHashChange();
    handleStorageChange();
  
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);
  
  const reasonsDropdownRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        reasonsDropdownRef.current &&
        !reasonsDropdownRef.current.contains(event.target as Node)
      ) {
        setReasonsDropdownOpen(false);
      }
    };
  
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);
  

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const cleanedProfile: Profile = {
      preferredName: profileDraft.preferredName.trim(),
      pronouns: profileDraft.pronouns.trim(),
      cycleStage: profileDraft.cycleStage,
      cycleDay: profileDraft.cycleDay.trim(),
      cycleDaySetOn: profileDraft.cycleDay.trim() ? todayKey() : "",
      clinic: profileDraft.clinic.trim(),
      reasons: profileDraft.reasons,
      reasonsOther: profileDraft.reasons.includes("Other")
        ? profileDraft.reasonsOther.trim()
        : "",
      stimulationProtocol: profileDraft.stimulationProtocol,
      frozenTransferProtocol: profileDraft.frozenTransferProtocol,
    };

    if (!cleanedProfile.preferredName) {
      return;
    }

    localStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify(cleanedProfile),
    );

    setProfile(cleanedProfile);
    setProfileDraft(cleanedProfile);
    setProfileSaved(true);

    window.setTimeout(() => {
      setProfileSaved(false);
    }, 2500);
  };

  const toggleReason = (reason: string) => {
    setProfileDraft((current) => {
      const selectedReasons = current.reasons ?? [];
      const isSelected = selectedReasons.includes(reason);
  
      return {
        ...current,
        reasons: isSelected
          ? selectedReasons.filter((item) => item !== reason)
          : [...selectedReasons, reason],
        reasonsOther:
          reason === "Other" && isSelected
            ? ""
            : current.reasonsOther ?? "",
      };
    });
  
    setProfileSaved(false);
  };
   
  

  return (
    <div className="ivf-app">
      <style>{`
        :root {
          color: #33291f;
          background: #f3efe5;
          font-family: "Nunito Sans", system-ui, -apple-system, BlinkMacSystemFont,
            "Segoe UI", sans-serif;
          font-synthesis: none;
          text-rendering: optimizeLegibility;
        }

        * {
          box-sizing: border-box;
        }

        html {
          min-height: 100%;
          background: #f3efe5;
        }

        body {
          min-width: 320px;
          min-height: 100%;
          margin: 0;
          background:
            radial-gradient(
              circle at 100% 0%,
              rgba(164, 168, 131, 0.22),
              transparent 30%
            ),
            #f3efe5;
          color: #33291f;
        }

        button,
        input,
        select {
          font: inherit;
        }

        button {
          -webkit-tap-highlight-color: transparent;
        }

        .ivf-app {
          min-height: 100vh;
          background:
            radial-gradient(
              circle at -10% 16%,
              rgba(232, 211, 192, 0.42),
              transparent 25%
            ),
            transparent;
        }

        .app-main {
          width: 100%;
          max-width: 680px;
          min-height: 100vh;
          margin: 0 auto;
          padding: 26px 20px 128px;
        }

        .home-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 18px;
          margin-bottom: 24px;
        }

        .eyebrow {
          margin: 0 0 8px;
          color: #766858;
          font-size: 0.73rem;
          font-weight: 800;
          letter-spacing: 0.13em;
          text-transform: uppercase;
        }

        .home-title,
        .page-title {
          margin: 0;
          color: #443725;
          font-family: "Lora", Georgia, serif;
          font-weight: 600;
          line-height: 1.12;
        }

        .home-title {
          font-size: clamp(2rem, 9vw, 3rem);
        }

        .page-title {
          font-size: clamp(1.9rem, 8vw, 2.65rem);
        }

        .home-intro,
        .page-intro {
          max-width: 500px;
          margin: 11px 0 0;
          color: #766858;
          font-size: 0.98rem;
          line-height: 1.65;
        }

        .header-mark {
          width: 58px;
          height: 58px;
          flex: 0 0 auto;
          display: grid;
          place-items: center;
          margin-top: 5px;
          border-radius: 50%;
          background: #dfe1d2;
          color: #623d20;
        }

        .header-mark svg {
          width: 29px;
          height: 29px;
        }
        .home-stack > * {
          margin-bottom: 24px;
        }
        
        .home-stack > *:last-child {
          margin-bottom: 0;
        }
        
        .home-support-section {
          background: #f6f3ee;
          border-radius: 18px;
          padding: 22px 20px;
          border: 1px solid rgba(159, 109, 71, 0.12);
        }
        
        .home-support-title {
          margin: 0 0 14px 0;
          font-family: "Lora", serif;
          font-size: 1.05rem;
          color: #5c5346;
        }
        
        .home-support-grid {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        
        @media (min-width: 640px) {
          .home-support-grid {
            flex-direction: row;
          }
          .home-support-grid > * {
            flex: 1;
          }
        }
        .journey-card {
          position: relative;
          overflow: hidden;
          padding: 27px 25px;
          border: 1px solid rgba(98, 61, 32, 0.12);
          border-radius: 28px;
          background: #8f9b5d;
          color: #33291f;
          box-shadow: 0 18px 40px rgba(68, 55, 37, 0.12);
        }

        .journey-card::after {
          content: "";
          position: absolute;
          right: -52px;
          bottom: -65px;
          width: 180px;
          height: 180px;
          border: 1px solid rgba(51, 41, 31, 0.16);
          border-radius: 50%;
        }

        .journey-card-label {
          position: relative;
          z-index: 1;
          margin: 0 0 15px;
          font-size: 0.75rem;
          font-weight: 900;
          letter-spacing: 0.12em;
          text-transform: uppercase;
        }

        .journey-stage {
          position: relative;
          z-index: 1;
          margin: 0;
          font-family: "Lora", Georgia, serif;
          font-size: 1.75rem;
          font-weight: 600;
          line-height: 1.2;
        }

        .journey-meta {
          position: relative;
          z-index: 1;
          margin: 9px 0 0;
          font-size: 0.95rem;
          font-weight: 700;
        }

        .journey-button {
          position: relative;
          z-index: 1;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 42px;
          margin-top: 21px;
          padding: 0 18px;
          border: 1px solid rgba(51, 41, 31, 0.26);
          border-radius: 999px;
          background: rgba(243, 239, 229, 0.66);
          color: #33291f;
          font-weight: 800;
          cursor: pointer;
        }
        .stage-tracker {
          background: #f6f1ea;
          border: 1px solid #e3d9c9;
          border-radius: 18px;
          padding: 20px 22px;
          margin-bottom: 20px;
        }
        
        .stage-tracker--empty {
          text-align: center;
          color: #7a6f63;
        }
        
        .stage-tracker-label {
          margin: 0 0 4px;
          font-size: 0.8rem;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: #9a8c7a;
        }
        
        .stage-tracker-title {
          margin: 0 0 14px;
          font-family: "Lora", serif;
          font-size: 1.4rem;
          color: #4a3f35;
        }
        
        .stage-tracker-list {
          list-style: none;
          margin: 0;
          padding: 0;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        
        .stage-tracker-checkbox {
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
          font-size: 0.95rem;
          color: #4a3f35;
        }
        
        .stage-tracker-checkbox input {
          width: 18px;
          height: 18px;
          accent-color: #7c9473;
        }
        
        .stage-tracker-checkbox .is-checked {
          text-decoration: line-through;
          color: #9a8c7a;
        }
        
        .stage-tracker-complete {
          margin: 14px 0 0;
          font-weight: 600;
          color: #5f7a55;
        }

        .section-heading {
          margin: 31px 0 15px;
          color: #443725;
          font-family: "Lora", Georgia, serif;
          font-size: 1.42rem;
          font-weight: 600;
        }

        .home-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .home-card {
          min-width: 0;
          padding: 20px;
          border: 1px solid rgba(98, 61, 32, 0.15);
          border-radius: 23px;
          background: rgba(255, 253, 248, 0.72);
          box-shadow: 0 10px 26px rgba(68, 55, 37, 0.07);
        }

        button.home-card {
          width: 100%;
          color: inherit;
          text-align: left;
          cursor: pointer;
        }

        button.home-card:hover {
          border-color: rgba(98, 61, 32, 0.28);
          transform: translateY(-1px);
        }

        .card-icon {
          width: 40px;
          height: 40px;
          display: grid;
          place-items: center;
          margin-bottom: 19px;
          border-radius: 14px;
          background: #e8d3c0;
          color: #623d20;
        }

        .card-icon.sage {
          background: #dfe1d2;
          color: #443725;
        }

        .card-icon svg {
          width: 21px;
          height: 21px;
        }

        .home-card h3 {
          margin: 0;
          color: #443725;
          font-family: "Lora", Georgia, serif;
          font-size: 1.06rem;
          font-weight: 600;
        }

        .home-card p {
          margin: 8px 0 0;
          color: #766858;
          font-size: 0.87rem;
          line-height: 1.5;
        }

        .card-link {
          display: inline-block;
          margin-top: 15px;
          color: #623d20;
          font-size: 0.83rem;
          font-weight: 900;
        }

        .support-note {
          display: flex;
          gap: 15px;
          align-items: flex-start;
          margin-top: 15px;
          padding: 20px;
          border: 1px solid rgba(98, 61, 32, 0.12);
          border-radius: 23px;
          background: #e8d3c0;
        }

        .support-note-dot {
          width: 10px;
          height: 10px;
          flex: 0 0 auto;
          margin-top: 6px;
          border-radius: 50%;
          background: #9f6d47;
        }

        .support-note h3 {
          margin: 0;
          color: #443725;
          font-family: "Lora", Georgia, serif;
          font-size: 1rem;
        }

        .support-note p {
          margin: 6px 0 0;
          color: #623d20;
          font-size: 0.88rem;
          line-height: 1.55;
        }

        .page-header {
          margin-bottom: 24px;
        }

        .profile-card,
        .soon-card {
          padding: 23px;
          border: 1px solid rgba(98, 61, 32, 0.15);
          border-radius: 26px;
          background: rgba(255, 253, 248, 0.76);
          box-shadow: 0 12px 30px rgba(68, 55, 37, 0.08);
        }

        .profile-form {
          display: grid;
          gap: 19px;
        }

        .form-field {
          display: grid;
          gap: 8px;
        }

        .form-field label {
          color: #443725;
          font-size: 0.88rem;
          font-weight: 800;
        }

        .required-mark {
          color: #9f6d47;
        }

        .form-field input,
        .form-field select {
          width: 100%;
          min-height: 50px;
          padding: 0 15px;
          border: 1px solid rgba(98, 61, 32, 0.22);
          border-radius: 15px;
          outline: none;
          background: #f9f6ef;
          color: #33291f;
        }

        .form-field input:focus,
        .form-field select:focus {
          border-color: #7d815d;
          box-shadow: 0 0 0 3px rgba(125, 129, 93, 0.15);
        }

        .form-help {
          margin: -2px 0 0;
          color: #766858;
          font-size: 0.78rem;
          line-height: 1.45;
        }

        .save-button {
          min-height: 50px;
          padding: 0 20px;
          border: 0;
          border-radius: 16px;
          background: #8f9b5d;
          color: #33291f;
          font-weight: 900;
          cursor: pointer;
          box-shadow: 0 8px 18px rgba(68, 55, 37, 0.12);
        }

        .saved-message {
          margin: 0;
          color: #555b3e;
          font-size: 0.88rem;
          font-weight: 800;
          text-align: center;
        }

        .medication-page {
          width: 100%;
        }

        .soon-card {
          text-align: center;
        }

        .soon-card h2 {
          margin: 0;
          color: #443725;
          font-family: "Lora", Georgia, serif;
        }

        .soon-card p {
          margin: 10px 0 0;
          color: #766858;
          line-height: 1.6;
        }

        @media (max-width: 410px) {
          .app-main {
            padding-right: 16px;
            padding-left: 16px;
          }

          .home-grid {
            grid-template-columns: 1fr;
          }

          .home-card {
            padding: 18px;
          }
          .field-hint {
            margin: 0.15rem 0 0.6rem;
            font-size: 0.85rem;
            color: #8a8275;
          }
          
          /* Closes the first mobile media rule */
          }
          
        
          
          .reasons-select-wrap {
            position: relative;
            width: 100%;
          }
          
          .reasons-select-trigger {
            width: 100%;
            min-height: 48px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            padding: 12px 14px;
            border: 1px solid #d8cebf;
            border-radius: 12px;
            background: #fffaf1;
            font-family: inherit;
            font-size: 15px;
            line-height: 1.4;
            color: #3f3a30;
            text-align: left;
            cursor: pointer;
            appearance: none;
            -webkit-appearance: none;
          }
          
          .reasons-select-trigger:hover {
            border-color: #b8ae9d;
          }
          
          .reasons-select-trigger:focus-visible {
            outline: 2px solid rgba(122, 140, 115, 0.28);
            outline-offset: 2px;
            border-color: #7a8c73;
          }
          
          .reasons-select-trigger .placeholder {
            color: #9b9280;
          }
          
          .reasons-chevron {
            flex-shrink: 0;
            color: #8a8473;
            font-size: 14px;
            line-height: 1;
            transition: transform 0.2s ease;
          }
          
          .reasons-chevron.open {
            transform: rotate(180deg);
          }
          
          .reasons-dropdown-panel {
            position: absolute;
            top: calc(100% + 6px);
            left: 0;
            right: 0;
            z-index: 50;
            max-height: 280px;
            overflow-y: auto;
            overscroll-behavior: contain;
            -webkit-overflow-scrolling: touch;
            padding: 8px;
            background: #fffdf8;
            border: 1px solid #d8cebf;
            border-radius: 12px;
            box-shadow: 0 10px 28px rgba(68, 55, 37, 0.12);
          }
          
          .reasons-category {
            padding: 2px;
          }
          
          .reasons-category + .reasons-category {
            border-top: 1px solid #eee7da;
            margin-top: 4px;
            padding-top: 8px;
          }
          
          .reasons-category-label {
            margin: 4px 6px 5px;
            font-family: "Lora", serif;
            font-size: 12px;
            font-weight: 600;
            line-height: 1.3;
            color: #7a8c73;
            text-transform: uppercase;
            letter-spacing: 0.03em;
          }
          
          .reason-option-row {
            display: flex;
            align-items: center;
            gap: 10px;
            min-height: 28px;
            padding: 0px 0px;
            border-radius: 8px;
            color: #3f3a30;
            font-size: 13px;
            line-height: 1.2;
            cursor: pointer;
            margin: 0;
          }
          
          .reason-option-row:hover {
            background: #f3eddf;
          }
          
          .reason-option-row input[type="checkbox"] {
            width: 16px;
            height: 16px;
            min-width: 16px;
            flex: 0 0 16px;
            margin: 0;
            accent-color: #7a8c73;
            cursor: pointer;
          }
          
          .reasons-tags {
            display: flex;
            flex-wrap: wrap;
            gap: 7px;
            margin-top: 10px;
          }
          
          .reason-tag {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            max-width: 100%;
            padding: 6px 9px;
            border: 1px solid #dce3d5;
            border-radius: 999px;
            background: #eef1e8;
            color: #4a5c43;
            font-size: 13px;
            line-height: 1.25;
          }
          
          .reason-tag-remove {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 18px;
            height: 18px;
            flex-shrink: 0;
            padding: 0;
            border: 0;
            border-radius: 50%;
            background: transparent;
            color: #4a5c43;
            font-family: inherit;
            font-size: 16px;
            line-height: 1;
            cursor: pointer;
          }
          
          .reason-tag-remove:hover {
            background: rgba(74, 92, 67, 0.1);
          }
          
          .reason-tag-remove:focus-visible {
            outline: 2px solid rgba(122, 140, 115, 0.35);
            outline-offset: 1px;
          }
          
          @media (max-width: 410px) {
            .reasons-select-trigger {
              min-height: 46px;
              padding: 11px 13px;
              font-size: 14px;
            }
          
            .reasons-dropdown-panel {
              max-height: 260px;
            }
          
            .reason-option-row {
              min-height: 36px;
              font-size: 13px;
            }
          
            .reason-tag {
              font-size: 12px;
            }
          }
          
          .mood-checkin-card {
            background: #f8f3e9;
            border: 1px solid #e3d8c4;
            border-radius: 16px;
            padding: 16px;
          }
        
          .mood-checkin-title {
            color: #443725;
            font-weight: 600;
            margin-bottom: 10px;
          }
        
          .mood-options {
            display: flex;
            flex-wrap: nowrap;
            align-items: stretch;
            justify-content: space-between;
            gap: 6px;
            width: 100%;
            margin-top: 10px;
          }
          
          .mood-option {
            appearance: none;
            -webkit-appearance: none;
            flex: 1 1 0;
            min-width: 0;
            min-height: 62px;
            box-sizing: border-box;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 3px;
            margin: 0;
            padding: 8px 3px;
            border: 1px solid #d8cebf;
            border-radius: 12px;
            background: #efe6d4;
            color: #5f5144;
            font: inherit;
            line-height: 1.1;
            text-align: center;
            cursor: pointer;
            box-shadow: none;
          }
          
          .mood-option:hover {
            background: #e8dcc7;
          }
          
          .mood-option--active {
            border-color: #9f6d47;
            background: #e2cfb1;
            box-shadow: 0 0 0 2px rgba(159, 109, 71, 0.15);
          }
          
          .mood-option__emoji {
            display: block;
            font-size: 20px;
            line-height: 1;
          }
          
          .mood-option__label {
            display: block;
            width: 100%;
            overflow: hidden;
            color: #655748;
            font-size: 11px;
            font-weight: 600;
            line-height: 1.2;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .mood-write-box {
            margin-top: 14px;
          }
          
          .mood-write-box__label {
            display: block;
            margin: 0 0 8px;
            color: #443725;
            font-size: 14px;
            font-weight: 600;
            line-height: 1.35;
          }
          
          .mood-write-box textarea {
            display: block;
            width: 100%;
            min-height: 78px;
            box-sizing: border-box;
            padding: 10px 12px;
            border: 1px solid #d8cebf;
            border-radius: 12px;
            background: #fffdf8;
            color: #443725;
            font: inherit;
            font-size: 14px;
            line-height: 1.4;
            resize: vertical;
            outline: none;
          }
          
          .mood-write-box textarea::placeholder {
            color: #9a8c7b;
          }
          
          .mood-write-box textarea:focus {
            border-color: #9f6d47;
            box-shadow: 0 0 0 3px rgba(159, 109, 71, 0.12);
          }
          
          .mood-write-box__actions {
            display: flex;
            justify-content: flex-end;
            gap: 8px;
            margin-top: 10px;
          }
          
          .mood-write-box__cancel,
          .mood-write-box__save {
            min-height: 38px;
            padding: 8px 13px;
            border-radius: 10px;
            font: inherit;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
          }
          
          .mood-write-box__cancel {
            border: 1px solid #d8cebf;
            background: #fffdf8;
            color: #66594b;
          }
          
          .mood-write-box__save {
            border: 1px solid #8d684b;
            background: #8d684b;
            color: #ffffff;
          }
          
          .mood-write-box__cancel:hover {
            background: #f3ecdf;
          }
          
          .mood-write-box__save:hover {
            background: #79583f;
          }
          
          .mood-write-box__cancel:focus-visible,
          .mood-write-box__save:focus-visible {
            outline: 3px solid rgba(159, 109, 71, 0.2);
            outline-offset: 2px;
          }
          
          .mood-write-box__status {
            margin: 9px 0 0;
            color: #61705a;
            font-size: 13px;
            text-align: right;
          }
                  `}</style>

      <main className="app-main">
       
      {currentPage === "home" && (
  <section aria-labelledby="home-title" className="home-v2">
    <style>{HOME_STYLES}</style>

    <header className="home-header">
      <div style={{ minWidth: 0 }}>
        <p className="eyebrow">
          {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <h1 id="home-title" className="home-title">
          {getGreeting()}
          {profile.preferredName ? `, ${profile.preferredName}` : ""}
        </h1>
        <HomeAffirmation />
      </div>
      <button
        type="button"
        className="header-mark"
        onClick={() => navigate("about")}
        aria-label="Go to About Me"
        style={{
          background: "transparent",
          border: "none",
          padding: 0,
          cursor: "pointer",
        }}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="8" r="3.2" />
          <path d="M5.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
        </svg>
      </button>
    </header>

    <div className="home-stack">

      <article className="journey-card">
        <svg className="journey-art" viewBox="0 0 160 140" aria-hidden="true">
          <circle cx="104" cy="56" r="46" fill="#f3dcd2" opacity="0.75" />
          <path d="M44 132 C 54 100, 70 72, 96 48" fill="none" stroke="#7d815d" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M60 104 C 40 104, 30 90, 32 76 C 50 78, 62 90, 60 104 Z" fill="#a4a883" />
          <path d="M70 86 C 82 70, 98 68, 108 74 C 98 88, 82 92, 70 86 Z" fill="#8f9b5d" />
          <path d="M82 66 C 78 50, 86 38, 98 34 C 102 48, 96 62, 82 66 Z" fill="#b8bd97" />
          <path d="M136 22 l2.4 6 6 2.4 -6 2.4 -2.4 6 -2.4 -6 -6 -2.4 6 -2.4 Z" fill="#c99a74" />
          <circle cx="146" cy="70" r="2.6" fill="#c99a74" />
        </svg>
        <p className="journey-card-label">Your current stage</p>

        <h2 className="journey-stage">
          {profile.cycleStage || "Your journey"}
        </h2>

        {(() => {
          const protocol =
            profile.cycleStage === "Stimulation"
              ? profile.stimulationProtocol
              : profile.cycleStage === "Frozen embryo transfer"
                ? profile.frozenTransferProtocol
                : "";
          if (!profile.cycleStage) {
            return <p className="journey-meta">Add your details when you feel ready</p>;
          }
          if (!protocol && !profile.cycleDay) return null;
          return (
            <div className="journey-tags">
              {profile.cycleDay && <span className="journey-tag">Cycle day {profile.cycleDay}</span>}
              {protocol && <span className="journey-tag">{protocol} protocol</span>}
            </div>
          );
        })()}

        {profile.cycleStage && <HomeKeyDate inline />}

        <HomeStageTracker
          cycleStage={profile.cycleStage}
          onAdvanceStage={advanceCycleStage}
        />

        {profile.preferredName ? (
          <button type="button" className="journey-link" onClick={() => navigate("about")}>
            Update my details →
          </button>
        ) : (
          <button type="button" className="journey-button" onClick={() => navigate("about")}>
            Add my details
          </button>
        )}
      </article>

      {!profile.cycleStage && <HomeKeyDate />}

      <h2 className="home-section-title">Today</h2>


      <div className="home-grid">
        <div className="home-card">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "13px",
              marginBottom: "20px",
            }}
          >
            <span
              className="card-icon sage"
              aria-hidden="true"
              style={{ marginBottom: 0 }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M8.2 4.5a4 4 0 0 1 5.6 0l5.7 5.7a4 4 0 0 1-5.7 5.6l-5.6-5.6a4 4 0 0 1 0-5.7Z" />
                <path d="m10.8 12.8 5.7-5.7" />
              </svg>
            </span>
            <h3 style={{ margin: 0, lineHeight: 1.2 }}>Upcoming Medication</h3>
          </div>

          <HomeMedicationSummary />

          <button
            type="button"
            className="card-link"
            onClick={() => navigate("medication")}
            style={{
              appearance: "none",
              WebkitAppearance: "none",
              background: "none",
              border: 0,
              padding: 0,
              font: "inherit",
              color: "inherit",
              cursor: "pointer",
            }}
          >
            {medicationCount > 0 ? "View schedule →" : "Get started →"}
          </button>
        </div>

        <div className="home-card">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "13px",
              marginBottom: "20px",
            }}
          >
            <span
              className="card-icon"
              aria-hidden="true"
              style={{ marginBottom: 0, color: "#9f6d47" }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3.5" y="5.5" width="17" height="15" rx="2" />
                <path d="M8 3v5M16 3v5M3.5 10h17" />
              </svg>
            </span>
            <h3 style={{ margin: 0, lineHeight: 1.2 }}>
              Upcoming Appointments
            </h3>
          </div>

          <HomeAppointmentSummary />

          <button
            type="button"
            className="card-link"
            onClick={() => navigate("appointments")}
            style={{
              appearance: "none",
              WebkitAppearance: "none",
              background: "none",
              border: 0,
              padding: 0,
              font: "inherit",
              color: "inherit",
              cursor: "pointer",
            }}
          >
            View appointments →
          </button>
        </div>
      </div>

      <HomeWeekCalendar
        onSelectDate={(dateKey) => {
          setCalendarSelectedDateKey(dateKey);
          navigate("calendar");
        }}
      />

      <HomePaymentsDue
        onOpenExpenses={() => {
          navigate("about");
          window.setTimeout(() => {
            document.getElementById("expenses")?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
          }, 0);
        }}
      />

      <section className="home-support-section" aria-labelledby="home-support-title">
        <h2 id="home-support-title" className="home-section-title">
          A little space for you
        </h2>
        <div className="home-support-grid">
          <HomeMoodCheckin />
          <HomePartnerNote />
        </div>
      </section>

      <aside className="support-note">
        <p>
          Always follow the exact instructions given by your clinic, and contact
          them if anything in your plan is unclear.
        </p>
      </aside>

    </div>
  </section>
)}

        {currentPage === "about" && (
          <section aria-labelledby="about-title">
            <header className="page-header">
              <p className="eyebrow">About me</p>

              <h1 id="about-title" className="page-title">
                Your details
              </h1>

              <p className="page-intro">
                Add the name you would like the app to use and, if helpful,
                where you are in your cycle.
              </p>
            </header>

            <div className="profile-card">
              <form className="profile-form" onSubmit={saveProfile}>
                <div className="form-field">
                  <label htmlFor="preferred-name">
                    Preferred name{" "}
                    <span className="required-mark" aria-hidden="true">
                      *
                    </span>
                  </label>

                  <input
                    id="preferred-name"
                    name="preferredName"
                    type="text"
                    autoComplete="given-name"
                    required
                    value={profileDraft.preferredName}
                    onChange={(event) => {
                      setProfileDraft((current) => ({
                        ...current,
                        preferredName: event.target.value,
                      }));
                      setProfileSaved(false);
                    }}
                    placeholder="The name you would like us to use"
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="pronouns">Pronouns</label>

                  <select
                    id="pronouns"
                    name="pronouns"
                    value={profileDraft.pronouns}
                    onChange={(event) => {
                      setProfileDraft((current) => ({
                        ...current,
                        pronouns: event.target.value,
                      }));
                      setProfileSaved(false);
                    }}
                  >
                    <option value="">Choose pronouns (optional)</option>
                    {pronounOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>
               
                <div className="form-field">
                  <label htmlFor="clinic">My Clinic</label>

                  <input
                    id="clinic"
                    name="clinic"
                    type="text"
                    autoComplete="organization"
                    value={profileDraft.clinic}
                    onChange={(event) => {
                      setProfileDraft((current) => ({
                        ...current,
                        clinic: event.target.value,
                      }));
                      setProfileSaved(false);
                    }}
                    placeholder="The name of your fertility clinic"
                  />
                  <p className="form-help">
                    This will appear as the saved clinic option when booking appointments.
                  </p>
                </div>
                <div className="form-field">
  <label htmlFor="cycle-stage">Cycle Stage</label>

  <select
    id="cycle-stage"
    name="cycleStage"
    value={profileDraft.cycleStage}
    onChange={(event) => {
      setProfileDraft((current) => ({
        ...current,
        cycleStage: event.target.value,
      }));
      setProfileSaved(false);
    }}
  >
    <option value="">Choose a stage</option>

    {cycleStages.map((stage) => (
      <option key={stage} value={stage}>
        {stage}
      </option>
    ))}
  </select>
</div>

{profileDraft.cycleStage === "Stimulation" && (
  <div className="form-field">
    <label htmlFor="stimulation-protocol">
      Stimulation Protocol
    </label>

    <select
      id="stimulation-protocol"
      name="stimulationProtocol"
      value={profileDraft.stimulationProtocol}
      onChange={(event) => {
        setProfileDraft((current) => ({
          ...current,
          stimulationProtocol: event.target.value,
        }));
        setProfileSaved(false);
      }}
    >
      <option value="">Choose a protocol</option>

      {stimulationProtocols.map((protocol) => (
        <option key={protocol} value={protocol}>
          {protocol}
        </option>
      ))}
    </select>
  </div>
)}

{profileDraft.cycleStage === "Frozen embryo transfer" && (
  <div className="form-field">
    <label htmlFor="frozen-transfer-protocol">
      Frozen Embryo Transfer Protocol
    </label>

    <select
      id="frozen-transfer-protocol"
      name="frozenTransferProtocol"
      value={profileDraft.frozenTransferProtocol}
      onChange={(event) => {
        setProfileDraft((current) => ({
          ...current,
          frozenTransferProtocol: event.target.value,
        }));
        setProfileSaved(false);
      }}
    >
      <option value="">Choose a protocol</option>

      {frozenTransferProtocols.map((protocol) => (
        <option key={protocol} value={protocol}>
          {protocol}
        </option>
      ))}
    </select>
  </div>
)}
                <div className="form-field">
                  <label htmlFor="cycle-day">Cycle Day</label>

                  <input
                    id="cycle-day"
                    name="cycleDay"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="100"
                    value={profileDraft.cycleDay}
                    onChange={(event) => {
                      setProfileDraft((current) => ({
                        ...current,
                        cycleDay: event.target.value,
                      }));
                      setProfileSaved(false);
                    }}
                    placeholder="For example, 6"
                  />

                  <p className="form-help">
                    Optional. Once it's set, it goes up by one each day by itself.
                  </p>
                </div>
               
                <div className="form-field">
  <label className="form-label">Reasons for IVF/ICSI (optional)</label>

  <div className="reasons-select-wrap" ref={reasonsDropdownRef}>
    <button
      type="button"
      className="reasons-select-trigger"
      onClick={() => setReasonsDropdownOpen((open) => !open)}
    >
      <span className={profileDraft.reasons.length === 0 ? "placeholder" : ""}>
        {profileDraft.reasons.length === 0
          ? "Select reasons..."
          : `${profileDraft.reasons.length} selected`}
      </span>
      <span className={`reasons-chevron ${reasonsDropdownOpen ? "open" : ""}`}>▾</span>
    </button>

    {reasonsDropdownOpen && (
  <div className="reasons-dropdown-panel" ref={reasonsDropdownRef}>
    {REASON_CATEGORIES.map((category) => (
      <div className="reasons-category" key={category.label}>
        <div className="reasons-category-label">{category.label}</div>
        {category.options.map((option) => (
          <label className="reason-option-row" key={option}>
            <input
              type="checkbox"
              checked={profileDraft.reasons.includes(option)}
              onChange={() => toggleReason(option)}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    ))}
  </div>
)}
  </div>

  {profileDraft.reasons.length > 0 && (
    <div className="reasons-tags">
      {profileDraft.reasons.map((reason) => (
        <span className="reason-tag" key={reason}>
          {reason}
          <button
            type="button"
            className="reason-tag-remove"
            onClick={() => toggleReason(reason)}
            aria-label={`Remove ${reason}`}
          >
            ×
          </button>
        </span>
      ))}
    </div>
  )}

  {profileDraft.reasons.includes("Other") && (
    <input
      type="text"
      className="form-input"
      placeholder="Please specify..."
      value={profileDraft.reasonsOther}
      onChange={(event) =>
        setProfileDraft((prev) => ({ ...prev, reasonsOther: event.target.value }))
      }
      style={{ marginTop: "10px" }}
      
    />
  )}
  
</div>


                <button className="save-button" type="submit">
                  Save my details
                </button>

                {profileSaved && (
                  <p className="saved-message" role="status">
                    Your details have been saved.
                  </p>
                )}
              </form>
            </div>
            <EmbryoBank savedClinic={profile.clinic} />
            <Results
  onEditAppointment={(appointmentId) => {
    setAppointmentToEditId(appointmentId);
    navigate("appointments");
  }}
/>
            <Expenses />
          </section>
        )}

        {currentPage === "medication" && (
          <section className="medication-page" aria-label="Medication">
            <MedicationTracker />
          </section>
        )}
        {currentPage === "calendar" && (
          <section className="calendar-page" aria-label="Calendar">
           <CalendarPage
  initialSelectedDateKey={calendarSelectedDateKey}
/>
             </section>
        )}

{currentPage === "appointments" && (
  <section
    className="appointments-page"
    aria-label="Appointments"
  >
    <AppointmentTracker
  appointmentToEditId={appointmentToEditId}
  onAppointmentEditOpened={() => {setAppointmentToEditId(null);
  }}
/>
  </section>
)}

{currentPage === "community" && <CommunityPage onNavigate={(page) => navigate(page as Page)} />}

{currentPage === "recipes" && <RecipesPage onBack={() => navigate("community")} />}

{currentPage === "ivf-guide" && (
  <IvfGuidePage onBack={() => navigate("community")} />
)}

{communityArticles.map(
  (article) =>
    currentPage === article.id && (
      <ArticlePage
        key={article.id}
        article={article}
        onBack={() => navigate("community")}
      />
    )
)}
      </main>

      <BottomNav
        currentPage={currentPage}
        onNavigate={navigate}
      />
    </div>
  );
}