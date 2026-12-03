import { syncEmbryoTotals } from "./EmbryoUpdates";
import { DateField } from "./Pickers";
import { askConfirm } from "./ConfirmSheet";
import { useEffect, useState, type FormEvent } from "react";
import { readEggCollectionAppointments } from "../utils/treatmentRounds";
import "./Results.css";

const STORAGE_KEY = "ivf-results";

/* ---------------------------------------------------
   Result groups
--------------------------------------------------- */
const resultGroups = [
  {
    label: "Hormones & fertility",
    results: [
      "FSH",
      "LH",
      "Estradiol",
      "Progesterone",
      "AMH",
      "Testosterone",
      "Prolactin",
      "TSH",
    ],
  },
  {
    label: "General blood tests",
    results: [
      "Full blood count",
      "Liver function tests",
      "Kidney function tests",
      "Vitamin D",
      "Ferritin",
      "HbA1c",
    ],
  },
  {
    label: "Screening",
    results: [
      "Sexual health screening",
      "Rubella immunity",
      "Thrombophilia screening",
    ],
  },
  {
    label: "Scans & monitoring",
    results: [
      "Endometrial scan",
      "Follicle monitoring scan",
      "Baseline scan",
    ],
  },
  {
    label: "Egg collection & laboratory",
    results: [
      "Eggs collected",
      "Eggs fertilised",
      "Embryo grade",
      "Embryos frozen",
    ],
  },
  {
    label: "Semen testing",
    results: [
      "Sperm count",
      "Sperm motility",
      "Sperm morphology",
      "DNA fragmentation",
    ],
  },
  {
    label: "Pregnancy monitoring",
    results: ["Beta hCG", "Early pregnancy scan"],
  },
  {
    label: "Other investigations",
    results: [],
  },
];

/* ---------------------------------------------------
   Full blood count
--------------------------------------------------- */
interface FullBloodCountEntry {
  value: string;
  unit: string;
  referenceRange: string;
}

interface FullBloodCountDetails {
  whiteBloodCells: FullBloodCountEntry;
  redBloodCells: FullBloodCountEntry;
  haemoglobin: FullBloodCountEntry;
  haematocrit: FullBloodCountEntry;
  meanCellVolume: FullBloodCountEntry;
  meanCellHaemoglobin: FullBloodCountEntry;
  meanCellHaemoglobinConc: FullBloodCountEntry;
  redCellDistributionWidth: FullBloodCountEntry;
  platelets: FullBloodCountEntry;
  neutrophils: FullBloodCountEntry;
  lymphocytes: FullBloodCountEntry;
  monocytes: FullBloodCountEntry;
  eosinophils: FullBloodCountEntry;
  basophils: FullBloodCountEntry;
  nucleatedRedBloodCells: FullBloodCountEntry;
}

const fullBloodCountTests: { key: keyof FullBloodCountDetails; label: string }[] = [
  { key: "whiteBloodCells", label: "White blood cells" },
  { key: "redBloodCells", label: "Red blood cells" },
  { key: "haemoglobin", label: "Haemoglobin" },
  { key: "haematocrit", label: "Haematocrit" },
  { key: "meanCellVolume", label: "Mean cell volume" },
  { key: "meanCellHaemoglobin", label: "Mean cell haemoglobin" },
  { key: "meanCellHaemoglobinConc", label: "Mean cell haemoglobin concentration" },
  { key: "redCellDistributionWidth", label: "Red cell distribution width" },
  { key: "platelets", label: "Platelets" },
  { key: "neutrophils", label: "Neutrophils" },
  { key: "lymphocytes", label: "Lymphocytes" },
  { key: "monocytes", label: "Monocytes" },
  { key: "eosinophils", label: "Eosinophils" },
  { key: "basophils", label: "Basophils" },
  { key: "nucleatedRedBloodCells", label: "Nucleated red blood cells" },
];

const createEmptyFullBloodCountEntry = (): FullBloodCountEntry => ({
  value: "",
  unit: "",
  referenceRange: "",
});

const createEmptyFullBloodCount = (): FullBloodCountDetails => {
  const entry = {} as FullBloodCountDetails;
  fullBloodCountTests.forEach(({ key }) => {
    entry[key] = { ...createEmptyFullBloodCountEntry(), unit: FBC_UNITS[key] ?? "" };
  });
  return entry;
};

/* ---------------------------------------------------
   Screening / scan types
--------------------------------------------------- */
type ScreeningResult = "" | "Not tested" | "Negative" | "Positive" | "Pending";

const screeningChoices: ScreeningResult[] = [
  "Not tested",
  "Negative",
  "Positive",
  "Pending",
];

interface SexualHealthResults {
  chlamydia: ScreeningResult;
  gonorrhoea: ScreeningResult;
  hiv: ScreeningResult;
  hepatitisB: ScreeningResult;
  hepatitisC: ScreeningResult;
  syphilis: ScreeningResult;
}

const emptySexualHealthResults: SexualHealthResults = {
  chlamydia: "",
  gonorrhoea: "",
  hiv: "",
  hepatitisB: "",
  hepatitisC: "",
  syphilis: "",
};

const sexualHealthLabels: Record<keyof SexualHealthResults, string> = {
  chlamydia: "Chlamydia",
  gonorrhoea: "Gonorrhoea",
  hiv: "HIV",
  hepatitisB: "Hepatitis B",
  hepatitisC: "Hepatitis C",
  syphilis: "Syphilis",
};

interface EndometrialScanDetails {
  liningThickness: string;
  appearance: string;
}

const emptyEndometrialScan: EndometrialScanDetails = {
  liningThickness: "",
  appearance: "",
};

const endometrialAppearanceOptions = [
  "Trilaminar",
  "Homogeneous",
  "Other",
];

interface FollicleMonitoringDetails {
  leftCount: string;
  leftSizes: string;
  rightCount: string;
  rightSizes: string;
}

const emptyFollicleMonitoring: FollicleMonitoringDetails = {
  leftCount: "",
  leftSizes: "",
  rightCount: "",
  rightSizes: "",
};

/* ---------------------------------------------------
   Saved result / draft
--------------------------------------------------- */
interface SavedResult {
  id: string;
  createdAt: string;
  updatedAt: string;
  date: string;
  resultFor: string;
  customResultFor?: string;
  value?: string;
  unit?: string;
  referenceRange?: string;
  notes?: string;
  sexualHealthResults?: SexualHealthResults;
  endometrialScan?: EndometrialScanDetails;
  follicleMonitoring?: FollicleMonitoringDetails;
  fullBloodCount?: FullBloodCountDetails;
  panel?: Record<string, PanelEntry>;
}

interface ResultDraft {
  date: string;
  resultFor: string;
  customResultFor: string;
  value: string;
  unit: string;
  referenceRange: string;
  notes: string;
  sexualHealthResults: SexualHealthResults;
  endometrialScan: EndometrialScanDetails;
  follicleMonitoring: FollicleMonitoringDetails;
  fullBloodCount?: FullBloodCountDetails;
  panel?: Record<string, PanelEntry>;
}

const createEmptyDraft = (): ResultDraft => ({
  date: "",
  resultFor: "",
  customResultFor: "",
  value: "",
  unit: "",
  referenceRange: "",
  notes: "",
  sexualHealthResults: { ...emptySexualHealthResults },
  endometrialScan: { ...emptyEndometrialScan },
  follicleMonitoring: { ...emptyFollicleMonitoring },
});

/* ---------------------------------------------------
   Storage helpers
--------------------------------------------------- */
const loadResults = (): SavedResult[] => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Failed to load results.", error);
    return [];
  }
};

const saveResults = (results: SavedResult[]) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(results));
  } catch (error) {
    console.error("Failed to save results.", error);
  }
};

const createResultId = (): string => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `result-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const formatDate = (value: string): string => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const getResultName = (result: SavedResult): string => {
  if (result.resultFor === "Other") {
    return result.customResultFor?.trim() || "Other result";
  }
  return result.resultFor;
};

const createSexualHealthSummary = (results: SexualHealthResults): string => {
  return (Object.keys(sexualHealthLabels) as (keyof SexualHealthResults)[])
    .map((key) => `${sexualHealthLabels[key]}: ${results[key] || "Not tested"}`)
    .join(", ");
};

const createEndometrialSummary = (details: EndometrialScanDetails): string => {
  const parts: string[] = [];
  if (details.liningThickness) {
    parts.push(`Lining ${details.liningThickness}mm`);
  }
  if (details.appearance) {
    parts.push(details.appearance);
  }
  return parts.join(" — ");
};

const createFollicleSummary = (details: FollicleMonitoringDetails): string => {
  const parts: string[] = [];
  if (details.leftCount || details.leftSizes) {
    parts.push(
      `Left ovary: ${details.leftCount || "0"} follicle(s)${
        details.leftSizes ? ` — ${details.leftSizes}mm` : ""
      }`,
    );
  }
  if (details.rightCount || details.rightSizes) {
    parts.push(
      `Right ovary: ${details.rightCount || "0"} follicle(s)${
        details.rightSizes ? ` — ${details.rightSizes}mm` : ""
      }`,
    );
  }
  return parts.join("; ");
};

/* ---------------------------------------------------
   Units
--------------------------------------------------- */
const RESULT_UNIT_OPTIONS: string[] = [
  "pmol/L",
  "nmol/L",
  "mmol/L",
  "µmol/L",
  "IU/L",
  "mIU/L",
  "IU/mL",
  "mIU/mL",
  "ng/mL",
  "ng/dL",
  "pg/mL",
  "µg/L",
  "mg/L",
  "g/L",
  "mm",
  "cm",
  "mL",
  "°C",
  "°F",
  "U/L",
  "mU/L",
  "mmol/mol",
  "mL/min/1.73m²",
  "%",
  "million/mL",
  "million",
  "×10⁹/L",
  "×10¹²/L",
  "fL",
  "pg",
  "L/L",
];

const CUSTOM_UNIT_VALUE = "__custom_unit__";

/* ---------------------------------------------------
   What each test looks like: its usual UK units, or a
   choice list, or several rows (a panel).
--------------------------------------------------- */
interface PanelRow {
  key: string;
  label: string;
  units?: string[];
  choices?: string[];
  placeholder?: string;
}

type TestSpec =
  | { kind: "number"; units: string[]; hint?: string; placeholder?: string }
  | { kind: "count"; label: string; hint?: string }
  | { kind: "text"; label: string; placeholder?: string; hint?: string }
  | { kind: "choice"; label: string; choices: string[]; hint?: string }
  | { kind: "panel"; rows: PanelRow[]; hint?: string };

const TEST_SPECS: Record<string, TestSpec> = {
  FSH: { kind: "number", units: ["IU/L"], placeholder: "e.g. 6.5", hint: "Usually taken on day 2 to 5 of your cycle." },
  LH: { kind: "number", units: ["IU/L"], placeholder: "e.g. 5.2" },
  Estradiol: { kind: "number", units: ["pmol/L", "pg/mL"], placeholder: "e.g. 250", hint: "Also called oestradiol or E2. UK labs usually use pmol/L." },
  Progesterone: { kind: "number", units: ["nmol/L", "ng/mL"], placeholder: "e.g. 35", hint: "UK labs usually use nmol/L." },
  AMH: { kind: "number", units: ["pmol/L", "ng/mL"], placeholder: "e.g. 18", hint: "UK labs usually use pmol/L (1 ng/mL is about 7.1 pmol/L)." },
  Testosterone: { kind: "number", units: ["nmol/L"], placeholder: "e.g. 1.2" },
  Prolactin: { kind: "number", units: ["mIU/L", "ng/mL"], placeholder: "e.g. 250" },
  TSH: { kind: "number", units: ["mIU/L", "mU/L"], placeholder: "e.g. 1.8", hint: "mIU/L and mU/L are the same." },
  "Full blood count": { kind: "panel", rows: [] },
  "Liver function tests": {
    kind: "panel",
    rows: [
      { key: "alt", label: "ALT", units: ["U/L"] },
      { key: "ast", label: "AST", units: ["U/L"] },
      { key: "alp", label: "ALP (alkaline phosphatase)", units: ["U/L"] },
      { key: "ggt", label: "GGT", units: ["U/L"] },
      { key: "bilirubin", label: "Bilirubin", units: ["µmol/L"] },
      { key: "albumin", label: "Albumin", units: ["g/L"] },
    ],
  },
  "Kidney function tests": {
    kind: "panel",
    rows: [
      { key: "sodium", label: "Sodium", units: ["mmol/L"] },
      { key: "potassium", label: "Potassium", units: ["mmol/L"] },
      { key: "urea", label: "Urea", units: ["mmol/L"] },
      { key: "creatinine", label: "Creatinine", units: ["µmol/L"] },
      { key: "egfr", label: "eGFR", units: ["mL/min/1.73m²"] },
    ],
  },
  "Vitamin D": { kind: "number", units: ["nmol/L", "ng/mL"], placeholder: "e.g. 60", hint: "UK labs usually use nmol/L." },
  Ferritin: { kind: "number", units: ["µg/L", "ng/mL"], placeholder: "e.g. 45", hint: "µg/L and ng/mL are the same." },
  HbA1c: { kind: "number", units: ["mmol/mol", "%"], placeholder: "e.g. 36", hint: "UK labs usually use mmol/mol." },
  "Rubella immunity": {
    kind: "choice",
    label: "Result",
    choices: ["Immune", "Not immune", "Borderline (equivocal)", "Waiting for result"],
    hint: "If the report gives a level (in IU/mL), you can add it in the notes.",
  },
  "Thrombophilia screening": {
    kind: "choice",
    label: "Result",
    choices: ["Normal", "Abnormal", "Waiting for result"],
    hint: "Add which tests were done or anything flagged in the notes.",
  },
  "Baseline scan": {
    kind: "panel",
    rows: [
      { key: "afcLeft", label: "Antral follicles, left ovary", placeholder: "e.g. 7" },
      { key: "afcRight", label: "Antral follicles, right ovary", placeholder: "e.g. 6" },
      { key: "lining", label: "Lining thickness", units: ["mm"], placeholder: "e.g. 4" },
      { key: "cysts", label: "Cysts seen?", choices: ["No", "Yes"] },
    ],
  },
  "Eggs collected": { kind: "count", label: "Number of eggs" },
  "Eggs fertilised": { kind: "count", label: "Number fertilised" },
  "Embryo grade": {
    kind: "text",
    label: "Grade",
    placeholder: "e.g. 4AA",
    hint: "Blastocysts are usually graded by expansion (1 to 6), then two letters (A to C) for the inner cells and outer layer.",
  },
  "Embryos frozen": { kind: "count", label: "Number frozen" },
  "Sperm count": { kind: "number", units: ["million/mL", "million"], placeholder: "e.g. 45", hint: "Concentration is in million/mL. Some reports also give a total count (in million)." },
  "Sperm motility": { kind: "number", units: ["%"], placeholder: "e.g. 45", hint: "Progressive motility is usually the main figure." },
  "Sperm morphology": { kind: "number", units: ["%"], placeholder: "e.g. 4", hint: "The percentage of normal forms." },
  "DNA fragmentation": { kind: "number", units: ["%"], placeholder: "e.g. 15", hint: "Sometimes called DFI (DNA fragmentation index)." },
  "Beta hCG": { kind: "number", units: ["IU/L", "mIU/mL"], placeholder: "e.g. 120", hint: "IU/L and mIU/mL are the same." },
  "Early pregnancy scan": {
    kind: "panel",
    rows: [
      { key: "sacs", label: "Pregnancy sacs", placeholder: "e.g. 1" },
      { key: "heartbeat", label: "Heartbeat seen?", choices: ["Yes", "Not yet", "No"] },
      { key: "crl", label: "Crown–rump length", units: ["mm"], placeholder: "e.g. 8" },
      { key: "gestation", label: "Weeks by scan", placeholder: "e.g. 7+2" },
    ],
  },
};

/** Usual UK unit for each part of a full blood count. */
const FBC_UNITS: Record<string, string> = {
  whiteBloodCells: "×10⁹/L",
  redBloodCells: "×10¹²/L",
  haemoglobin: "g/L",
  haematocrit: "L/L",
  meanCellVolume: "fL",
  meanCellHaemoglobin: "pg",
  meanCellHaemoglobinConc: "g/L",
  redCellDistributionWidth: "%",
  platelets: "×10⁹/L",
  neutrophils: "×10⁹/L",
  lymphocytes: "×10⁹/L",
  monocytes: "×10⁹/L",
  eosinophils: "×10⁹/L",
  basophils: "×10⁹/L",
  nucleatedRedBloodCells: "×10⁹/L",
};

const FBC_UNIT_CHOICES = ["×10⁹/L", "×10¹²/L", "g/L", "g/dL", "L/L", "%", "fL", "pg"];

interface PanelEntry {
  value: string;
  unit: string;
  referenceRange: string;
}

const panelRows = (resultFor: string): PanelRow[] => {
  const spec = TEST_SPECS[resultFor];
  return spec && spec.kind === "panel" ? spec.rows : [];
};

const createEmptyPanel = (resultFor: string): Record<string, PanelEntry> => {
  const panel: Record<string, PanelEntry> = {};
  panelRows(resultFor).forEach((row) => {
    panel[row.key] = { value: "", unit: row.units?.[0] ?? "", referenceRange: "" };
  });
  return panel;
};

/* ---------------------------------------------------
   Props
--------------------------------------------------- */
interface ResultsProps {
  onEditAppointment: (appointmentId: string) => void;
}

/* =====================================================
   COMPONENT
===================================================== */
export default function Results({ onEditAppointment }: ResultsProps) {
  const [results, setResults] = useState<SavedResult[]>([]);
  const [appointments, setAppointments] = useState(
    readEggCollectionAppointments(),
  );
  const [draft, setDraft] = useState<ResultDraft>(createEmptyDraft());
  const [isCustomUnit, setIsCustomUnit] = useState(false);
  const [customFbcUnits, setCustomFbcUnits] = useState<Record<string, boolean>>(
    {},
  );
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedResultIds, setExpandedResultIds] = useState<string[]>([]);
  const [showAllResults, setShowAllResults] = useState(false);
  useEffect(() => {
    setResults(loadResults());
  }, []);

  useEffect(() => {
    const refreshAppointments = () => {
      setAppointments(readEggCollectionAppointments());
    };

    syncEmbryoTotals();
    refreshAppointments();
    window.addEventListener("ivf-appointments-updated", refreshAppointments);
    window.addEventListener("storage", refreshAppointments);

    return () => {
      window.removeEventListener(
        "ivf-appointments-updated",
        refreshAppointments,
      );
      window.removeEventListener("storage", refreshAppointments);
    };
  }, []);

  /* ------------------ Draft updaters ------------------ */
  const updateDraft = (
    field: keyof Omit<
      ResultDraft,
      "sexualHealthResults" | "endometrialScan" | "follicleMonitoring" | "panel" | "fullBloodCount"
    >,
    value: string,
  ) => {
    setDraft((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const updateSexualHealthResult = (
    field: keyof SexualHealthResults,
    value: ScreeningResult,
  ) => {
    setDraft((current) => ({
      ...current,
      sexualHealthResults: {
        ...current.sexualHealthResults,
        [field]: value,
      },
    }));
  };

  const updateEndometrialScan = (
    field: keyof EndometrialScanDetails,
    value: string,
  ) => {
    setDraft((current) => ({
      ...current,
      endometrialScan: {
        ...current.endometrialScan,
        [field]: value,
      },
    }));
  };

  const updateFollicleMonitoring = (
    field: keyof FollicleMonitoringDetails,
    value: string,
  ) => {
    setDraft((current) => ({
      ...current,
      follicleMonitoring: {
        ...current.follicleMonitoring,
        [field]: value,
      },
    }));
  };

  const updateFullBloodCount = (
    test: keyof FullBloodCountDetails,
    field: keyof FullBloodCountEntry,
    value: string,
  ) => {
    setDraft((previous) => ({
      ...previous,
      fullBloodCount: {
        ...(previous.fullBloodCount ?? createEmptyFullBloodCount()),
        [test]: {
          ...(previous.fullBloodCount?.[test] ??
            createEmptyFullBloodCountEntry()),
          [field]: value,
        },
      },
    }));
  };

  const updatePanel = (key: string, field: keyof PanelEntry, value: string) => {
    setDraft((previous) => {
      const panel = previous.panel ?? createEmptyPanel(previous.resultFor);
      return { ...previous, panel: { ...panel, [key]: { ...(panel[key] ?? { value: "", unit: "", referenceRange: "" }), [field]: value } } };
    });
  };

  const resetForm = () => {
    setDraft(createEmptyDraft());
    setIsCustomUnit(false);
    setCustomFbcUnits({});
    setEditingId(null);
    setIsFormOpen(false);
  };

  const openNewResultForm = () => {
    setDraft(createEmptyDraft());
    setIsCustomUnit(false);
    setCustomFbcUnits({});
    setEditingId(null);
    setIsFormOpen(true);
  };

  const handleResultForChange = (resultFor: string) => {
    setIsCustomUnit(false);
    setCustomFbcUnits({});

    setDraft((current) => ({
      ...current,
      resultFor,
      customResultFor: resultFor === "Other" ? current.customResultFor : "",
      value: "",
      unit: (() => {
        const spec = TEST_SPECS[resultFor];
        return spec && spec.kind === "number" ? spec.units[0] : "";
      })(),
      referenceRange: "",
      panel: panelRows(resultFor).length ? createEmptyPanel(resultFor) : undefined,
      sexualHealthResults: { ...emptySexualHealthResults },
      endometrialScan: { ...emptyEndometrialScan },
      follicleMonitoring: { ...emptyFollicleMonitoring },
      fullBloodCount:
        resultFor === "Full blood count"
          ? createEmptyFullBloodCount()
          : undefined,
    }));
  };

  /* ------------------ Begin editing ------------------ */
  const beginEditing = (result: SavedResult) => {
    const savedUnit = result.unit ?? "";

    setDraft({
      date: result.date,
      resultFor: result.resultFor,
      customResultFor: result.customResultFor ?? "",
      value: result.value ?? "",
      unit: savedUnit,
      referenceRange: result.referenceRange ?? "",
      notes: result.notes ?? "",
      sexualHealthResults: { ...emptySexualHealthResults, ...(result.sexualHealthResults ?? {}) },
      panel: panelRows(result.resultFor).length ? { ...createEmptyPanel(result.resultFor), ...(result.panel ?? {}) } : undefined,
      endometrialScan: result.endometrialScan
        ? { ...result.endometrialScan }
        : { ...emptyEndometrialScan },
      follicleMonitoring: result.follicleMonitoring
        ? { ...result.follicleMonitoring }
        : { ...emptyFollicleMonitoring },
      fullBloodCount:
        result.resultFor === "Full blood count"
          ? result.fullBloodCount ?? createEmptyFullBloodCount()
          : undefined,
    });

    const fbc = result.fullBloodCount ?? createEmptyFullBloodCount();

    const next: Record<string, boolean> = {};
    fullBloodCountTests.forEach(({ key }) => {
      const savedFbcUnit = fbc?.[key]?.unit ?? "";
      next[key] =
        Boolean(savedFbcUnit) && !RESULT_UNIT_OPTIONS.includes(savedFbcUnit);
    });

    setCustomFbcUnits(next);
    const editSpec = TEST_SPECS[result.resultFor];
    const knownUnits = editSpec && editSpec.kind === "number" ? editSpec.units : RESULT_UNIT_OPTIONS;
    setIsCustomUnit(Boolean(savedUnit) && !knownUnits.includes(savedUnit));

    setEditingId(result.id);
    setIsFormOpen(true);
  };

  /* ------------------ Submit ------------------ */
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedDate = (draft.date ?? "").trim();
    const trimmedResultFor = (draft.resultFor ?? "").trim();
    const trimmedCustomResultFor = (draft.customResultFor ?? "").trim();

    let savedValue = (draft.value ?? "").trim();
    let savedUnit = (draft.unit ?? "").trim();
    let savedReferenceRange = (draft.referenceRange ?? "").trim();

    if (trimmedResultFor === "Sexual health screening") {
      savedValue = createSexualHealthSummary(draft.sexualHealthResults);
      savedUnit = "";
      savedReferenceRange = "";
    }

    if (trimmedResultFor === "Endometrial scan") {
      const liningThickness = (
        draft.endometrialScan?.liningThickness ?? ""
      ).trim();
      const appearance = (draft.endometrialScan?.appearance ?? "").trim();

      savedValue = createEndometrialSummary({ liningThickness, appearance });
      savedUnit = "";
      savedReferenceRange = "";
    }

    if (trimmedResultFor === "Follicle monitoring scan") {
      const leftCount = (draft.follicleMonitoring?.leftCount ?? "").trim();
      const rightCount = (draft.follicleMonitoring?.rightCount ?? "").trim();
      const leftSizes = (draft.follicleMonitoring?.leftSizes ?? "").trim();
      const rightSizes = (draft.follicleMonitoring?.rightSizes ?? "").trim();

      savedValue = createFollicleSummary({
        leftCount,
        leftSizes,
        rightCount,
        rightSizes,
      });
      savedUnit = "";
      savedReferenceRange = "";
    }

    const submitSpec = TEST_SPECS[trimmedResultFor];
    const isPanel = panelRows(trimmedResultFor).length > 0;
    if (isPanel) {
      savedValue = "";
      savedUnit = "";
      savedReferenceRange = "";
    }
    if (submitSpec && (submitSpec.kind === "count" || submitSpec.kind === "text" || submitSpec.kind === "choice")) {
      savedUnit = "";
      savedReferenceRange = "";
    }
    const savedPanel = isPanel ? draft.panel ?? createEmptyPanel(trimmedResultFor) : undefined;

    const now = new Date().toISOString();

    if (editingId) {
      const updatedResults = results.map((result) =>
        result.id === editingId
          ? {
              ...result,
              date: trimmedDate,
              resultFor: trimmedResultFor,
              customResultFor: trimmedCustomResultFor,
              value: savedValue,
              unit: savedUnit,
              referenceRange: savedReferenceRange,
              notes: (draft.notes ?? "").trim(),
              sexualHealthResults:
                trimmedResultFor === "Sexual health screening"
                  ? { ...draft.sexualHealthResults }
                  : undefined,
              endometrialScan:
                trimmedResultFor === "Endometrial scan"
                  ? {
                      liningThickness: (
                        draft.endometrialScan?.liningThickness ?? ""
                      ).trim(),
                      appearance: (
                        draft.endometrialScan?.appearance ?? ""
                      ).trim(),
                    }
                  : undefined,
              follicleMonitoring:
                trimmedResultFor === "Follicle monitoring scan"
                  ? {
                      leftCount: (
                        draft.follicleMonitoring?.leftCount ?? ""
                      ).trim(),
                      leftSizes: (
                        draft.follicleMonitoring?.leftSizes ?? ""
                      ).trim(),
                      rightCount: (
                        draft.follicleMonitoring?.rightCount ?? ""
                      ).trim(),
                      rightSizes: (
                        draft.follicleMonitoring?.rightSizes ?? ""
                      ).trim(),
                    }
                  : undefined,
              fullBloodCount:
                trimmedResultFor === "Full blood count"
                  ? draft.fullBloodCount ?? createEmptyFullBloodCount()
                  : undefined,
              panel: savedPanel,
              updatedAt: now,
            }
          : result,
      );

      setResults(updatedResults);
      saveResults(updatedResults);
      resetForm();
      return;
    }

    const newResult: SavedResult = {
      id: createResultId(),
      createdAt: now,
      updatedAt: now,
      date: trimmedDate,
      resultFor: trimmedResultFor,
      customResultFor: trimmedCustomResultFor,
      value: savedValue,
      unit: savedUnit,
      referenceRange: savedReferenceRange,
      notes: (draft.notes ?? "").trim(),

      sexualHealthResults:
        trimmedResultFor === "Sexual health screening"
          ? { ...draft.sexualHealthResults }
          : undefined,

      endometrialScan:
        trimmedResultFor === "Endometrial scan"
          ? {
              liningThickness: (
                draft.endometrialScan?.liningThickness ?? ""
              ).trim(),
              appearance: (draft.endometrialScan?.appearance ?? "").trim(),
            }
          : undefined,

      follicleMonitoring:
        trimmedResultFor === "Follicle monitoring scan"
          ? {
              leftCount: (draft.follicleMonitoring?.leftCount ?? "").trim(),
              leftSizes: (draft.follicleMonitoring?.leftSizes ?? "").trim(),
              rightCount: (
                draft.follicleMonitoring?.rightCount ?? ""
              ).trim(),
              rightSizes: (
                draft.follicleMonitoring?.rightSizes ?? ""
              ).trim(),
            }
          : undefined,

      fullBloodCount:
        trimmedResultFor === "Full blood count"
          ? draft.fullBloodCount ?? createEmptyFullBloodCount()
          : undefined,
      panel: savedPanel,
    };

    const updatedResults = [newResult, ...results];

    setResults(updatedResults);
    saveResults(updatedResults);
    resetForm();
  };

  const removeResult = async (result: SavedResult) => {
    const confirmed = await askConfirm({
      title: `Remove ${getResultName(result)}?`,
      body: "It will be removed from your results.",
      yes: "Remove",
      danger: true,
    });

    if (!confirmed) {
      return;
    }

    const updatedResults = results.filter(
      (savedResult) => savedResult.id !== result.id,
    );

    setResults(updatedResults);
    saveResults(updatedResults);

    setExpandedResultIds((current) =>
      current.filter((id) => id !== result.id),
    );

    if (editingId === result.id) {
      resetForm();
    }
  };

  const toggleExpanded = (id: string) => {
    setExpandedResultIds((current) =>
      current.includes(id)
        ? current.filter((existingId) => existingId !== id)
        : [...current, id],
    );
  };

  const isSexualHealthScreening =
    draft.resultFor === "Sexual health screening";
  const isEndometrialScan = draft.resultFor === "Endometrial scan";
  const isFollicleMonitoring = draft.resultFor === "Follicle monitoring scan";
  const isFullBloodCount = draft.resultFor === "Full blood count";

  const spec = TEST_SPECS[draft.resultFor];
  const isPanelTest = panelRows(draft.resultFor).length > 0;
  const usesGenericResultField =
    Boolean(draft.resultFor) &&
    !isSexualHealthScreening &&
    !isEndometrialScan &&
    !isFollicleMonitoring &&
    !isFullBloodCount &&
    !isPanelTest &&
    (!spec || spec.kind === "number");
  const unitChoices = spec && spec.kind === "number" ? spec.units : RESULT_UNIT_OPTIONS;

  /* ------------------ Render ------------------ */
  return (
    <section className="results-section" aria-labelledby="results-title">
      <div className="results-section__header">
        <div>
          <h2 id="results-title">Results</h2>
          <p>Keep your blood, scan and treatment results together.</p>
        </div>

        {!isFormOpen && (
          <button
            type="button"
            className="results-section__add-button"
            onClick={openNewResultForm}
          >
            Add new
          </button>
        )}
      </div>

      {isFormOpen && (
        <form className="results-form" onSubmit={handleSubmit}>
          <div className="results-form__heading">
            <h3>{editingId ? "Edit result" : "Add a result"}</h3>
            <button
              type="button"
              className="results-form__close"
              onClick={resetForm}
              aria-label="Close results form"
            >
              ×
            </button>
          </div>

          <div className="results-form__grid">
            <div className="results-form__field">
              <label htmlFor="result-date">Date</label>
              <DateField
                id="result-date"
                label="Result date"
                value={draft.date}
                onChange={(v) => updateDraft("date", v)}
                quick={["today", "yesterday"]}
              />
            </div>

            <div className="results-form__field">
              <label htmlFor="result-for">Results for</label>
              <select
                id="result-for"
                value={draft.resultFor}
                onChange={(event) =>
                  handleResultForChange(event.target.value)
                }
              >
                <option value="">Choose a result</option>
                {resultGroups.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.results.map((resultName) => (
                      <option key={resultName} value={resultName}>
                        {resultName}
                      </option>
                    ))}
                  </optgroup>
                ))}
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {draft.resultFor === "Other" && (
            <div className="results-form__field">
              <label htmlFor="result-custom-name">Result name</label>
              <input
                id="result-custom-name"
                type="text"
                value={draft.customResultFor}
                onChange={(event) =>
                  updateDraft("customResultFor", event.target.value)
                }
                placeholder="Enter the result name"
              />
            </div>
          )}

          {isSexualHealthScreening && (
            <div className="results-form__grid">
              {(Object.keys(sexualHealthLabels) as (keyof SexualHealthResults)[]).map(
                (field) => (
                  <div className="results-form__field" key={field}>
                    <label htmlFor={`screening-${field}`}>
                      {sexualHealthLabels[field]}
                    </label>
                    <select
                      id={`screening-${field}`}
                      value={draft.sexualHealthResults[field]}
                      onChange={(event) =>
                        updateSexualHealthResult(
                          field,
                          event.target.value as ScreeningResult,
                        )
                      }
                    >
                      <option value="">Select a result</option>
                      {screeningChoices.map((choice) => (
                        <option key={choice} value={choice}>
                          {choice}
                        </option>
                      ))}
                    </select>
                  </div>
                ),
              )}
            </div>
          )}

          {isEndometrialScan && (
            <div className="results-form__grid">
              <div className="results-form__field">
                <label htmlFor="lining-thickness">
                  Lining thickness (mm)
                </label>
                <input
                  id="lining-thickness"
                  type="text"
                  value={draft.endometrialScan.liningThickness}
                  onChange={(event) =>
                    updateEndometrialScan(
                      "liningThickness",
                      event.target.value,
                    )
                  }
                />
              </div>

              <div className="results-form__field">
                <label htmlFor="lining-appearance">Appearance</label>
                <select
                  id="lining-appearance"
                  value={draft.endometrialScan.appearance}
                  onChange={(event) =>
                    updateEndometrialScan("appearance", event.target.value)
                  }
                >
                  <option value="">Select appearance</option>
                  {endometrialAppearanceOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {isFollicleMonitoring && (
            <div className="results-form__grid">
              <div className="results-form__field">
                <label htmlFor="left-count">Left follicle count</label>
                <input
                  id="left-count"
                  type="text"
                  value={draft.follicleMonitoring.leftCount}
                  onChange={(event) =>
                    updateFollicleMonitoring("leftCount", event.target.value)
                  }
                />
              </div>
              <div className="results-form__field">
                <label htmlFor="left-sizes">Left follicle sizes (mm)</label>
                <input
                  id="left-sizes"
                  type="text"
                  value={draft.follicleMonitoring.leftSizes}
                  onChange={(event) =>
                    updateFollicleMonitoring("leftSizes", event.target.value)
                  }
                  placeholder="e.g. 14, 16, 18"
                />
              </div>
              <div className="results-form__field">
                <label htmlFor="right-count">Right follicle count</label>
                <input
                  id="right-count"
                  type="text"
                  value={draft.follicleMonitoring.rightCount}
                  onChange={(event) =>
                    updateFollicleMonitoring("rightCount", event.target.value)
                  }
                />
              </div>
              <div className="results-form__field">
                <label htmlFor="right-sizes">Right follicle sizes (mm)</label>
                <input
                  id="right-sizes"
                  type="text"
                  value={draft.follicleMonitoring.rightSizes}
                  onChange={(event) =>
                    updateFollicleMonitoring("rightSizes", event.target.value)
                  }
                  placeholder="e.g. 15, 17"
                />
              </div>
            </div>
          )}

          {isFullBloodCount && (
            <div className="results-form__fbc">
              {fullBloodCountTests.map(({ key, label }) => {
                const entry =
                  draft.fullBloodCount?.[key] ??
                  createEmptyFullBloodCountEntry();
                const usingCustomUnit = Boolean(customFbcUnits[key]);

                return (
                  <div className="results-form__fbc-row" key={key}>
                    <span className="results-form__fbc-label">{label}</span>

                    <input
                      type="text"
                      placeholder="Value"
                      value={entry.value}
                      onChange={(event) =>
                        updateFullBloodCount(key, "value", event.target.value)
                      }
                    />

                    {usingCustomUnit ? (
                      <input
                        type="text"
                        placeholder="Custom unit"
                        value={entry.unit}
                        onChange={(event) =>
                          updateFullBloodCount(key, "unit", event.target.value)
                        }
                      />
                    ) : (
                      <select
                        value={entry.unit}
                        onChange={(event) => {
                          if (event.target.value === CUSTOM_UNIT_VALUE) {
                            setCustomFbcUnits((current) => ({
                              ...current,
                              [key]: true,
                            }));
                            updateFullBloodCount(key, "unit", "");
                            return;
                          }
                          updateFullBloodCount(key, "unit", event.target.value);
                        }}
                      >
                        {Array.from(new Set([FBC_UNITS[key], ...FBC_UNIT_CHOICES, entry.unit].filter(Boolean))).map((unit) => (
                          <option key={unit} value={unit}>
                            {unit}
                          </option>
                        ))}
                        <option value={CUSTOM_UNIT_VALUE}>Custom…</option>
                      </select>
                    )}

                    <input
                      type="text"
                      placeholder="Ref. range"
                      value={entry.referenceRange}
                      onChange={(event) =>
                        updateFullBloodCount(
                          key,
                          "referenceRange",
                          event.target.value,
                        )
                      }
                    />
                  </div>
                );
              })}
            </div>
          )}

          {usesGenericResultField && (
            <div className="results-form__grid">
              <div className="results-form__field">
                <label htmlFor="result-value">Value</label>
                <input
                  id="result-value"
                  type="text"
                  inputMode={spec ? "decimal" : undefined}
                  placeholder={spec && spec.kind === "number" ? spec.placeholder : undefined}
                  value={draft.value}
                  onChange={(event) =>
                    updateDraft("value", event.target.value)
                  }
                />
              </div>

              <div className="results-form__field">
                <label htmlFor="result-unit">Unit</label>
                {isCustomUnit ? (
                  <input
                    id="result-unit"
                    type="text"
                    value={draft.unit}
                    onChange={(event) =>
                      updateDraft("unit", event.target.value)
                    }
                    placeholder="Custom unit"
                  />
                ) : (
                  <select
                    id="result-unit"
                    value={draft.unit}
                    onChange={(event) => {
                      if (event.target.value === CUSTOM_UNIT_VALUE) {
                        setIsCustomUnit(true);
                        updateDraft("unit", "");
                        return;
                      }
                      updateDraft("unit", event.target.value);
                    }}
                  >
                    {!spec && <option value="">Select a unit</option>}
                    {unitChoices.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                    <option value={CUSTOM_UNIT_VALUE}>{spec ? "Other unit…" : "Custom…"}</option>
                  </select>
                )}
              </div>

              <div className="results-form__field">
                <label htmlFor="result-range">Clinic reference range</label>
                <input
                  id="result-range"
                  type="text"
                  value={draft.referenceRange}
                  onChange={(event) =>
                    updateDraft("referenceRange", event.target.value)
                  }
                  placeholder="Optional"
                />
              </div>
            </div>
          )}

          {spec && spec.kind !== "number" && spec.kind !== "panel" && (
            <div className="results-form__field">
              <label htmlFor="result-value">{spec.label}</label>
              {spec.kind === "choice" ? (
                <select id="result-value" value={draft.value} onChange={(event) => updateDraft("value", event.target.value)}>
                  <option value="">Choose…</option>
                  {spec.choices.map((choice) => (
                    <option key={choice} value={choice}>{choice}</option>
                  ))}
                </select>
              ) : (
                <input
                  id="result-value"
                  type="text"
                  inputMode={spec.kind === "count" ? "numeric" : undefined}
                  value={draft.value}
                  onChange={(event) =>
                    updateDraft("value", spec.kind === "count" ? event.target.value.replace(/[^0-9]/g, "") : event.target.value)
                  }
                  placeholder={spec.kind === "text" ? spec.placeholder : "e.g. 10"}
                />
              )}
            </div>
          )}

          {isPanelTest && (
            <div className="results-form__fbc">
              {panelRows(draft.resultFor).map((row) => {
                const entry = draft.panel?.[row.key] ?? { value: "", unit: row.units?.[0] ?? "", referenceRange: "" };
                return (
                  <div className="results-form__fbc-row" key={row.key}>
                    <span className="results-form__fbc-label">{row.label}</span>
                    {row.choices ? (
                      <select aria-label={row.label} value={entry.value} onChange={(event) => updatePanel(row.key, "value", event.target.value)}>
                        <option value="">Choose…</option>
                        {row.choices.map((choice) => (
                          <option key={choice} value={choice}>{choice}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`${row.label} value`}
                        placeholder={row.placeholder ?? "Value"}
                        value={entry.value}
                        onChange={(event) => updatePanel(row.key, "value", event.target.value)}
                      />
                    )}
                    <span className="results-form__fbc-unit">{row.units?.[0] ?? ""}</span>
                    {row.units ? (
                      <input
                        type="text"
                        aria-label={`${row.label} reference range`}
                        placeholder="Ref. range"
                        value={entry.referenceRange}
                        onChange={(event) => updatePanel(row.key, "referenceRange", event.target.value)}
                      />
                    ) : (
                      <span />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {spec?.hint && <p className="results-form__guidance">{spec.hint}</p>}

          <div className="results-form__field">
            <label htmlFor="result-notes">Notes</label>
            <textarea
              id="result-notes"
              value={draft.notes}
              onChange={(event) => updateDraft("notes", event.target.value)}
              placeholder="Optional notes"
            />
          </div>

          <div className="results-form__actions">
            <button
              type="button"
              className="results-form__cancel"
              onClick={resetForm}
            >
              Cancel
            </button>
            <button type="submit" className="results-form__save">
              {editingId ? "Save changes" : "Save result"}
            </button>
          </div>
        </form>
      )}

{(() => {
  const appointmentItems = appointments.map((appointment) => ({
    kind: "appointment" as const,
    date: appointment.date,
    appointment,
  }));

  const resultItems = results.map((result) => ({
    kind: "result" as const,
    date: result.date,
    result,
  }));

  const combined = [...appointmentItems, ...resultItems].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  if (combined.length === 0) {
    return (
      <div className="results-section__empty">
        <p>No results saved yet.</p>
        <span>Add your first result to start tracking.</span>
      </div>
    );
  }

  const visibleItems = showAllResults ? combined : combined.slice(0, 3);

  return (
    <>
      <div className="results-list" style={{ marginBottom: "1rem" }}>
        {visibleItems.map((item) => {
          if (item.kind === "appointment") {
            const appointment = item.appointment;
            const hasResult =
              appointment.eggsCollected ||
              appointment.eggsMature ||
              appointment.eggsFertilised ||
              appointment.blastocysts;

            return (
              <div className="result-card" key={`appt-${appointment.id}`}>
                <div className="result-card__heading">
                  <div className="result-card__summary">
                    <p className="result-card__date">
                      {formatDate(appointment.date)}
                    </p>
                    <h3>{appointment.type || "Egg collection appointment"}</h3>
                    {appointment.roundNumber && (
                      <p className="result-card__value">
                        Round {appointment.roundNumber}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    className="result-card__view-button"
                    onClick={() => onEditAppointment(appointment.id)}
                  >
                    {hasResult ? "View / Edit" : "Log result"}
                  </button>
                </div>

                {hasResult && (
                  <div className="result-card__expanded">
                    <dl className="result-card__details">
                      {appointment.eggsCollected && (
                        <div>
                          <dt>Eggs collected</dt>
                          <dd>{appointment.eggsCollected}</dd>
                        </div>
                      )}
                      {appointment.eggsMature && (
                        <div>
                          <dt>Eggs mature</dt>
                          <dd>{appointment.eggsMature}</dd>
                        </div>
                      )}
                      {appointment.eggsFertilised && (
                        <div>
                          <dt>Eggs fertilised</dt>
                          <dd>{appointment.eggsFertilised}</dd>
                        </div>
                      )}
                      {appointment.blastocysts && (
                        <div>
                          <dt>Blastocysts</dt>
                          <dd>{appointment.blastocysts}</dd>
                        </div>
                      )}
                    </dl>
                  </div>
                )}
              </div>
            );
          }

          const result = item.result;
          const isExpanded = expandedResultIds.includes(result.id);

          return (
            <div className="result-card" key={`result-${result.id}`}>
              <div className="result-card__heading">
                <div className="result-card__summary">
                  <p className="result-card__date">
                    {formatDate(result.date)}
                  </p>
                  <h3>{getResultName(result)}</h3>
                  {result.value && (
                    <p className="result-card__value">
                      {result.value}
                      {result.unit ? ` ${result.unit}` : ""}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  className="result-card__view-button"
                  onClick={() => toggleExpanded(result.id)}
                  aria-expanded={isExpanded}
                >
                  {isExpanded ? "Hide" : "View"}
                </button>
              </div>

              {isExpanded && (
                <div className="result-card__expanded">
                  <dl className="result-card__details">
                    {result.referenceRange && (
                      <div>
                        <dt>Clinic reference range</dt>
                        <dd>{result.referenceRange}</dd>
                      </div>
                    )}

                    {result.fullBloodCount &&
                      fullBloodCountTests.map(({ key, label }) => {
                        const entry = result.fullBloodCount?.[key];
                        if (!entry || !entry.value) return null;
                        return (
                          <div key={key}>
                            <dt>{label}</dt>
                            <dd>
                              {entry.value}
                              {entry.unit ? ` ${entry.unit}` : ""}
                              {entry.referenceRange
                                ? ` (ref: ${entry.referenceRange})`
                                : ""}
                            </dd>
                          </div>
                        );
                      })}

                    {result.panel &&
                      panelRows(result.resultFor).map((row) => {
                        const entry = result.panel?.[row.key];
                        if (!entry || !entry.value) return null;
                        return (
                          <div key={row.key}>
                            <dt>{row.label}</dt>
                            <dd>
                              {entry.value}
                              {entry.unit ? ` ${entry.unit}` : ""}
                              {entry.referenceRange ? ` (ref: ${entry.referenceRange})` : ""}
                            </dd>
                          </div>
                        );
                      })}

                    {result.notes && (
                      <div className="result-card__notes">
                        <dt>Notes</dt>
                        <dd>{result.notes}</dd>
                      </div>
                    )}
                  </dl>

                  <div className="result-card__actions">
                    <button type="button" onClick={() => beginEditing(result)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="result-card__remove"
                      onClick={() => removeResult(result)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {combined.length > 3 && (
        <button
          type="button"
          className="results-list__toggle-all"
          onClick={() => setShowAllResults((prev) => !prev)}
        >
          {showAllResults ? "Show less" : "View all"}
        </button>
      )}
    </>
  );
})()}
  </section>
);
}