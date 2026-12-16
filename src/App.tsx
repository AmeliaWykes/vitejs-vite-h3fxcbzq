import { Icon, IconTile } from "./components/Icon";
import { BirthDateField, SelectField } from "./components/Pickers";
import React, { Fragment, Suspense, lazy, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { FormEvent } from "react";

import BottomNav from "./components/BottomNav";
import HomeWeekCalendar from './components/HomeWeekCalendar';
import HomeMedicationSummary, { setDoseStatus } from "./components/HomeMedicationSummary";
import HomeAppointmentSummary from "./components/HomeAppointmentSummary";
import HomePaymentsDue from "./components/HomePaymentDue";
import HomeStageTracker from './components/HomeStageTracker';
import HomeAffirmation from './components/HomeAffirmation';
import HomeMoodCheckin from './components/HomeMoodCheckin';
import PartnerCheckin from './components/PartnerCheckin';
import PartnerGuide from './components/PartnerGuide';
import TimelinePage from './components/TimelinePage';
import SupportCircle from './components/SupportCircle';
import CalmCorner from "./components/CalmCorner";
import HomePartnerNote from './components/HomePartnerNote';
import HomeTogether from './components/HomeTogether';
import HomeTogetherNudge from './components/HomeTogetherNudge';
import { HomeFeedbackPrompt } from './components/Feedback';
import { HomeEmailsPrompt } from './components/EmailsPrompt';
import HomeKeyDate from './components/HomeKeyDate';
import JourneyMap, { stageLabel, stagesFor } from './components/JourneyMap';
import PageBack, { BackIcon, backCircle } from './components/PageBack';
import HealthTracker from './components/HealthTracker';
import HomeBbtCard, { hasBbtReadings } from './components/HomeBbtCard';
import MinimiseSection, { MinimiseToggle, useMinimised } from './components/Minimise';
import { CalendarHeartArt, CapsuleArt } from './components/LogIcons';
import { communityArticles } from "./data/communityArticles";
import SharingPage, { AccountPage, NotShared, WelcomeScreen } from "./components/SharingPage";
import { NotificationsPage, usePushOn } from "./components/ReminderCard";
import { hasForumAccess } from "./lib/forum";
import { DEMO, demoAsPartner, demoMode, demoName, demoPartner, demoStartAgain, demoTourDone, markDemoTourDone, setDemoAsPartner } from "./lib/demo";
import { localDateKey } from "./lib/injectionSites";
import { canSee, isPartnerMode, onRemoteChange, supabase, useSync } from "./lib/sync";
import WelcomeTour from "./components/WelcomeTour";
import TesterWelcome from "./components/TesterWelcome";
import { PlanHost, PlanLocked, TrialNudge } from "./components/Plan";
import { pageLocked, usePlan } from "./lib/plan";
import ModeratorAlerts from "./components/ModeratorAlerts";
import { TESTER_CODE } from "./lib/testers";
import { SURROGACY_ENABLED, getJourney } from "./lib/journey";
import { ConfirmHost, showMessage } from "./components/ConfirmSheet";
import TwoWeekWait from "./components/TwoWeekWait";
import ProcedureDayCard from "./components/ProcedureDayCard";
import PartnerJobs from "./components/PartnerJobs";
import PartnerPrompts from "./components/PartnerPrompts";
import CycleComparison from "./components/CycleComparison";
import HcgTracker from "./components/HcgTracker";
import ContactsCard from "./components/ContactsCard";
import TriggerCountdown from "./components/TriggerCountdown";
import TestDayResult from "./components/TestDayResult";
import AfterCollection, { recentCollection } from "./components/AfterCollection";
import DeliveryChecker from "./components/DeliveryChecker";
import { AppLockGate } from "./components/AppLock";
import { countForNextAppointment, useQuestions } from "./components/ClinicQuestions";
import { currentWait } from "./lib/treatmentDates";

/**
 * Like React.lazy, but if a page can't be fetched (patchy signal, or the app was just updated)
 * it reloads once to get the latest version instead of showing a blank screen.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function lazyPage<C extends React.ComponentType<any>>(load: () => Promise<{ default: C }>) {
  return lazy<C>(() =>
    load().catch((err) => {
      let tried = false;
      try {
        tried = sessionStorage.getItem("page-reload-tried") === "1";
        sessionStorage.setItem("page-reload-tried", "1");
      } catch {}
      if (!tried && navigator.onLine) {
        window.location.reload();
        return new Promise<{ default: C }>(() => {});
      }
      throw err;
    }),
  );
}

// Bigger pages load only when first opened, so the app starts faster on weak signal.
const loadMedicationTracker = () => import("./components/MedicationTracker");
const MedicationTracker = lazyPage(loadMedicationTracker);
const loadCalendarPage = () => import("./components/CalendarPage");
const CalendarPage = lazyPage(loadCalendarPage);
const loadAppointmentTracker = () => import("./components/AppointmentTracker");
const AppointmentTracker = lazyPage(loadAppointmentTracker);
const loadCommunityPage = () => import("./components/CommunityPage");
const CommunityPage = lazyPage(loadCommunityPage);
const loadIvfGuidePage = () => import("./components/IvfGuidePage");
const IvfGuidePage = lazyPage(loadIvfGuidePage);
const loadEmbryoBank = () => import("./components/EmbryoBank");
const EmbryoBank = lazyPage(loadEmbryoBank);
const loadResults = () => import("./components/Results");
const Results = lazyPage(loadResults);
const loadExpenses = () => import("./components/Expenses");
const Expenses = lazyPage(loadExpenses);
const loadArticlePage = () => import("./components/ArticlePage");
const ArticlePage = lazyPage(loadArticlePage);
const loadRecipesPage = () => import("./components/RecipesPage");
const RecipesPage = lazyPage(loadRecipesPage);
const loadForumPage = () => import("./components/ForumPage");
const loadTreatmentSummary = () => import("./components/TreatmentSummary");
const TreatmentSummary = lazyPage(loadTreatmentSummary);
const loadTimeOffPlanner = () => import("./components/TimeOffPlanner");
const TimeOffPlanner = lazyPage(loadTimeOffPlanner);
const ForumPage = lazyPage(loadForumPage);
const ALL_PAGE_LOADERS = [loadMedicationTracker, loadCalendarPage, loadAppointmentTracker, loadCommunityPage, loadIvfGuidePage, loadEmbryoBank, loadResults, loadExpenses, loadArticlePage, loadRecipesPage, loadForumPage, loadTreatmentSummary, loadTimeOffPlanner];

/** Once the app is up and idle, quietly fetch the other pages so they open instantly later. */
function preloadPagesWhenIdle() {
  const go = () => ALL_PAGE_LOADERS.forEach((load) => void load().catch(() => {}));
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(go, { timeout: 4000 });
  else window.setTimeout(go, 2500);
}

function PageLoading() {
  return (
    <div role="status" aria-live="polite" style={{ display: "grid", placeItems: "center", minHeight: "40vh", color: "#776a5a", fontSize: 14 }}>
      <span>Opening…</span>
    </div>
  );
}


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
  | "talking-together"
  | "iui-guide"
  | "clinic-questions"
  | "egg-collection-day"
  | "frozen-transfer"
  | "mental-health"
  | "for-supporters"
  | "intimacy"
  | "everyday-life"
  | "hard-days"
  | "pregnancy-after-ivf"
  | "recipes"
  | "sharing"
  | "account"
  | "notifications"
  | "summary"
  | "time-off"
  | "forum"
  | "timeline"
  | "circle";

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
    "talking-together",
    "iui-guide",
    "clinic-questions",
    "egg-collection-day",
    "frozen-transfer",
    "mental-health",
    "for-supporters",
    "intimacy",
    "everyday-life",
    "hard-days",
    "pregnancy-after-ivf",
    "recipes",
    "sharing",
    "account",
    "notifications",
    "summary",
    "time-off",
    "forum",
    "timeline",
    "circle",
  ];
  
  interface Profile {
    preferredName: string;
    pronouns: string;
    /** Date of birth, YYYY-MM-DD. */
    dateOfBirth: string;
    cycleStage: string;
    cycleDay: string;
    /** The date (YYYY-MM-DD) cycleDay was correct on, so it can count up by itself. */
    cycleDaySetOn: string;
    clinic: string;
    reasons: string[];
    reasonsOther: string;
    /** "IVF" (the default when blank), "IUI" or "Surrogacy". Changes the stages and hides IVF-only parts. */
    treatmentType: string;
    /** Other health conditions, allergies aside (e.g. thyroid, asthma, past surgery). */
    healthConditions: string;
    stimulationProtocol: string;
    frozenTransferProtocol: string;
    /** Surrogacy only: the surrogate's first name, used instead of "you" for medication and appointments. */
    surrogateName: string;
  }

const PROFILE_STORAGE_KEY = "ivf-profile";
const MEDICATION_STORAGE_KEY = "ivf-medications";


const emptyProfile: Profile = {
  preferredName: "",
  pronouns: "",
  dateOfBirth: "",
  cycleStage: "",
  cycleDay: "",
  cycleDaySetOn: "",
  clinic: "",
  reasons: [],
reasonsOther: "",
healthConditions: "",
treatmentType: "",
stimulationProtocol: "",
frozenTransferProtocol: "",
surrogateName: "",
};

/** Pages not on the bottom menu get a back button at the top. */
const BACK_PAGES: string[] = ["about", "account", "summary", "notifications", "sharing", "timeline", "circle"];
const PAGE_NAMES: Record<string, string> = {
  home: "Home",
  about: "About me",
  medication: "Medication",
  calendar: "Calendar",
  appointments: "Appointments",
  community: "Community",
  sharing: "Sharing",
  account: "Account",
  notifications: "Reminders",
  summary: "Summary",
  recipes: "Recipes",
  forum: "Forum",
  "time-off": "Time off",
  "ivf-guide": "IVF guide",
  timeline: "Milestones",
  circle: "Support circle",
};

/** Which "right now" panels can show for the stage chosen in About me. No stage chosen: go by dates alone. */
/** The two-week wait panel only shows in the wait itself; transfer and IUI stages can last weeks of preparation. */
const WAIT_STAGES = ["", "Two-week wait"];
/** Stages where, once the transfer or IUI date has passed, we offer to move on to the wait. */
const BEFORE_WAIT_STAGES = ["Fresh embryo transfer", "Frozen embryo transfer", "Insemination"];
const RECOVERY_STAGES = ["", "Egg collection", "Fertilisation", "Fresh embryo transfer", "Two-week wait", "Recovery"];

const stimulationProtocols = [
  "Antagonist protocol",
  "Long agonist protocol",
  "Short agonist / flare protocol",
  "Progestin-primed (PPOS)",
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

/** Date of birth, using the app's own wheel picker. */
function DateOfBirthField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="form-field">
      <span className="form-label-text" style={{ display: "block", marginBottom: 0 }}>Date of birth</span>
      <BirthDateField value={value} onChange={onChange} />
      {!value && <p className="form-help">Optional. We'll work out your age for you.</p>}
    </div>
  );
}

const pronounOptions = [
  "She/her",
  "He/him",
  "They/them",
  "She/they",
  "He/they",
  "Other",
  "Prefer not to say",

];

type ReasonOption = { label: string; hint?: string };
type ReasonCategory = { label: string; options: ReasonOption[] };

/** The "who's on this journey" answers from the welcome tour (one at a time). */
const FAMILY_TYPES = ["Same-sex couple (two women)", "Same-sex couple (two men)", "Solo parent by choice"];

const REASON_CATEGORIES: ReasonCategory[] = [
  {
    label: "Ovaries and eggs",
    options: [
      { label: "PMOS (formerly PCOS)", hint: "polyendocrine metabolic ovarian syndrome" },
      { label: "Low ovarian reserve", hint: "DOR" },
      { label: "Premature ovarian insufficiency", hint: "POI" },
      { label: "Ovulation problems" },
      { label: "Age-related fertility" },
    ],
  },
  {
    label: "Womb and tubes",
    options: [
      { label: "Endometriosis" },
      { label: "Adenomyosis" },
      { label: "Blocked or damaged tubes", hint: "tubal factor" },
      { label: "Fibroids" },
      { label: "Womb shape differences" },
      { label: "Womb scarring", hint: "Asherman's syndrome" },
      { label: "Thin lining" },
    ],
  },
  {
    label: "Sperm",
    options: [
      { label: "Low sperm count", hint: "oligospermia" },
      { label: "No sperm in semen", hint: "azoospermia" },
      { label: "Low sperm movement", hint: "asthenozoospermia" },
      { label: "Unusual sperm shape", hint: "teratozoospermia" },
      { label: "High sperm DNA fragmentation" },
      { label: "Previous vasectomy" },
    ],
  },
  {
    label: "Other reasons",
    options: [
      { label: "Unexplained infertility" },
      { label: "Secondary infertility", hint: "trying for another baby" },
      { label: "Recurrent miscarriage" },
      { label: "Repeated failed transfers" },
      { label: "Genetic condition", hint: "PGT testing" },
      { label: "Previous cancer treatment" },
    ],
  },
  {
    label: "Path to a family",
    options: [
      { label: "Same-sex couple (two women)" },
      { label: "Same-sex couple (two men)" },
      { label: "Solo parent by choice" },
      { label: "Trans or non-binary family building" },
      { label: "Donor eggs" },
      { label: "Donor sperm" },
      { label: "Donor embryos" },
      { label: "Surrogacy" },
      { label: "Fertility preservation", hint: "egg or embryo freezing" },
    ],
  },
  { label: "Something else", options: [{ label: "Other" }] },
];

/** Names used before the list was reorganised, so saved choices carry over. */
const OLD_REASON_NAMES: Record<string, string> = {
  "PMOS (Polyendorine Metabolic Ovarian Syndrome)": "PMOS (formerly PCOS)",
  PCOS: "PMOS (formerly PCOS)",
  "POI (Premature Ovarian Insufficiency)": "Premature ovarian insufficiency",
  "DOR (Diminished Ovarian Reserve)": "Low ovarian reserve",
  "Tubal Factor Infertility": "Blocked or damaged tubes",
  "Uterine Fibroids": "Fibroids",
  "Uterine Abnormalities": "Womb shape differences",
  "Ovulatory Disorders": "Ovulation problems",
  "Asherman's Syndrome": "Womb scarring",
  "Male Factor Infertility": "Low sperm count",
  Oligospermia: "Low sperm count",
  Azoospermia: "No sperm in semen",
  Asthenozoospermia: "Low sperm movement",
  Teratozoospermia: "Unusual sperm shape",
  "Previous Vasectomy": "Previous vasectomy",
  "Advanced Maternal Age": "Age-related fertility",
  "Recurrent Pregnancy Loss (RPL)": "Recurrent miscarriage",
  "Unexplained Infertility": "Unexplained infertility",
  "Secondary Infertility": "Secondary infertility",
  "Genetic Condition (PGT)": "Genetic condition",
  "Previous Cancer Treatment": "Previous cancer treatment",
  "Donor Conception": "Donor eggs",
  "Gestational Surrogacy": "Surrogacy",
  "Same-Sex Couple (Female)": "Same-sex couple (two women)",
  "Same-Sex Couple (Male)": "Same-sex couple (two men)",
  "Single Parent by Choice": "Solo parent by choice",
  "Transgender/Non-Binary Family Building": "Trans or non-binary family building",
  "Fertility Preservation (elective/social freezing)": "Fertility preservation",
};

function tidyReasons(list: string[]): string[] {
  return [...new Set(list.map((r) => OLD_REASON_NAMES[r] ?? r))];
}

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
    "talking-together",
    "iui-guide",
    "clinic-questions",
    "egg-collection-day",
    "frozen-transfer",
    "mental-health",
    "for-supporters",
    "intimacy",
    "everyday-life",
    "hard-days",
    "pregnancy-after-ivf",
    "recipes",
    "sharing",
    "account",
    "notifications",
    "summary",
    "time-off",
    "forum",
    "timeline",
    "circle",
  ].includes(value);
}

function getPageFromHash(): Page {
  if (typeof window === "undefined") {
    return "home";
  }

  const value = window.location.hash
    .replace(/^#\/?/, "")
    .split(/[/?]/)[0]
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
  .home-v2 .home-questions-nudge {
    margin-top: 14px;
    display: flex; align-items: center; gap: 10px; width: 100%; box-sizing: border-box; min-height: 52px; padding: 12px 16px; border-radius: 18px;
    background: #fffdf9; border: 1px solid rgba(125, 129, 93, 0.22); color: #4a3f33;
    font: inherit; font-size: 0.95rem; font-weight: 700; text-align: left; cursor: pointer;
  }
  .home-v2 .home-questions-nudge span:nth-child(2) { flex: 1; }
  .home-v2 .demo-side-bar {
    width: 100%; min-height: 40px; padding: 8px 14px; border-radius: 14px; border: 1.5px dashed rgba(108, 113, 80, 0.45);
    background: transparent; color: #5a5f40; font: inherit; font-size: 0.82rem; font-weight: 700; text-align: left; cursor: pointer;
  }
  .home-v2 .partner-banner {
    display: flex; align-items: center; gap: 10px; width: 100%; padding: 10px 14px; border-radius: 999px;
    background: #fbf1ee; border: 1px solid rgba(181, 99, 111, 0.18); color: #8a4a55;
    font: inherit; font-size: 0.9rem; font-weight: 700; text-align: left; cursor: pointer;
  }
  .home-v2 .partner-banner-icon { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: #fffdf9; flex: 0 0 auto; }
  .home-v2 .me-button {
    flex: 0 0 auto; margin-top: 2px; padding: 0; background: none; border: none; cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .home-v2 .me-avatar {
    width: 50px; height: 50px; border-radius: 50%; display: grid; place-items: center;
    background: #f6e6e2; color: #a65d68; border: 1px solid rgba(181, 99, 111, 0.22);
    transition: transform 0.15s ease;
  }
  .home-v2 .me-avatar svg { width: 23px; height: 23px; }
  .home-v2 .me-button:active .me-avatar { transform: scale(0.94); }
  .home-v2 .me-button:focus-visible .me-avatar { outline: 2px solid #b5636f; outline-offset: 3px; }

  .home-v2 .home-stack > * { margin-bottom: 16px; }
  .home-v2 .home-stack > *:last-child { margin-bottom: 0; }

  .home-v2 .home-section-title {
    margin: 14px 2px 0;
    font-family: "DM Serif Text", Georgia, serif;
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
  .home-v2 .journey-card-label {
    margin: 0 0 8px; color: #7d815d;
    font-size: 0.72rem; font-weight: 700; letter-spacing: 0.16em;
  }
  .home-v2 .journey-stage { font-size: 1.65rem; color: #33291f; }
  .home-v2 .journey-meta { color: #766858; font-weight: 600; }
  .home-v2 .journey-tags { position: relative; z-index: 1; display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
  .home-v2 .journey-tag {
    padding: 4px 10px; border-radius: 999px;
    background: #e7ead9; color: #4f5a2f;
    font-size: 0.78rem; font-weight: 700;
  }
  .home-v2 .journey-link {
    position: relative; z-index: 1; display: inline-flex; align-items: center;
    min-height: 40px; margin-top: 4px; padding: 0;
    border: none; background: none; color: #6c7150; cursor: pointer;
    font: inherit; font-size: 0.92rem; font-weight: 700;
  }
  .home-v2 .journey-pills { display: flex; gap: 8px; margin-top: 10px; }
  .home-v2 .journey-link--pill {
    flex: 1 1 0; min-width: 0; justify-content: center; white-space: nowrap;
    gap: 5px; padding: 0 10px; border-radius: 999px; font-size: 0.84rem;
    background: #fbe6e9; color: #9a5560;
  }
  .home-v2 .journey-link--details { background: #e9eddc; color: #4f5536; }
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
    margin: 0 0 4px; font-family: "DM Serif Text", Georgia, serif;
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
    color: #776a5a; font-size: 0.82rem; line-height: 1.55;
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


function UpcomingCard({
  art,
  tint,
  eyebrow,
  linkLabel,
  onLink,
  children,
}: {
  art: ReactNode;
  tint: string;
  eyebrow: string;
  linkLabel: string;
  onLink: () => void;
  children: ReactNode;
}) {
  return (
    <section className="home-card upcoming-card" aria-label={eyebrow}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
        <span style={{ width: 42, height: 42, borderRadius: 14, background: tint, display: "grid", placeItems: "center", flexShrink: 0 }}>
          {art}
        </span>
        <span style={{ flex: 1, fontSize: "0.72rem", fontWeight: 800, letterSpacing: "0.14em", textTransform: "uppercase", color: "#9f6d47" }}>
          {eyebrow}
        </span>
        <button
          type="button"
          onClick={onLink}
          style={{ border: "none", background: "none", padding: 0, font: "inherit", fontSize: "0.82rem", fontWeight: 700, color: "#6c7150", cursor: "pointer", whiteSpace: "nowrap" }}
        >
          {linkLabel} →
        </button>
      </div>
      {children}
    </section>
  );
}


type AboutTab = "profile" | "health" | "embryos" | "results" | "expenses";

const ABOUT_TABS: { id: AboutTab; label: string; title: string; intro: string }[] = [
  { id: "profile", label: "Profile", title: "Your details", intro: "" },
  { id: "health", label: "Health", title: "Weight and steps", intro: "Your weight, BMI and daily steps. Only you can see these." },
  { id: "embryos", label: "Embryos", title: "Embryo bank", intro: "Keep the details and status of each embryo together." },
  { id: "results", label: "Results", title: "Results", intro: "Your blood, scan and treatment results in one place." },
  { id: "expenses", label: "Expenses", title: "Expenses", intro: "Keep track of what treatment costs, and what's due." },
];

const EMPTY_ART = (color: string, body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 64'><circle cx='40' cy='32' r='28' fill='${color}'/>${body}<path d='M64 12l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z' fill='%23c99a74'/></svg>`,
  ).replace(/%2523/g, "%23")}")`;

const ABOUT_STYLES = `
  .about-v2 .page-header { margin-bottom: 16px; }
  .about-v2 .eyebrow { color: #9f6d47; font-weight: 700; letter-spacing: 0.16em; font-size: 0.72rem; }
  .about-v2 .page-title { color: #33291f; }

  .about-v2 .about-hero { margin: 0 0 16px; }
  .about-v2 .about-quick { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; padding: 8px 4px; border-radius: 20px;
    background: rgba(255, 253, 249, 0.92); border: 1px solid rgba(125, 129, 93, 0.16); }
  .about-v2 .about-quick-btn { display: grid; justify-items: center; gap: 5px; min-width: 0; padding: 4px 0; border: none; background: none;
    font: inherit; font-size: 0.78rem; font-weight: 700; color: #4a3f33; cursor: pointer; }
  .about-v2 .about-quick-icon { position: relative; width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; background: #eceee2; }
  .about-v2 .about-quick-icon--blush { background: #f6e6e2; }
  .about-v2 .about-quick-dot { position: absolute; top: 1px; right: 1px; width: 9px; height: 9px; border-radius: 50%; background: #c9bfae; border: 2px solid #fffdf9; }
  .about-v2 .about-quick-dot--on { background: #7d9a5a; }
  .about-v2 .about-quick-dot--alert { background: #b5636f; }
  .about-v2 .about-hero .eyebrow { margin: 0 0 12px; }
  .about-v2 .about-hero-row { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
  .about-v2 .about-hero-avatar {
    flex: 0 0 auto; width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center;
    background: #f6e6e2; color: #a65d68; border: 1px solid rgba(181, 99, 111, 0.22);
    font-family: "DM Serif Text", Georgia, serif; font-size: 1.25rem;
  }
  .about-v2 .about-hero-name {
    margin: 0; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.6rem; line-height: 1.1; color: #33291f;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .about-v2 .about-hero-sub { margin: 2px 0 0; font-size: 0.85rem; color: #766858; }
  .about-v2 .about-summary-link {
    display: flex; align-items: center; gap: 12px; width: 100%; box-sizing: border-box; margin-top: 8px; padding: 12px 14px; border-radius: 18px;
    background: rgba(255, 253, 249, 0.92); border: 1px solid rgba(125, 129, 93, 0.16); font: inherit; text-align: left; cursor: pointer;
  }
  .about-v2 .about-summary-link .about-tile-text { flex: 1; }
  .about-v2 .about-tiles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .about-v2 .about-tile {
    display: flex; flex-direction: column; align-items: flex-start; gap: 8px; min-width: 0; padding: 12px; border-radius: 18px;
    background: rgba(255, 253, 249, 0.92); border: 1px solid rgba(125, 129, 93, 0.16);
    box-shadow: 0 8px 20px -18px rgba(51, 41, 31, 0.45); font: inherit; text-align: left; cursor: pointer;
  }
  .about-v2 .about-tile--alert { border-color: rgba(181, 99, 111, 0.45); background: #fbf1ee; }
  .about-v2 .about-tile-icon { flex: 0 0 auto; width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; }
  .about-v2 .about-tile-icon--blush { background: #f6e6e2; }
  .about-v2 .about-tile-icon--sage { background: #eceee2; }
  .about-v2 .about-tile-text { min-width: 0; }
  .about-v2 .about-tile-text strong { display: block; font-size: 0.92rem; color: #33291f; }
  .about-v2 .about-tile-text span { display: block; font-size: 0.78rem; color: #776a5a; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .about-v2 .about-tab-intro { margin: -4px 4px 14px; font-size: 0.88rem; line-height: 1.5; color: #776a5a; }
  .about-v2 .about-share-link {
    display: flex; align-items: center; gap: 12px; width: 100%; margin-bottom: 14px; padding: 12px 16px 12px 12px;
    border-radius: 20px; border: 1px solid rgba(181, 99, 111, 0.18); background: #fbf1ee;
    font: inherit; text-align: left; cursor: pointer;
  }
  .about-v2 .about-share-icon { display: grid; place-items: center; flex: 0 0 auto; width: 40px; height: 40px; border-radius: 50%; background: #fffdf9; }
  .about-v2 .about-share-text { flex: 1; min-width: 0; }
  .about-v2 .about-share-text strong { display: block; font-size: 0.95rem; color: #33291f; }
  .about-v2 .about-share-text span { display: block; font-size: 0.82rem; color: #776a5a; }
  .about-v2 .about-share-arrow { font-size: 1.5rem; color: #a65d68; line-height: 1; }
  .about-v2 .about-share-link + .about-share-link { margin-top: -6px; }
  .about-v2 .about-share-link--account { background: #f2f3ea; border-color: rgba(125, 129, 93, 0.22); }
  .about-v2 .about-share-link--account .about-share-arrow { color: #6c7150; }
  .about-v2 .about-tabs {
    position: sticky; top: 8px; z-index: 5;
    display: grid; grid-template-columns: repeat(4, 1fr); gap: 2px;
    padding: 4px; margin-bottom: 16px; border-radius: 999px;
    background: rgba(255, 253, 249, 0.95); border: 1px solid rgba(125, 129, 93, 0.16);
    box-shadow: 0 8px 20px -16px rgba(51, 41, 31, 0.4); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
  }
  .about-v2 .about-tab {
    min-height: 40px; padding: 0 8px; border: none; border-radius: 999px; background: transparent;
    font: inherit; font-size: 0.8rem; font-weight: 700; color: #766858; cursor: pointer; white-space: nowrap;
  }
  .about-v2 .about-tab--active { background: #33291f; color: #fbf8f2; }

  /* One card style for every section */
  .about-v2 .profile-card,
  .about-v2 .embryo-bank,
  .about-v2 .results-section,
  .about-v2 .expenses-section {
    margin: 0 !important; padding: 20px 18px !important;
    border: 1px solid rgba(125, 129, 93, 0.16) !important; border-radius: 24px !important;
    background: rgba(255, 253, 249, 0.9) !important; box-shadow: 0 8px 24px -18px rgba(51, 41, 31, 0.35) !important;
  }

  /* Section headers: the tab already names the section, so keep these quiet */
  .about-v2 .embryo-bank__header,
  .about-v2 .results-section__header,
  .about-v2 .expenses-heading-row {
    display: flex !important; align-items: center !important; justify-content: space-between !important;
    gap: 12px !important; margin: 0 0 14px !important;
  }
  .about-v2 .embryo-bank__header h2,
  .about-v2 .results-section__header h2,
  .about-v2 .expenses-heading-row h2 {
    margin: 0 !important; font-family: "DM Serif Text", Georgia, serif !important; font-size: 1.15rem !important;
    font-weight: 600 !important; color: #33291f !important;
  }
  .about-v2 .embryo-bank__header p,
  .about-v2 .results-section__header p,
  .about-v2 .expenses-heading-row p,
  .about-v2 .embryo-bank__eyebrow { display: none !important; }

  /* Add buttons */
  .about-v2 .embryo-bank__add-button,
  .about-v2 .results-section__add-button,
  .about-v2 .expenses-add-button {
    flex-shrink: 0; padding: 9px 16px !important; min-height: 0 !important; border: none !important;
    border-radius: 999px !important; background: #33291f !important; color: #fbf8f2 !important;
    font: inherit !important; font-size: 0.88rem !important; font-weight: 700 !important; cursor: pointer;
    box-shadow: none !important;
  }

  /* Empty states with a little drawing */
  .about-v2 .embryo-bank__empty,
  .about-v2 .results-section__empty,
  .about-v2 .expenses-empty-state {
    margin: 0 !important; padding: 86px 16px 18px !important; border: 1px dashed rgba(125, 129, 93, 0.3) !important;
    border-radius: 20px !important; background-color: #fbf8f2 !important; background-repeat: no-repeat !important;
    background-position: center 16px !important; background-size: 80px 64px !important;
    text-align: center !important; color: #766858 !important; font-size: 0.92rem !important;
  }
  .about-v2 .embryo-bank__empty * , .about-v2 .results-section__empty *, .about-v2 .expenses-empty-state * { color: inherit; }
  .about-v2 .embryo-bank__empty strong, .about-v2 .embryo-bank__empty h3, .about-v2 .results-section__empty strong,
  .about-v2 .results-section__empty h3, .about-v2 .results-section__empty p:first-child, .about-v2 .embryo-bank__empty p:first-child {
    font-family: "DM Serif Text", Georgia, serif; color: #33291f !important; font-weight: 600;
  }
  .about-v2 .embryo-bank__empty {
    background-image: ${EMPTY_ART("#eef0e3", "<circle cx='40' cy='32' r='13' fill='#fffdf9' stroke='#a4a883' stroke-width='2'/><circle cx='36' cy='29' r='3.2' fill='#e3b9c3'/><circle cx='44' cy='29' r='3.2' fill='#e3b9c3'/><circle cx='40' cy='36' r='3.2' fill='#e3b9c3'/>")} !important;
  }
  .about-v2 .results-section__empty {
    background-image: ${EMPTY_ART("#f6ead9", "<rect x='28' y='16' width='24' height='32' rx='4' fill='#fffdf9' stroke='#c99a74' stroke-width='2'/><path d='M33 26h14M33 32h14M33 38h9' stroke='#c99a74' stroke-width='2' stroke-linecap='round'/>")} !important;
  }
  .about-v2 .expenses-empty-state {
    background-image: ${EMPTY_ART("#fbeff0", "<rect x='24' y='22' width='32' height='22' rx='5' fill='#fffdf9' stroke='#c98fa0' stroke-width='2'/><path d='M24 29h32' stroke='#c98fa0' stroke-width='2'/><circle cx='49' cy='37' r='3' fill='#d77b8f'/>")} !important;
  }

  /* Forms */
  .about-v2 .embryo-form, .about-v2 .results-form, .about-v2 .expenses-form {
    margin: 0 0 14px !important; padding: 16px !important; border-radius: 20px !important;
    background: #fbf8f2 !important; border: 1px solid rgba(125, 129, 93, 0.16) !important; box-shadow: none !important;
  }
  .about-v2 .embryo-form__heading h3, .about-v2 .results-form__heading h3, .about-v2 .expenses-form-heading h3 {
    font-family: "DM Serif Text", Georgia, serif !important; font-size: 1.1rem !important; font-weight: 600 !important; color: #33291f !important; margin: 0 !important;
  }
  .about-v2 .embryo-form__close, .about-v2 .results-form__close, .about-v2 .expenses-close-button {
    width: 34px !important; height: 34px !important; border-radius: 50% !important; border: 1px solid rgba(125, 129, 93, 0.25) !important;
    background: #fffdf9 !important; color: #33291f !important; font-size: 18px !important; line-height: 1 !important; cursor: pointer;
  }
  .about-v2 label { color: #33291f; font-weight: 700; }
  .about-v2 input:not([type="checkbox"]):not([type="radio"]):not([type="file"]),
  .about-v2 select,
  .about-v2 textarea {
    border: 1px solid rgba(125, 129, 93, 0.3) !important; border-radius: 14px !important;
    background-color: #fffdf9 !important; color: #33291f !important; font-family: inherit !important; font-size: 1rem !important;
    box-shadow: none !important;
  }
  .about-v2 input:focus, .about-v2 select:focus, .about-v2 textarea:focus {
    outline: none !important; border-color: #7d815d !important; box-shadow: 0 0 0 3px rgba(125, 129, 93, 0.18) !important;
  }

  .about-v2 .expenses-money-input {
    display: flex !important; align-items: center !important; gap: 4px !important; padding: 0 0 0 14px !important;
    border: 1px solid rgba(125, 129, 93, 0.3) !important; border-radius: 14px !important; background: #fffdf9 !important;
  }
  .about-v2 .expenses-money-input input {
    border: none !important; background: transparent !important; flex: 1 !important; min-width: 0 !important;
  }
  .about-v2 .expenses-money-input input:focus { box-shadow: none !important; }
  .about-v2 .expenses-money-input:focus-within { border-color: #7d815d !important; box-shadow: 0 0 0 3px rgba(125, 129, 93, 0.18) !important; }

  /* Save / cancel */
  .about-v2 .save-button, .about-v2 .embryo-form__save, .about-v2 .results-form__save, .about-v2 .expenses-save-button {
    min-height: 48px !important; padding: 0 20px !important; border: none !important; border-radius: 999px !important;
    background: #33291f !important; color: #fbf8f2 !important; font: inherit !important; font-weight: 700 !important;
    box-shadow: none !important; cursor: pointer;
  }
  .about-v2 .embryo-form__cancel, .about-v2 .results-form__cancel, .about-v2 .expenses-secondary-button {
    min-height: 48px !important; padding: 0 20px !important; border: 1px solid rgba(125, 129, 93, 0.3) !important;
    border-radius: 999px !important; background: #fffdf9 !important; color: #33291f !important; font: inherit !important; font-weight: 700 !important; cursor: pointer;
  }

  /* Saved items */
  .about-v2 .embryo-card, .about-v2 .result-card, .about-v2 .expense-card {
    border: 1px solid rgba(125, 129, 93, 0.16) !important; border-radius: 18px !important;
    background: #fffdf9 !important; box-shadow: none !important;
  }
  .about-v2 .embryo-card__view-button, .about-v2 .result-card__view-button, .about-v2 .expense-view-button,
  .about-v2 .embryo-bank__view-all-button, .about-v2 .results-list__toggle-all, .about-v2 .expenses-view-all-button {
    border: 1px solid rgba(125, 129, 93, 0.3) !important; border-radius: 999px !important; background: #fffdf9 !important;
    color: #4f5a2f !important; font: inherit !important; font-size: 0.85rem !important; font-weight: 700 !important; padding: 6px 14px !important;
  }
  .about-v2 .embryo-card__remove, .about-v2 .result-card__remove, .about-v2 .expense-remove-button {
    border: none !important; background: none !important; color: #a0553a !important; font: inherit !important; font-size: 0.85rem !important; font-weight: 700 !important;
  }
  .about-v2 .embryo-round-group {
    border: 1px solid rgba(125, 129, 93, 0.16) !important; border-radius: 20px !important; background: #fbf8f2 !important; overflow: hidden;
  }
  .about-v2 .embryo-round-group__header {
    background: transparent !important; border: none !important; font-family: "DM Serif Text", Georgia, serif !important; color: #33291f !important;
  }
  .about-v2 .embryo-round-group__count { color: #7d815d !important; }
  /* Embryo cards: fit small phones (title left, status and View stacked on the right) */
  .about-v2 .embryo-round-group__cards { padding: 0 10px 10px !important; gap: 8px !important; display: grid !important; }
  .about-v2 .embryo-card { padding: 14px !important; min-width: 0 !important; }
  .about-v2 .embryo-card__heading {
    display: grid !important; grid-template-columns: minmax(0, 1fr) auto !important; gap: 10px !important;
    align-items: start !important; flex: none !important; min-width: 0 !important;
  }
  .about-v2 .embryo-card__summary { display: block !important; min-width: 0 !important; }
  .about-v2 .embryo-card__number {
    margin: 0 0 4px !important; font-size: 0.72rem !important; letter-spacing: 0.08em !important;
    text-transform: uppercase !important; color: #776a5a !important; font-weight: 700 !important;
  }
  .about-v2 .embryo-card__summary h3 { margin: 0 !important; font-size: 1.15rem !important; line-height: 1.3 !important; overflow-wrap: anywhere; }
  .about-v2 .embryo-card__status-area {
    display: flex !important; flex-direction: column !important; align-items: flex-end !important; gap: 8px !important; min-width: 0 !important;
  }
  .about-v2 .embryo-card__status {
    display: inline-block !important; padding: 4px 10px !important; border-radius: 999px !important; white-space: nowrap !important;
    font-size: 0.75rem !important; font-weight: 700 !important; background: #eceee2 !important; color: #4f543a !important;
  }
  .about-v2 .embryo-card__status--transferred { background: #f6e6e2 !important; color: #a65d68 !important; }
  .about-v2 .embryo-card__status--pregnancy { background: #f9dfe4 !important; color: #9a3d4a !important; }
  .about-v2 .embryo-card__status--not-viable { background: #efebe4 !important; color: #776a5a !important; }
  .about-v2 .embryo-card__view-button { padding: 5px 14px !important; }
  .about-v2 .embryo-card__heading h3, .about-v2 .result-card__heading h3, .about-v2 .expense-card-title {
    font-family: "DM Serif Text", Georgia, serif !important; color: #33291f !important;
  }
  .about-v2 .expenses-saved-message { background: #eef0e3 !important; border-radius: 14px !important; }
  .about-v2 .saved-message, .about-v2 .expenses-saved-message { color: #5f6544 !important; font-weight: 700; }
`;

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
      dateOfBirth:
        typeof parsed.dateOfBirth === "string" && /^\d{4}-\d{2}-\d{2}$/.test(parsed.dateOfBirth) ? parsed.dateOfBirth : "",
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
          ? tidyReasons(parsed.reasons.filter((r): r is string => typeof r === "string"))
          : [],
      reasonsOther:
        typeof parsed.reasonsOther === "string"
          ? parsed.reasonsOther
          : "",
      healthConditions:
        typeof parsed.healthConditions === "string" ? parsed.healthConditions : "",
      treatmentType: parsed.treatmentType === "IUI" || parsed.treatmentType === "IVF" || parsed.treatmentType === "Surrogacy" ? parsed.treatmentType : "",
      stimulationProtocol:
        typeof parsed.stimulationProtocol === "string"
          ? parsed.stimulationProtocol
          : "",
      frozenTransferProtocol:
        typeof parsed.frozenTransferProtocol === "string"
          ? parsed.frozenTransferProtocol
          : "",
      surrogateName: typeof parsed.surrogateName === "string" ? parsed.surrogateName : "",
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
  const [calendarOpenSymptoms, setCalendarOpenSymptoms] = useState(false);
  const [calendarOpenBbt, setCalendarOpenBbt] = useState(false);
  const [profile, setProfile] = useState<Profile>(readProfile);
  const [profileDraft, setProfileDraft] = useState<Profile>(readProfile);
  const [profileSaved, setProfileSaved] = useState(false);
  const [aboutTab, setAboutTab] = useState<AboutTab>("profile");
  const [reasonsDropdownOpen, setReasonsDropdownOpen] = useState(false);
  const [medicationCount, setMedicationCount] = useState(
    readMedicationCount,
  );
  const refreshSavedData = useCallback(() => {
    setProfile(readProfile());
    setMedicationCount(readMedicationCount());
  }, []);

  const sync = useSync();
  const pushOn = usePushOn();
  // The forum is only shown to people who've been given access (until it opens to everyone).
  const [forumAvailable, setForumAvailable] = useState(DEMO);
  useEffect(() => {
    preloadPagesWhenIdle();
  }, []);

  useEffect(() => {
    if (DEMO || !sync.session) return;
    void hasForumAccess().then(setForumAvailable);
  }, [sync.session]);
  const demoPartnerView = demoAsPartner();
  const partnerView = isPartnerMode(sync) || demoPartnerView;
  const plan = usePlan();
  const sharerName = sync.joined?.name || (demoPartnerView ? profile.preferredName || "Your partner" : "Your partner");
  const myLinkedName = sync.myName || (demoPartnerView ? demoPartner() : "");
  // In the preview, a pretend partner (Sharing page) stands in for a real link.
  const demoLinked = !!demoPartner();
  const linkedName = sync.partners.find((l) => l.status === "accepted")?.name || (demoLinked ? demoPartner() : undefined);
  const isLinked = demoLinked || partnerView || (!!sync.session && sync.partners.some((l) => l.status === "accepted"));
  const [dataVersion, setDataVersion] = useState(0);
  useEffect(
    () =>
      onRemoteChange(() => {
        refreshSavedData();
        setProfileDraft(readProfile());
        setDataVersion((v) => v + 1);
      }),
    [refreshSavedData],
  );
  const show = (section: Parameters<typeof canSee>[0]) => canSee(section, sync);
  const [clinicQuestions] = useQuestions();
  const openQuestionCount = countForNextAppointment(clinicQuestions);

  // Welcome tour: once, for a brand new account with nothing set up yet.
  // Remembered on the account (not the phone), so it shows once per person.
  const [tourDone, setTourDone] = useState(false);
  const showTour = (DEMO && !tourDone && demoMode() === "signup" && !demoTourDone()) ||
    !DEMO &&
    !tourDone &&
    !!sync.session &&
    !!sync.lastSynced &&
    !sync.joined &&
    sync.session.user.user_metadata?.tour_done !== true &&
    !profile.preferredName &&
    !profile.cycleStage;
  // Tester welcome: once, for people who joined with the tester code (earlier accounts never see it).
  const [testerWelcomeDone, setTesterWelcomeDone] = useState(() => {
    try { return localStorage.getItem("hb-tester-welcome") === "1"; } catch { return false; }
  });
  const showTesterWelcome = !testerWelcomeDone && (DEMO
    ? demoMode() === "signup"
    : !!sync.session &&
      String(sync.session.user.user_metadata?.access_code ?? "").trim().toUpperCase() === TESTER_CODE &&
      sync.session.user.user_metadata?.tester_welcome_seen !== true);
  const finishTesterWelcome = () => {
    setTesterWelcomeDone(true);
    try { localStorage.setItem("hb-tester-welcome", "1"); } catch { /* private mode */ }
    if (!DEMO) void supabase.auth.updateUser({ data: { tester_welcome_seen: true } });
  };
  const finishTour = (details?: { cycleStage: string; clinic: string; treatmentType: string; family?: string }) => {
    setTourDone(true);
    if (DEMO) markDemoTourDone();
    else void supabase.auth.updateUser({ data: { tour_done: true } });
    const updated = {
      ...readProfile(),
      preferredName: readProfile().preferredName || (DEMO ? demoName() : sync.myName),
      ...(details?.cycleStage ? { cycleStage: details.cycleStage } : {}),
      ...(details?.clinic ? { clinic: details.clinic } : {}),
      ...(details?.treatmentType ? { treatmentType: details.treatmentType } : {}),
    };
    // Who's on the journey: swap any earlier family-type answer for the new one.
    if (details && details.family !== undefined) {
      const kept = (Array.isArray(updated.reasons) ? updated.reasons : []).filter((r: string) => !FAMILY_TYPES.includes(r));
      updated.reasons = details.family ? [...kept, details.family] : kept;
    }
    if (updated.preferredName || details) {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updated));
      setProfile(updated);
      setProfileDraft(updated);
    }
  };
  // A partner never sees the Profile tab (personal details stay private).
  const aboutTabs = ABOUT_TABS.filter(
    (t) => !(partnerView && (t.id === "profile" || t.id === "health")) && !(t.id === "embryos" && profile.treatmentType === "IUI"),
  );
  const shownAboutTab: AboutTab = aboutTabs.some((t) => t.id === aboutTab) ? aboutTab : aboutTabs[0].id;

  // Pickers (date of birth, pronouns) save straight away, so a choice isn't lost
  // if someone leaves the page or logs out without pressing Save.
  const saveProfileNow = (patch: Partial<Profile>) => {
    const saved = { ...readProfile(), ...patch };
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(saved));
    window.dispatchEvent(new Event("ivf-profile-changed"));
    setProfile((current) => ({ ...current, ...patch }));
  };
  // Typed fields (name, clinic) save a moment after typing stops, and when leaving the box.
  const typingSave = useRef<number | undefined>(undefined);
  const saveTypedSoon = (patch: Partial<Profile>, now = false) => {
    window.clearTimeout(typingSave.current);
    const run = () => {
      // A name is needed, so an emptied name box isn't saved.
      if ("preferredName" in patch && !patch.preferredName) return;
      saveProfileNow(patch);
    };
    if (now) run();
    else typingSave.current = window.setTimeout(run, 800);
  };

  const advanceCycleStage = (nextStage: string) => {
    const updatedProfile = { ...profile, cycleStage: nextStage };
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updatedProfile));
    setProfile(updatedProfile);
    setProfileDraft(updatedProfile);
  };

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentPage(getPageFromHash());
      const [page, tab] = window.location.hash.replace(/^#\/?/, "").split("/");
      if (page === "about" && tab && ABOUT_TABS.some((t) => t.id === tab)) setAboutTab(tab as AboutTab);
    };

    const handleStorageChange = () => {
      refreshSavedData();
    };

    const handleFocus = () => {
      refreshSavedData();
    };

    handleHashChange();
    // Saving a new period in the calendar restarts the cycle day: keep the
    // profile form in step so a later Save doesn't put the old number back.
    const handleCycleDayReset = () => {
      const fresh = readProfile();
      setProfile(fresh);
      setProfileDraft((d) => ({ ...d, cycleDay: fresh.cycleDay, cycleDaySetOn: fresh.cycleDaySetOn }));
    };
    window.addEventListener("ivf-cycle-day-reset", handleCycleDayReset);
    window.addEventListener("hashchange", handleHashChange);
    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("ivf-cycle-day-reset", handleCycleDayReset);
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

  const pageHistory = useRef<Page[]>([]);
  const [journeyMinimised, toggleJourney] = useMinimised("journey");

  const navigate = (page: Page, fromBack = false) => {
    if (!activePages.includes(page)) {
      return;
    }
    if (!fromBack && page !== currentPage) {
      pageHistory.current = [...pageHistory.current, currentPage].slice(-20);
    }
    if (page !== "calendar") setCalendarOpenSymptoms(false);
    if (page !== "calendar") setCalendarOpenBbt(false);
  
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

  const backTarget = (): Page => {
    const stack = pageHistory.current.filter((p) => p !== currentPage);
    return stack[stack.length - 1] ?? "home";
  };

  const goBack = () => {
    const target = backTarget();
    const index = pageHistory.current.lastIndexOf(target);
    pageHistory.current = index >= 0 ? pageHistory.current.slice(0, index) : [];
    navigate(target, true);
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
  
  // "Taken ✓" on a dose reminder opens #/medication?taken=<dose>: tick it off and say so.
  // Waits until this phone has caught up with the account, so the tick isn't overwritten.
  const syncReady = DEMO || sync.ready;
  useEffect(() => {
    if (!syncReady) return;
    const markFromReminder = () => {
      const match = window.location.hash.match(/[?&]taken=([^&]+)/);
      if (!match) return;
      window.history.replaceState(null, "", "#/medication");
      setCurrentPage("medication");
      let key = "";
      try {
        key = decodeURIComponent(match[1]);
      } catch {
        return;
      }
      const medicationId = key.split("|")[0];
      if (!medicationId) return;
      let alreadyDone = false;
      let medName = "";
      try {
        const history = JSON.parse(localStorage.getItem("ivf-dose-history") || "{}");
        alreadyDone = Boolean(history && typeof history === "object" && history[key]?.status);
        const meds = JSON.parse(localStorage.getItem(MEDICATION_STORAGE_KEY) || "[]");
        const med = Array.isArray(meds) ? meds.find((m: { id?: unknown }) => m?.id === medicationId) : null;
        medName = typeof med?.name === "string" ? med.name : "";
      } catch {
        /* unreadable: still try to mark it */
      }
      if (!alreadyDone) setDoseStatus({ medicationId, occurrenceKey: key }, "taken");
      showMessage(alreadyDone ? "That dose was already ticked off." : `${medName || "Dose"} marked as taken ✓`);
    };
    markFromReminder();
    window.addEventListener("hashchange", markFromReminder);
    return () => window.removeEventListener("hashchange", markFromReminder);
  }, [syncReady]);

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
      dateOfBirth: profileDraft.dateOfBirth,
      cycleStage: profileDraft.cycleStage,
      cycleDay: profileDraft.cycleDay.trim(),
      cycleDaySetOn: profileDraft.cycleDay.trim() ? todayKey() : "",
      clinic: profileDraft.clinic.trim(),
      reasons: profileDraft.reasons,
      reasonsOther: profileDraft.reasons.includes("Other")
        ? profileDraft.reasonsOther.trim()
        : "",
      healthConditions: profileDraft.healthConditions.trim(),
      treatmentType: profileDraft.treatmentType,
      stimulationProtocol: profileDraft.stimulationProtocol,
      frozenTransferProtocol: profileDraft.frozenTransferProtocol,
      surrogateName: profileDraft.surrogateName.trim(),
    };

    if (!cleanedProfile.preferredName) {
      return;
    }

    localStorage.setItem(
      PROFILE_STORAGE_KEY,
      JSON.stringify(cleanedProfile),
    );
    window.dispatchEvent(new Event("ivf-profile-changed"));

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
   
  

  // Nobody logged in on this phone: show the welcome screen with Log in first.
  if (!DEMO && !sync.ready) return <div style={{ minHeight: "100vh", background: "#f3efe5" }} />;
  if (!DEMO && !sync.session) return <WelcomeScreen />;
  // Preview only: open the login screen with #welcome so it can be seen.
  if (DEMO && (window.location.hash === "#welcome" || !demoMode())) return <WelcomeScreen />;

  return (
    <div className="ivf-app">
      <style>{`
        :root {
          color: #33291f;
          background: #f3efe5;
          font-family: "DM Sans", system-ui, -apple-system, BlinkMacSystemFont,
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
          /* Room for the bottom navigation (about 90px tall) plus a small gap. */
          padding: 26px 20px calc(108px + env(safe-area-inset-bottom));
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
          font-family: "DM Serif Text", Georgia, serif;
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
          font-family: "DM Serif Text", serif;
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
          font-family: "DM Serif Text", Georgia, serif;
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
          font-family: "DM Serif Text", serif;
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
          font-family: "DM Serif Text", Georgia, serif;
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
          font-family: "DM Serif Text", Georgia, serif;
          font-size: 1.06rem;
          font-weight: 600;
        }

        .home-card > p {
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
          font-family: "DM Serif Text", Georgia, serif;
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
          gap: 16px;
        }

        .profile-section {
          display: grid;
          gap: 18px;
          padding: 20px 18px 22px;
          border: 1px solid rgba(98, 61, 32, 0.1);
          border-radius: 26px;
          background: #fffdf8;
          box-shadow: 0 12px 28px -20px rgba(68, 55, 37, 0.35);
        }

        .profile-section-head {
          display: flex;
          align-items: center;
          gap: 12px;
          padding-bottom: 14px;
          border-bottom: 1px solid rgba(98, 61, 32, 0.08);
        }

        .profile-section-title {
          margin: 0;
          font-family: "DM Serif Text", serif;
          font-size: 1.2rem;
          font-weight: 400;
          color: #33291f;
        }

        .profile-section-sub {
          margin: 2px 0 0;
          font-size: 0.82rem;
          color: #8a7a68;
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

.form-field .form-label-text {
          color: #443725;
          font-size: 0.88rem;
          font-weight: 800 !important;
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
          font-family: "DM Serif Text", Georgia, serif;
        }

        .soon-card p {
          margin: 10px 0 0;
          color: #766858;
          line-height: 1.6;
        }

        @media (max-width: 600px) {
          .home-grid {
            grid-template-columns: 1fr;
          }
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
          
        
          
          .reasons-picker { display: grid; gap: 10px; }
          .reasons-chosen { display: flex; flex-wrap: wrap; gap: 6px; }
          .reasons-toggle {
            display: flex; align-items: center; justify-content: space-between; width: 100%;
            min-height: 48px; padding: 0 16px; border-radius: 14px;
            border: 1px solid rgba(125, 129, 93, 0.3); background: #fffdf9;
            font: inherit; font-size: 15px; font-weight: 700; color: #5f6447; cursor: pointer;
          }
          .reasons-groups { display: grid; gap: 16px; padding: 14px; border-radius: 18px; background: #f7f3ea; }
          .reasons-group-label { margin: 0 0 8px; font-size: 12px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #9f6d47; }
          .reasons-chips { display: flex; flex-wrap: wrap; gap: 8px; }
          .reason-chip {
            min-height: 40px; padding: 8px 14px; border-radius: 999px;
            border: 1px solid rgba(125, 129, 93, 0.28); background: #fffdf9;
            font: inherit; font-size: 14px; font-weight: 600; color: #33291f; text-align: left; line-height: 1.3; cursor: pointer;
          }
          .reason-chip[aria-pressed="true"] { background: #6c7150; border-color: #6c7150; color: #fbf8f2; }
          .reason-chip-hint { font-weight: 500; color: #776a5a; }
          .reason-chip[aria-pressed="true"] .reason-chip-hint { color: rgba(251, 248, 242, 0.8); }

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
            font-family: "DM Serif Text", serif;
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

      {DEMO && (
        <div
          role="note"
          style={{
            padding: "calc(6px + env(safe-area-inset-top)) 12px 6px", background: "#33291f", color: "#fbf8f2",
            textAlign: "center", fontSize: 12, fontWeight: 700, letterSpacing: "0.04em",
          }}
        >
          {demoMode() === "signup" ? "Preview · new account" : "Preview · sample data"}
          {" · "}
          <button
            type="button"
            onClick={demoStartAgain}
            style={{ border: "none", background: "none", padding: "4px 2px", color: "#f2c9cf", font: "inherit", textDecoration: "underline", cursor: "pointer" }}
          >
            Start again
          </button>
        </div>
      )}
      <ConfirmHost />
      <AppLockGate />
      <PlanHost />
      {showTesterWelcome && <TesterWelcome onDone={finishTesterWelcome} />}
      {showTour && !showTesterWelcome && (
        <WelcomeTour
          name={DEMO ? demoName() : sync.myName}
          onFinish={(details) => {
            finishTour(details);
            navigate("home");
          }}
          onSupporting={() => {
            finishTour();
            navigate("sharing");
          }}
          onSkip={() => finishTour()}
        />
      )}
      <main className="app-main">
      <Suspense fallback={<PageLoading />}>
      <Fragment key={dataVersion}>
      {pageLocked(plan, currentPage) ? (
        <PlanLocked onNavigate={(p) => navigate(p as Page)} partnerView={partnerView} otherName={partnerView ? sharerName : linkedName} />
      ) : (<>
      {BACK_PAGES.includes(currentPage) && currentPage !== "about" && <PageBack label={PAGE_NAMES[backTarget()] ?? "Back"} onBack={goBack} />}
       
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
          {(partnerView ? myLinkedName : profile.preferredName) ? `, ${partnerView ? myLinkedName : profile.preferredName}` : ""}
        </h1>
        {!(WAIT_STAGES.includes(profile.cycleStage || "") && currentWait()) && <HomeAffirmation />}
      </div>
      <button
        type="button"
        className="me-button"
        onClick={() => navigate("about")}
        aria-label="Go to About me"
      >
        <span className="me-avatar" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="8" r="3.2" />
            <path d="M5.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
          </svg>
        </span>
      </button>
    </header>

    <div className="home-stack">

      {!partnerView && <ModeratorAlerts />}

      <TrialNudge />

      {sync.joined && (
        <button type="button" className="partner-banner" onClick={() => navigate("sharing")}>
          <span className="partner-banner-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="#d77b8f" /></svg>
          </span>
          <span>
            {sync.joined.status === "pending" ? `Waiting for ${sharerName} to accept` : `You're supporting ${sharerName}`}
          </span>
        </button>
      )}

      {DEMO && demoLinked && (
        <button type="button" className="demo-side-bar" onClick={() => setDemoAsPartner(!demoPartnerView)}>
          {demoPartnerView ? `Preview: you're seeing ${myLinkedName}'s side · Switch back` : `Preview: see ${linkedName}'s side of the app ›`}
        </button>
      )}

      {isLinked && <HomeTogetherNudge otherName={partnerView ? sharerName : linkedName} />}

      {show("countdown") && <TestDayResult partnerView={partnerView} />}

      {show("medication") && <TriggerCountdown soon partnerView={partnerView} />}

      {!show("journey") && show("appointments") && RECOVERY_STAGES.includes(profile.cycleStage || "") && <AfterCollection partnerView={partnerView} />}

      {!show("journey") && show("countdown") &&
        (WAIT_STAGES.includes(profile.cycleStage || "") && currentWait() ? <TwoWeekWait partnerView={partnerView} /> : <HomeKeyDate banner />)}

      {show("appointments") && <ProcedureDayCard soon />}

      {show("journey") && (
      <article className="journey-card">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <p className="journey-card-label">{partnerView ? `${sharerName}'s current stage` : "Your current stage"}</p>
          <MinimiseToggle minimised={journeyMinimised} onToggle={toggleJourney} label="your journey card" />
        </div>

        <h2 className="journey-stage">
          {profile.cycleStage ? stageLabel(profile.cycleStage) : "Your journey"}
        </h2>

        {!journeyMinimised && (<>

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

        {(() => {
          const stage = profile.cycleStage || "";
          const wait = currentWait();
          const inWait = show("countdown") && WAIT_STAGES.includes(stage) && Boolean(wait);
          const readyForWait = show("countdown") && !partnerView && BEFORE_WAIT_STAGES.includes(stage) && Boolean(wait);
          const recovering = show("appointments") && RECOVERY_STAGES.includes(stage) && Boolean(recentCollection());
          return (
            <>
              {readyForWait && (
                <div style={{ marginTop: 16, padding: "14px 16px", borderRadius: 20, background: "#fffdf9", border: "1px solid rgba(125,129,93,0.2)" }}>
                  <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: "#33291f" }}>
                    {wait?.kind === "iui" ? "Had your IUI? " : "Had your transfer? "}
                    Move on to the two-week wait to see your day-by-day guide.
                  </p>
                  <button
                    type="button"
                    onClick={() => advanceCycleStage("Two-week wait")}
                    style={{ width: "100%", minHeight: 44, marginTop: 10, border: "none", borderRadius: 999, background: "#7d815d", color: "#fffdf9", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" }}
                  >
                    Start my two-week wait
                  </button>
                </div>
              )}
              {inWait && <TwoWeekWait embedded partnerView={partnerView} />}
              {recovering && <AfterCollection embedded={!inWait} folded={inWait} partnerView={partnerView} />}
              {!inWait && !readyForWait && !recovering && show("countdown") && (
                <div style={{ marginTop: 16 }}>
                  <HomeKeyDate banner />
                </div>
              )}
            </>
          );
        })()}

        <JourneyMap stage={profile.cycleStage} treatmentType={profile.treatmentType} />

        <HomeStageTracker
          cycleStage={profile.cycleStage}
          onAdvanceStage={advanceCycleStage}
          readOnly={partnerView}
          treatmentType={profile.treatmentType}
        />

        {partnerView || profile.preferredName ? (
          <div className="journey-pills">
            <button type="button" className="journey-link journey-link--pill" onClick={() => navigate("timeline")}>
              <Icon name="sprout" size={15} color="inherit" /> {isLinked || !getJourney().solo ? "Our milestones" : "My milestones"} ›
            </button>
            {!partnerView && (
              <button type="button" className="journey-link journey-link--pill journey-link--details" onClick={() => navigate("about")}>
                <Icon name="pencil" size={15} color="inherit" /> Update details ›
              </button>
            )}
          </div>
        ) : (
          <button type="button" className="journey-button" onClick={() => navigate("about")}>
            Add my details
          </button>
        )}
        </>)}
      </article>
      )}

      {partnerView && <PartnerGuide stage={show("journey") ? profile.cycleStage : ""} treatmentType={profile.treatmentType} name={sharerName} />}

      {(show("medication") || show("appointments")) && (
      <MinimiseSection id="today" title="Today">
      <div className="home-grid">
        {show("medication") && (
        <UpcomingCard
          art={<CapsuleArt />}
          tint="#eef0e3"
          eyebrow="Next dose"
          linkLabel={medicationCount > 0 ? "See all" : "Add"}
          onLink={() => navigate("medication")}
        >
          <HomeMedicationSummary />
        </UpcomingCard>
        )}

        {show("appointments") && (
        <UpcomingCard
          art={<CalendarHeartArt />}
          tint="#fbeff0"
          eyebrow="Next appointment"
          linkLabel="See all"
          onLink={() => navigate("appointments")}
        >
          <HomeAppointmentSummary attendOther={isLinked ? (partnerView ? sharerName : linkedName || "") : undefined} />
        </UpcomingCard>
        )}
      </div>

      {show("appointments") && openQuestionCount > 0 && (
        <button type="button" className="home-questions-nudge" onClick={() => navigate("appointments")}>
          <Icon name="chat" size={18} />
          <span>
            {openQuestionCount} {openQuestionCount === 1 ? "question" : "questions"} for your next appointment
          </span>
          <span aria-hidden="true">→</span>
        </button>
      )}
      </MinimiseSection>
      )}

      {show("expenses") && (
      <HomePaymentsDue
        onOpenExpenses={() => {
          setAboutTab("expenses");
          navigate("about");
          window.setTimeout(() => {
            document.getElementById("expenses")?.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
          }, 0);
        }}
      />
      )}

      {show("cycle") && (
      <MinimiseSection id="week" title="This week">
      <HomeWeekCalendar
        hideTitle
        onSelectDate={(dateKey) => {
          setCalendarSelectedDateKey(dateKey);
          navigate("calendar");
        }}
      />
      </MinimiseSection>
      )}

      {show("cycle") && hasBbtReadings() && (
      <MinimiseSection id="bbt" title="Your temperature (BBT)">
        <HomeBbtCard
          onOpenCalendar={() => {
            setCalendarSelectedDateKey(todayKey());
            setCalendarOpenBbt(true);
            navigate("calendar");
          }}
        />
      </MinimiseSection>
      )}

      {/* Everything the two of you share, in one place. */}
      {isLinked && (
      <MinimiseSection id="together" title={`You & ${partnerView ? sharerName : linkedName || "your supporter"}`}>
        <HomePartnerNote otherName={partnerView ? sharerName : linkedName} />
        <div style={{ marginTop: 12 }}>
          <HomeTogether otherName={partnerView ? sharerName : linkedName} />
        </div>
        <PartnerPrompts partnerView={partnerView} partnerName={linkedName} />
        <div style={{ marginTop: 12 }}>
          <PartnerJobs forPartner={partnerView} linked title="Our to-do list" />
        </div>
      </MinimiseSection>
      )}

      <section className="home-support-section">
        <MinimiseSection id="support" title="A little space for you">
        <div className="home-support-grid">
          {partnerView ? <PartnerCheckin myName={myLinkedName} /> : <HomeMoodCheckin showWeek={false} />}
        </div>
        <div style={{ marginTop: 14 }}>
          <CalmCorner collapsible />
        </div>
        {!isLinked && (
        <div style={{ marginTop: 14 }}>
          <PartnerJobs forPartner={partnerView} linked={false} title="To-do list" />
        </div>
        )}
        </MinimiseSection>
      </section>

      <HomeFeedbackPrompt linkedName={(partnerView ? sharerName : linkedName) || undefined} />
      <HomeEmailsPrompt />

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
          <section aria-labelledby="about-title" className="about-v2">
            <style>{ABOUT_STYLES}</style>
            {(() => {
              const request = sync.partners.find((l) => l.status === "pending");
              const linked = sync.partners.find((l) => l.status === "accepted");
              const shareSub = sync.joined
                ? sync.joined.status === "pending"
                  ? `Waiting for ${sharerName}`
                  : "Your link"
                : request
                  ? `${request.name} wants to join`
                  : linked
                    ? `With ${linked.name}`
                    : "Invite partner";
              const who = partnerView ? sharerName : profile.preferredName || sync.myName || "You";
              const stageLine = show("journey")
                ? [stageLabel(profile.cycleStage), profile.cycleDay ? `Cycle day ${profile.cycleDay}` : ""].filter(Boolean).join(" · ")
                : "";
              return (
                <header className="about-hero">
                  <div className="about-hero-row">
                    <button type="button" className="no-print" onClick={goBack} style={backCircle}>
                      <BackIcon label={PAGE_NAMES[backTarget()] ?? "Back"} />
                    </button>
                    <span className="about-hero-avatar" aria-hidden="true">{who.charAt(0).toUpperCase()}</span>
                    <div style={{ minWidth: 0 }}>
                      <h1 id="about-title" className="about-hero-name">{who}</h1>
                      <p className="about-hero-sub">{[partnerView ? "You're supporting them" : "", stageLine].filter(Boolean).join(" · ") || "About me"}</p>
                    </div>
                  </div>
                  <div className="about-quick">
                    <button type="button" className="about-quick-btn" onClick={() => navigate("account")} aria-label="Account: lock and night mode">
                      <span className="about-quick-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#5f6447" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="8" r="3.2" /><path d="M5.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /></svg>
                      </span>
                      Account
                    </button>
                    <button type="button" className="about-quick-btn" onClick={() => navigate("sharing")} aria-label={`Sharing: ${shareSub}`}>
                      <span className="about-quick-icon about-quick-icon--blush" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#a65d68" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7.3a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20Z" /></svg>
                        {request && <span className="about-quick-dot about-quick-dot--alert" />}
                      </span>
                      Sharing
                    </button>
                    <button type="button" className="about-quick-btn" onClick={() => navigate("notifications")} aria-label={`Reminders: ${pushOn === null ? "checking" : pushOn ? "on" : "off"}`}>
                      <span className="about-quick-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#5f6447" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15Z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></svg>
                        {pushOn !== null && <span className={`about-quick-dot${pushOn ? " about-quick-dot--on" : ""}`} />}
                      </span>
                      Reminders
                    </button>
                    <button type="button" className="about-quick-btn" onClick={() => navigate("summary")} aria-label="Treatment summary: one page to show a doctor or nurse">
                      <span className="about-quick-icon about-quick-icon--blush" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#a65d68" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="3.5" width="14" height="17" rx="2.5" /><path d="M9 8.5h6M9 12h6M9 15.5h3.5" /></svg>
                      </span>
                      Summary
                    </button>
                  </div>
                  <div style={{ marginTop: 12 }}>
                    <ContactsCard />
                  </div>
                </header>
              );
            })()}

            <div
              className="about-tabs"
              role="tablist"
              aria-label="About me sections"
              style={{ gridTemplateColumns: `repeat(${aboutTabs.length}, auto)` }}
            >
              {aboutTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={shownAboutTab === t.id}
                  className={`about-tab${shownAboutTab === t.id ? " about-tab--active" : ""}`}
                  onClick={() => setAboutTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {ABOUT_TABS.find((t) => t.id === shownAboutTab)?.intro && <p className="about-tab-intro">{ABOUT_TABS.find((t) => t.id === shownAboutTab)?.intro}</p>}

            {shownAboutTab === "profile" && !show("journey") && <NotShared what="their details" name={sharerName} />}
            {shownAboutTab === "profile" && show("journey") && (
            <div className="profile-wrap">
              <form className="profile-form" onSubmit={saveProfile}>
                <section className="profile-section">
                  <div className="profile-section-head">
                    <IconTile name="people" size={40} bg="#fbeff0" ink="#a65d68" radius={14} />
                    <div>
                      <h3 className="profile-section-title">About you</h3>
                      <p className="profile-section-sub">How the app talks to you</p>
                    </div>
                  </div>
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
                      saveTypedSoon({ preferredName: event.target.value.trim() });
                    }}
                    onBlur={(event) => saveTypedSoon({ preferredName: event.target.value.trim() }, true)}
                    placeholder="The name you would like us to use"
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="pronouns">Pronouns</label>

                  <SelectField
    id="pronouns"
    label="Pronouns"
    value={profileDraft.pronouns}
    onChange={(v) => {
      setProfileDraft((current) => ({ ...current, pronouns: v }));
      saveProfileNow({ pronouns: v });
    }}
    options={pronounOptions}
    placeholder="Choose pronouns (optional)"
    allowClear
  />
                </div>

                <DateOfBirthField
                  value={profileDraft.dateOfBirth}
                  onChange={(dateOfBirth) => {
                    setProfileDraft((current) => ({ ...current, dateOfBirth }));
                    saveProfileNow({ dateOfBirth });
                  }}
                />
               
                </section>

                <section className="profile-section">
                  <div className="profile-section-head">
                    <IconTile name="hospital" size={40} bg="#eef0e3" ink="#5f6544" radius={14} />
                    <div>
                      <h3 className="profile-section-title">Your treatment</h3>
                      <p className="profile-section-sub">Your clinic and where you are now</p>
                    </div>
                  </div>
                <div className="form-field">
                  <label htmlFor="clinic">My clinic</label>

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
                      saveTypedSoon({ clinic: event.target.value.trim() });
                    }}
                    onBlur={(event) => saveTypedSoon({ clinic: event.target.value.trim() }, true)}
                    placeholder="The name of your fertility clinic"
                  />
                  <p className="form-help">
                    This will appear as the saved clinic option when booking appointments.
                  </p>
                </div>
                <div className="form-field">
  <span className="form-label-text" id="treatment-type-label" style={{ display: "block", fontWeight: 700, marginBottom: 8 }}>Type of treatment</span>
  <div role="group" aria-labelledby="treatment-type-label" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
    {(["IVF", "IUI", "Surrogacy"] as const).filter((t) => SURROGACY_ENABLED || t !== "Surrogacy" || profileDraft.treatmentType === "Surrogacy").map((t) => {
      const on = (profileDraft.treatmentType || "IVF") === t;
      return (
        <button
          key={t}
          type="button"
          aria-pressed={on}
          onClick={() => {
            setProfileDraft((current) => ({
              ...current,
              treatmentType: t,
              cycleStage: stagesFor(t).includes(current.cycleStage) ? current.cycleStage : "",
            }));
            setProfileSaved(false);
          }}
          style={{
            minWidth: 76,
            minHeight: 38,
            padding: "0 20px",
            borderRadius: 999,
            border: on ? "1px solid #33291f" : "1px solid rgba(125,129,93,0.35)",
            background: on ? "#33291f" : "#fffdf9",
            color: on ? "#fbf8f2" : "#33291f",
            font: "inherit",
            fontSize: 14,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {t}
        </button>
      );
    })}
  </div>
  <p className="form-help">
    {(profileDraft.treatmentType || "IVF") === "IUI"
      ? "IUI (intrauterine insemination): sperm is placed in the womb around ovulation. The app shows IUI stages and hides the egg and embryo parts."
      : profileDraft.treatmentType === "Surrogacy"
        ? "Surrogacy: your embryos are carried by a surrogate. The app shows surrogacy stages, and medication and appointments as your surrogate's."
        : "IVF, including frozen embryo transfers."}
  </p>
</div>
{profileDraft.treatmentType === "Surrogacy" && (
  <div className="form-field">
    <label htmlFor="surrogate-name">Your surrogate's first name (optional)</label>
    <input
      id="surrogate-name"
      name="surrogate-name"
      type="text"
      autoComplete="off"
      value={profileDraft.surrogateName}
      onChange={(event) => {
        setProfileDraft((current) => ({ ...current, surrogateName: event.target.value }));
        setProfileSaved(false);
      }}
      placeholder="e.g. Sarah"
    />
    <p className="form-help">Used on the Medication and Appointments pages, so it's clear whose they are.</p>
  </div>
)}
                <div className="form-field">
  <label htmlFor="cycle-stage">Cycle stage</label>

  <SelectField
    id="cycle-stage"
    label="Cycle stage"
    value={profileDraft.cycleStage}
    onChange={(v) => {
      setProfileDraft((current) => ({ ...current, cycleStage: v }));
      setProfileSaved(false);
    }}
    options={stagesFor(profileDraft.treatmentType).map((stage) => ({ value: stage, label: stageLabel(stage) }))}
    placeholder="Choose a stage"
    allowClear
  />
</div>

{profileDraft.cycleStage === "Stimulation" && (
  <div className="form-field">
    <label htmlFor="stimulation-protocol">
      Stimulation protocol
    </label>

    <SelectField
    id="stimulation-protocol"
    label="Stimulation protocol"
    value={profileDraft.stimulationProtocol}
    onChange={(v) => {
      setProfileDraft((current) => ({ ...current, stimulationProtocol: v }));
      setProfileSaved(false);
    }}
    options={stimulationProtocols}
    placeholder="Choose a protocol"
    allowClear
  />
  </div>
)}

{profileDraft.cycleStage === "Frozen embryo transfer" && (
  <div className="form-field">
    <label htmlFor="frozen-transfer-protocol">
      Frozen embryo transfer protocol
    </label>

    <SelectField
    id="frozen-transfer-protocol"
    label="Frozen embryo transfer protocol"
    value={profileDraft.frozenTransferProtocol}
    onChange={(v) => {
      setProfileDraft((current) => ({ ...current, frozenTransferProtocol: v }));
      setProfileSaved(false);
    }}
    options={frozenTransferProtocols}
    placeholder="Choose a protocol"
    allowClear
  />
  </div>
)}
                <div className="form-field">
                  <label htmlFor="cycle-day">Cycle day</label>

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
               
                </section>

                <section className="profile-section">
                  <div className="profile-section-head">
                    <IconTile name="sprout" size={40} bg="#f6efe2" ink="#9f6d47" radius={14} />
                    <div>
                      <h3 className="profile-section-title">Your path to a family</h3>
                      <p className="profile-section-sub">Optional, and only you can see this</p>
                    </div>
                  </div>
                <div className="form-field">
  <p className="form-help" style={{ marginTop: 0 }}>Choose any that apply. It helps the app fit you, for example leaving out sperm sample tips if you're using a donor.</p>
  <div className="reasons-picker" ref={reasonsDropdownRef}>
    {profileDraft.reasons.length > 0 && (
      <div className="reasons-chosen">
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
    <button
      type="button"
      className="reasons-toggle"
      aria-expanded={reasonsDropdownOpen}
      onClick={() => setReasonsDropdownOpen((open) => !open)}
    >
      {reasonsDropdownOpen ? "Done" : profileDraft.reasons.length ? "Change reasons" : "Choose reasons"}
      <span className={`reasons-chevron ${reasonsDropdownOpen ? "open" : ""}`} aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}><path d="m6 9 6 6 6-6" /></svg></span>
    </button>
    {reasonsDropdownOpen && (
      <div className="reasons-groups">
        {REASON_CATEGORIES.map((category) => (
          <div className="reasons-group" key={category.label}>
            <p className="reasons-group-label">{category.label}</p>
            <div className="reasons-chips" role="group" aria-label={category.label}>
              {category.options.map((option) => {
                const on = profileDraft.reasons.includes(option.label);
                return (
                  <button
                    type="button"
                    key={option.label}
                    className="reason-chip"
                    aria-pressed={on}
                    onClick={() => toggleReason(option.label)}
                  >
                    {on && <span aria-hidden="true">✓ </span>}
                    {option.label}
                    {option.hint && <span className="reason-chip-hint"> · {option.hint}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <button type="button" className="save-button" style={{ marginTop: 0 }} onClick={() => setReasonsDropdownOpen(false)}>
          Done
        </button>
      </div>
    )}
  </div>

  {profileDraft.reasons.includes("Other") && (
    <input
      type="text"
      className="form-input"
      placeholder="Please tell us more…"
      value={profileDraft.reasonsOther}
      onChange={(event) =>
        setProfileDraft((prev) => ({ ...prev, reasonsOther: event.target.value }))
      }
      style={{ marginTop: "10px" }}
      
    />
  )}
  
</div>

                </section>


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
            )}
            {shownAboutTab === "health" && <HealthTracker />}
            {shownAboutTab === "embryos" && (show("embryos") ? <><CycleComparison /><EmbryoBank savedClinic={profile.clinic} /></> : <NotShared what="their embryo bank" name={sharerName} />)}
            {shownAboutTab === "results" && !show("results") && <NotShared what="their results" name={sharerName} />}
            {shownAboutTab === "results" && show("results") && <HcgTracker />}
            {shownAboutTab === "results" && show("results") && (
              <Results
                onEditAppointment={(appointmentId) => {
                  setAppointmentToEditId(appointmentId);
                  navigate("appointments");
                }}
              />
            )}
            {shownAboutTab === "expenses" && (show("expenses") ? <Expenses /> : <NotShared what="their expenses" name={sharerName} />)}
          </section>
        )}

        {currentPage === "medication" && (
          <section className="medication-page" aria-label="Medication">
            {show("medication") ? (
              <MedicationTracker
                extrasSlot={<DeliveryChecker bare />}
                onOpenInjectionTips={() => navigate("injection-tips")}
                onLogSideEffects={() => {
                  setCalendarSelectedDateKey(localDateKey());
                  setCalendarOpenSymptoms(true);
                  navigate("calendar");
                }}
              />
            ) : (
              <NotShared what="their medication" name={sharerName} />
            )}
          </section>
        )}
        {currentPage === "calendar" && (
          <section className="calendar-page" aria-label="Calendar">
           {show("cycle") ? (
           <CalendarPage
  initialSelectedDateKey={calendarSelectedDateKey}
  openSymptoms={calendarOpenSymptoms}
  openBbt={calendarOpenBbt}
/>
           ) : <NotShared what="their calendar" name={sharerName} />}
             </section>
        )}

{currentPage === "appointments" && (
  <section
    className="appointments-page"
    aria-label="Appointments"
  >
    {show("appointments") ? (
    <AppointmentTracker
  appointmentToEditId={appointmentToEditId}
  onAppointmentEditOpened={() => {setAppointmentToEditId(null);
  }}
  bagForPartner={partnerView}
  bagOtherName={partnerView ? sync.joined?.name || undefined : linkedName}
  attendOther={isLinked ? (partnerView ? sharerName : linkedName || "") : undefined}
/>
    ) : <NotShared what="their appointments" name={sharerName} />}
  </section>
)}

{currentPage === "community" && (
  <CommunityPage onNavigate={(page) => navigate(page as Page)} forumAvailable={forumAvailable} partnerView={partnerView} />
)}

{currentPage === "forum" && <ForumPage onBack={() => navigate("community")} />}

{currentPage === "recipes" && <RecipesPage onBack={() => navigate("community")} />}

{currentPage === "account" && <AccountPage />}

{currentPage === "summary" && <TreatmentSummary canEditNotes={!partnerView} />}
{currentPage === "circle" && <SupportCircle />}
{currentPage === "timeline" && (
  <TimelinePage
    treatmentType={profile.treatmentType}
    linked={isLinked}
    otherName={partnerView ? sharerName : linkedName}
    solo={!isLinked && getJourney().solo}
  />
)}

{currentPage === "time-off" && <TimeOffPlanner onBack={() => navigate("appointments")} />}

{currentPage === "notifications" && <NotificationsPage onSetUpAccount={() => navigate("sharing")} />}

{currentPage === "sharing" && (
  <SharingPage
    onOpenSection={(section) => {
      const aboutTabs: Partial<Record<typeof section, AboutTab>> = {
        results: "results",
        embryos: "embryos",
        expenses: "expenses",
      };
      const pages: Partial<Record<typeof section, Page>> = {
        journey: "home",
        countdown: "home",
        appointments: "appointments",
        medication: "medication",
        cycle: "calendar",
        recipes: "recipes",
      };
      const tab = aboutTabs[section];
      if (tab) {
        setAboutTab(tab);
        navigate("about");
      } else {
        navigate(pages[section] ?? "home");
      }
    }}
  />
)}

{currentPage === "ivf-guide" && (
  <IvfGuidePage
    onBack={() => navigate("community")}
    onOpenArticle={(id) => navigate(id as Page)}
    supporterLabel={(() => {
      if (partnerView) return "For you";
      const name = sync.partners.find((l) => l.status === "accepted")?.name;
      return name ? `For ${name}` : "For a supporter";
    })()}
  />
)}

{communityArticles.map(
  (article) =>
    currentPage === article.id && (
      <ArticlePage
        key={article.id}
        article={article}
        onBack={() => navigate("community")}
        onOpenArticle={(id) => navigate(id as Page)}
      />
    )
)}
      </>)}
      </Fragment>
      </Suspense>
      </main>

      <BottomNav
        currentPage={currentPage}
        onNavigate={navigate}
      />
    </div>
  );
}
