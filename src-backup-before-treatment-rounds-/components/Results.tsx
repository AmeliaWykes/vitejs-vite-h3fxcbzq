import { useState, type FormEvent } from "react";
import "./Results.css";

const RESULTS_STORAGE_KEY = "ivf-results";

const resultGroups = [
  {
    label: "Hormones and fertility",
    results: [
      "AMH",
      "FSH",
      "LH",
      "Oestradiol / Estradiol (E2)",
      "Progesterone",
      "Beta hCG",
      "Prolactin",
      "TSH",
      "Free T4",
      "Testosterone",
      "SHBG",
      "DHEA-S",
      "Fertility hormone profile",
    ],
  },
  {
    label: "General blood tests",
    results: [
      "Full blood count",
      "Iron and ferritin profile",
      "Vitamin profile",
      "Blood glucose and HbA1c",
      "Blood group",
      "Liver function",
      "Kidney function",
      "General blood test",
    ],
  },
  {
    label: "Screening",
    results: [
      "Infection and immunity screening",
      "Sexual health screening",
      "Genetic and carrier screening",
      "Thrombophilia screening",
    ],
  },
  {
    label: "Scans and monitoring",
    results: [
      "Endometrial scan",
      "Follicle monitoring scan",
      "Antral follicle count scan",
      "Ovarian scan",
      "Cyst monitoring scan",
      "Treatment monitoring scan",
    ],
  },
  {
    label: "Egg collection and laboratory",
    results: [
      "Egg collection and maturity summary",
      "Fertilisation summary",
      "Embryo development summary",
      "Blastocyst summary",
      "Embryo freezing summary",
      "Embryo transfer summary",
      "PGT-A results",
      "PGT-M results",
    ],
  },
  {
    label: "Semen testing",
    results: [
      "Semen analysis",
      "Sperm DNA fragmentation",
      "Post-wash semen analysis",
    ],
  },
  {
    label: "Pregnancy monitoring",
    results: [
      "Pregnancy blood monitoring",
      "Early pregnancy scan",
      "Pregnancy test",
    ],
  },
  {
    label: "Other investigations",
    results: [
      "Endometrial biopsy",
      "ERA result",
      "EMMA result",
      "ALICE result",
      "Natural killer cell test",
      "Other investigation",
    ],
  },
] as const;

type ScreeningResult =
  | "Not recorded"
  | "Negative"
  | "Positive"
  | "Inconclusive";

type SexualHealthResults = {
  chlamydia: ScreeningResult;
  gonorrhoea: ScreeningResult;
  hiv: ScreeningResult;
  hepatitisB: ScreeningResult;
  hepatitisC: ScreeningResult;
};

type EndometrialScanDetails = {
  liningThickness: string;
  appearance: string;
};

type FollicleMonitoringDetails = {
  leftCount: string;
  leftSizes: string;
  rightCount: string;
  rightSizes: string;
};

type SavedResult = {
  id: string;
  createdAt: string;
  updatedAt: string;
  date: string;
  resultFor: string;
  customResultFor: string;
  value: string;
  unit: string;
  referenceRange: string;
  notes: string;
  sexualHealthResults?: SexualHealthResults;
  endometrialScan?: EndometrialScanDetails;
  follicleMonitoring?: FollicleMonitoringDetails;
};

type ResultDraft = {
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
};

const emptySexualHealthResults: SexualHealthResults = {
  chlamydia: "Not recorded",
  gonorrhoea: "Not recorded",
  hiv: "Not recorded",
  hepatitisB: "Not recorded",
  hepatitisC: "Not recorded",
};

const emptyEndometrialScan: EndometrialScanDetails = {
  liningThickness: "",
  appearance: "",
};

const emptyFollicleMonitoring: FollicleMonitoringDetails = {
  leftCount: "",
  leftSizes: "",
  rightCount: "",
  rightSizes: "",
};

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

const loadResults = (): SavedResult[] => {
  try {
    const savedResults = localStorage.getItem(RESULTS_STORAGE_KEY);

    if (!savedResults) {
      return [];
    }

    const parsedResults = JSON.parse(savedResults);

    return Array.isArray(parsedResults) ? parsedResults : [];
  } catch {
    return [];
  }
};

const saveResults = (results: SavedResult[]) => {
  localStorage.setItem(RESULTS_STORAGE_KEY, JSON.stringify(results));
};

const createResultId = () => {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const formatSavedDate = (date: string) => {
  if (!date) {
    return "Date not recorded";
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
};

const getResultName = (result: SavedResult) => {
  if (result.resultFor === "Other") {
    return result.customResultFor || "Result not named";
  }

  return result.resultFor || "Result not named";
};

const sexualHealthTests: {
  key: keyof SexualHealthResults;
  label: string;
}[] = [
  {
    key: "chlamydia",
    label: "Chlamydia",
  },
  {
    key: "gonorrhoea",
    label: "Gonorrhoea",
  },
  {
    key: "hiv",
    label: "HIV",
  },
  {
    key: "hepatitisB",
    label: "Hepatitis B",
  },
  {
    key: "hepatitisC",
    label: "Hepatitis C",
  },
];

const screeningResultChoices: ScreeningResult[] = [
  "Not recorded",
  "Negative",
  "Positive",
  "Inconclusive",
];

const createSexualHealthSummary = (results: SexualHealthResults) =>
  sexualHealthTests
    .map(({ key, label }) => `${label}: ${results[key]}`)
    .join("; ");

const createEndometrialSummary = (
  details: EndometrialScanDetails,
) =>
  [
    `Lining thickness: ${details.liningThickness} mm`,
    `Appearance: ${details.appearance}`,
  ].join("; ");

const createFollicleSummary = (
  details: FollicleMonitoringDetails,
) => {
  const leftSizes = details.leftSizes.trim()
    ? ` — ${details.leftSizes.trim()} mm`
    : "";

  const rightSizes = details.rightSizes.trim()
    ? ` — ${details.rightSizes.trim()} mm`
    : "";

  return [
    `Left ovary: ${details.leftCount} follicles${leftSizes}`,
    `Right ovary: ${details.rightCount} follicles${rightSizes}`,
  ].join("; ");
};

export default function Results() {
  const [results, setResults] = useState<SavedResult[]>(loadResults);
  const [draft, setDraft] = useState<ResultDraft>(createEmptyDraft);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedResultIds, setExpandedResultIds] = useState<string[]>(
    [],
  );

  const updateDraft = (
    field: keyof Omit<
      ResultDraft,
      | "sexualHealthResults"
      | "endometrialScan"
      | "follicleMonitoring"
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

  const resetForm = () => {
    setDraft(createEmptyDraft());
    setEditingId(null);
    setIsFormOpen(false);
  };

  const openNewResultForm = () => {
    setDraft(createEmptyDraft());
    setEditingId(null);
    setIsFormOpen(true);
  };

  const handleResultForChange = (resultFor: string) => {
    setDraft((current) => ({
      ...current,
      resultFor,
      customResultFor:
        resultFor === "Other" ? current.customResultFor : "",
      value: "",
      unit: "",
      referenceRange: "",
      sexualHealthResults: { ...emptySexualHealthResults },
      endometrialScan: { ...emptyEndometrialScan },
      follicleMonitoring: { ...emptyFollicleMonitoring },
    }));
  };

  const beginEditing = (result: SavedResult) => {
    setDraft({
      date: result.date,
      resultFor: result.resultFor,
      customResultFor: result.customResultFor ?? "",
      value: result.value ?? "",
      unit: result.unit ?? "",
      referenceRange: result.referenceRange ?? "",
      notes: result.notes ?? "",
      sexualHealthResults: result.sexualHealthResults
        ? { ...result.sexualHealthResults }
        : { ...emptySexualHealthResults },
      endometrialScan: result.endometrialScan
        ? { ...result.endometrialScan }
        : { ...emptyEndometrialScan },
      follicleMonitoring: result.follicleMonitoring
        ? { ...result.follicleMonitoring }
        : { ...emptyFollicleMonitoring },
    });

    setEditingId(result.id);
    setIsFormOpen(true);
  };

  const toggleResultDetails = (resultId: string) => {
    setExpandedResultIds((current) =>
      current.includes(resultId)
        ? current.filter((id) => id !== resultId)
        : [...current, resultId],
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedDate = draft.date.trim();
    const trimmedResultFor = draft.resultFor.trim();
    const trimmedCustomResultFor = draft.customResultFor.trim();

    

    let savedValue = draft.value.trim();
    let savedUnit = draft.unit.trim();
    let savedReferenceRange = draft.referenceRange.trim();

    if (trimmedResultFor === "Sexual health screening") {
      savedValue = createSexualHealthSummary(
        draft.sexualHealthResults,
      );
      savedUnit = "";
      savedReferenceRange = "";
    }

    if (trimmedResultFor === "Endometrial scan") {
      const liningThickness =
        draft.endometrialScan.liningThickness.trim();
      const appearance =
        draft.endometrialScan.appearance.trim();
    
      savedValue = createEndometrialSummary({
        liningThickness,
        appearance,
      });
    
      savedUnit = "";
      savedReferenceRange = "";
    }

    if (trimmedResultFor === "Follicle monitoring scan") {
      const leftCount =
        draft.follicleMonitoring.leftCount.trim();
      const rightCount =
        draft.follicleMonitoring.rightCount.trim();
    
      savedValue = createFollicleSummary({
        leftCount,
        leftSizes:
          draft.follicleMonitoring.leftSizes.trim(),
        rightCount,
        rightSizes:
          draft.follicleMonitoring.rightSizes.trim(),
      });
    
      savedUnit = "";
      savedReferenceRange = "";
    }

    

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
              notes: draft.notes.trim(),
              sexualHealthResults:
                trimmedResultFor === "Sexual health screening"
                  ? { ...draft.sexualHealthResults }
                  : undefined,
              endometrialScan:
                trimmedResultFor === "Endometrial scan"
                  ? {
                      liningThickness:
                        draft.endometrialScan.liningThickness.trim(),
                      appearance:
                        draft.endometrialScan.appearance.trim(),
                    }
                  : undefined,
              follicleMonitoring:
                trimmedResultFor === "Follicle monitoring scan"
                  ? {
                      leftCount:
                        draft.follicleMonitoring.leftCount.trim(),
                      leftSizes:
                        draft.follicleMonitoring.leftSizes.trim(),
                      rightCount:
                        draft.follicleMonitoring.rightCount.trim(),
                      rightSizes:
                        draft.follicleMonitoring.rightSizes.trim(),
                    }
                  : undefined,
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
      notes: draft.notes.trim(),
      sexualHealthResults:
        trimmedResultFor === "Sexual health screening"
          ? { ...draft.sexualHealthResults }
          : undefined,
      endometrialScan:
        trimmedResultFor === "Endometrial scan"
          ? {
              liningThickness:
                draft.endometrialScan.liningThickness.trim(),
              appearance:
                draft.endometrialScan.appearance.trim(),
            }
          : undefined,
      follicleMonitoring:
        trimmedResultFor === "Follicle monitoring scan"
          ? {
              leftCount:
                draft.follicleMonitoring.leftCount.trim(),
              leftSizes:
                draft.follicleMonitoring.leftSizes.trim(),
              rightCount:
                draft.follicleMonitoring.rightCount.trim(),
              rightSizes:
                draft.follicleMonitoring.rightSizes.trim(),
            }
          : undefined,
    };

    const updatedResults = [newResult, ...results];

    setResults(updatedResults);
    saveResults(updatedResults);
    resetForm();
  };

  const removeResult = (result: SavedResult) => {
    const confirmed = window.confirm(
      `Remove ${getResultName(result)} from your results?`,
    );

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

  const isSexualHealthScreening =
    draft.resultFor === "Sexual health screening";

  const isEndometrialScan =
    draft.resultFor === "Endometrial scan";

  const isFollicleMonitoring =
    draft.resultFor === "Follicle monitoring scan";

  const usesGenericResultField =
    Boolean(draft.resultFor) &&
    !isSexualHealthScreening &&
    !isEndometrialScan &&
    !isFollicleMonitoring;

  return (
    <section
      className="results-section"
      aria-labelledby="results-title"
    >
      <div className="results-section__header">
        <div>
          <p className="results-section__eyebrow">
            
          </p>

          <h2 id="results-title">Results</h2>

          <p>
            Keep your blood, scan and treatment results together.
          </p>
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
              <label htmlFor="result-date">
                Date
                
              </label>

              <input
                id="result-date"
                type="date"
              
                value={draft.date}
                onChange={(event) =>
                  updateDraft("date", event.target.value)
                }
              />
            </div>

            <div className="results-form__field">
              <label htmlFor="result-for">
                Results for
             
              </label>

              <select
                id="result-for"
                
                value={draft.resultFor}
                onChange={(event) =>
                  handleResultForChange(event.target.value)
                }
              >
                <option value="">Choose a result</option>

                {resultGroups.map((group) => (
                  <optgroup
                    key={group.label}
                    label={group.label}
                  >
                    {group.results.map((resultName) => (
                      <option
                        key={resultName}
                        value={resultName}
                      >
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
              <label htmlFor="result-custom-name">
                Result name
               
              </label>

              <input
                id="result-custom-name"
                type="text"
                
                value={draft.customResultFor}
                onChange={(event) =>
                  updateDraft(
                    "customResultFor",
                    event.target.value,
                  )
                }
                placeholder="Enter the result name"
              />
            </div>
          )}

          {isSexualHealthScreening && (
            <fieldset className="results-form__field">
              <legend>
                Sexual health screening results
              </legend>

              <p className="results-form__guidance">
                Record each result exactly as it was provided by
                your clinic.
              </p>

              <div className="results-form__grid">
                {sexualHealthTests.map(({ key, label }) => (
                  <div
                    className="results-form__field"
                    key={key}
                  >
                    <label htmlFor={`sexual-health-${key}`}>
                      {label}
                    </label>

                    <select
                      id={`sexual-health-${key}`}
                      value={draft.sexualHealthResults[key]}
                      onChange={(event) =>
                        updateSexualHealthResult(
                          key,
                          event.target.value as ScreeningResult,
                        )
                      }
                    >
                      {screeningResultChoices.map((choice) => (
                        <option key={choice} value={choice}>
                          {choice}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </fieldset>
          )}

          {isEndometrialScan && (
            <fieldset className="results-form__field">
              <legend>Endometrial scan details</legend>

              <div className="results-form__grid">
                <div className="results-form__field">
                  <label htmlFor="endometrial-thickness">
                    Lining thickness (mm)
                   
                  </label>

                  <input
                    id="endometrial-thickness"
                    type="number"
                    min="0"
                    step="0.1"
                    inputMode="decimal"
                    
                    value={
                      draft.endometrialScan.liningThickness
                    }
                    onChange={(event) =>
                      updateEndometrialScan(
                        "liningThickness",
                        event.target.value,
                      )
                    }
                    placeholder="For example, 8.4"
                  />
                </div>

                <div className="results-form__field">
                  <label htmlFor="endometrial-appearance">
                    Appearance
                   
                  </label>

                  <input
                    id="endometrial-appearance"
                    type="text"
                    
                    value={draft.endometrialScan.appearance}
                    onChange={(event) =>
                      updateEndometrialScan(
                        "appearance",
                        event.target.value,
                      )
                    }
                    placeholder="For example, trilaminar"
                  />
                </div>
              </div>
            </fieldset>
          )}

          {isFollicleMonitoring && (
            <fieldset className="results-form__field">
              <legend>Follicle monitoring details</legend>

              <div className="results-form__grid">
                <div className="results-form__field">
                  <label htmlFor="left-follicle-count">
                    Left ovary follicle count
                    
                  </label>

                  <input
                    id="left-follicle-count"
                    type="number"
                    min="0"
                    step="1"
                    inputMode="numeric"
                    
                    value={
                      draft.follicleMonitoring.leftCount
                    }
                    onChange={(event) =>
                      updateFollicleMonitoring(
                        "leftCount",
                        event.target.value,
                      )
                    }
                    placeholder="For example, 4"
                  />
                </div>

                <div className="results-form__field">
                  <label htmlFor="left-follicle-sizes">
                    Left ovary follicle sizes (mm)
                  </label>

                  <input
                    id="left-follicle-sizes"
                    type="text"
                    value={
                      draft.follicleMonitoring.leftSizes
                    }
                    onChange={(event) =>
                      updateFollicleMonitoring(
                        "leftSizes",
                        event.target.value,
                      )
                    }
                    placeholder="For example, 18, 16, 13, 10"
                  />
                </div>

                <div className="results-form__field">
                  <label htmlFor="right-follicle-count">
                    Right ovary follicle count
                   
                  </label>

                  <input
                    id="right-follicle-count"
                    type="number"
                    min="0"
                    step="1"
                    inputMode="numeric"
                    
                    value={
                      draft.follicleMonitoring.rightCount
                    }
                    onChange={(event) =>
                      updateFollicleMonitoring(
                        "rightCount",
                        event.target.value,
                      )
                    }
                    placeholder="For example, 3"
                  />
                </div>

                <div className="results-form__field">
                  <label htmlFor="right-follicle-sizes">
                    Right ovary follicle sizes (mm)
                  </label>

                  <input
                    id="right-follicle-sizes"
                    type="text"
                    value={
                      draft.follicleMonitoring.rightSizes
                    }
                    onChange={(event) =>
                      updateFollicleMonitoring(
                        "rightSizes",
                        event.target.value,
                      )
                    }
                    placeholder="For example, 17, 14, 11"
                  />
                </div>
              </div>
            </fieldset>
          )}

          {usesGenericResultField && (
            <>
              <div className="results-form__grid">
                <div className="results-form__field">
                  <label htmlFor="result-value">
                    Results or details
                   
                  </label>

                  <textarea
                    id="result-value"
                    rows={5}
                    
                    value={draft.value}
                    onChange={(event) =>
                      updateDraft("value", event.target.value)
                    }
                    placeholder="Enter the result or details provided by your clinic"
                  />

                  <small>
                    Related measurements can be entered together in
                    one result.
                  </small>
                </div>

                <div className="results-form__field">
                  <label htmlFor="result-unit">Unit</label>

                  <input
                    id="result-unit"
                    type="text"
                    value={draft.unit}
                    onChange={(event) =>
                      updateDraft("unit", event.target.value)
                    }
                    placeholder="For example, pmol/L, IU/L or mm"
                  />
                </div>
              </div>

              <div className="results-form__field">
                <label htmlFor="result-reference-range">
                  Clinic reference range
                </label>

                <input
                  id="result-reference-range"
                  type="text"
                  value={draft.referenceRange}
                  onChange={(event) =>
                    updateDraft(
                      "referenceRange",
                      event.target.value,
                    )
                  }
                  placeholder="Enter the range shown by your clinic"
                />
              </div>
            </>
          )}

          <div className="results-form__field">
            <label htmlFor="result-notes">Notes</label>

            <textarea
              id="result-notes"
              rows={4}
              value={draft.notes}
              onChange={(event) =>
                updateDraft("notes", event.target.value)
              }
              placeholder="Add any helpful details from your clinic"
            />
          </div>

          <p className="results-form__guidance">
            Units and reference ranges can differ between clinics.
            Results are saved for tracking only and are not medically
            interpreted by the app.
          </p>

          <div className="results-form__actions">
            <button
              type="button"
              className="results-form__cancel"
              onClick={resetForm}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="results-form__save"
            >
              {editingId ? "Save changes" : "Save result"}
            </button>
          </div>
        </form>
      )}

      {results.length === 0 && !isFormOpen ? (
        <div className="results-section__empty">
          <p>No results have been added yet.</p>
          <span>Add a result whenever you are ready.</span>
        </div>
      ) : (
        <div className="results-list">
          {results.map((result) => {
            const isExpanded =
              expandedResultIds.includes(result.id);

            const resultName = getResultName(result);

            return (
              <article className="result-card" key={result.id}>
                <div className="result-card__heading">
                  <div className="result-card__summary">
                    <p className="result-card__date">
                      {formatSavedDate(result.date)}
                    </p>

                    <h3>{resultName}</h3>

                    <p className="result-card__value">
                      {result.value}
                      {result.unit ? ` ${result.unit}` : ""}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="result-card__view-button"
                    aria-expanded={isExpanded}
                    onClick={() =>
                      toggleResultDetails(result.id)
                    }
                  >
                    {isExpanded ? "Hide" : "View"}
                  </button>
                </div>

                {isExpanded && (
                  <div className="result-card__expanded">
                    <dl className="result-card__details">
                      <div>
                        <dt>Date</dt>
                        <dd>{formatSavedDate(result.date)}</dd>
                      </div>

                      <div>
                        <dt>Result for</dt>
                        <dd>{resultName}</dd>
                      </div>

                      {result.sexualHealthResults ? (
                        sexualHealthTests.map(({ key, label }) => (
                          <div key={key}>
                            <dt>{label}</dt>
                            <dd>
                              {
                                result.sexualHealthResults?.[
                                  key
                                ]
                              }
                            </dd>
                          </div>
                        ))
                      ) : result.endometrialScan ? (
                        <>
                          <div>
                            <dt>Lining thickness</dt>
                            <dd>
                              {
                                result.endometrialScan
                                  .liningThickness
                              }{" "}
                              mm
                            </dd>
                          </div>

                          <div>
                            <dt>Appearance</dt>
                            <dd>
                              {
                                result.endometrialScan
                                  .appearance
                              }
                            </dd>
                          </div>
                        </>
                      ) : result.follicleMonitoring ? (
                        <>
                          <div>
                            <dt>Left ovary</dt>
                            <dd>
                              {
                                result.follicleMonitoring
                                  .leftCount
                              }{" "}
                              follicles
                              {result.follicleMonitoring
                                .leftSizes
                                ? ` — ${result.follicleMonitoring.leftSizes} mm`
                                : ""}
                            </dd>
                          </div>

                          <div>
                            <dt>Right ovary</dt>
                            <dd>
                              {
                                result.follicleMonitoring
                                  .rightCount
                              }{" "}
                              follicles
                              {result.follicleMonitoring
                                .rightSizes
                                ? ` — ${result.follicleMonitoring.rightSizes} mm`
                                : ""}
                            </dd>
                          </div>
                        </>
                      ) : (
                        <div>
                          <dt>Results or details</dt>
                          <dd>
                            {result.value}
                            {result.unit
                              ? ` ${result.unit}`
                              : ""}
                          </dd>
                        </div>
                      )}

                      {result.referenceRange && (
                        <div>
                          <dt>Clinic reference range</dt>
                          <dd>{result.referenceRange}</dd>
                        </div>
                      )}

                      {result.notes && (
                        <div className="result-card__notes">
                          <dt>Notes</dt>
                          <dd>{result.notes}</dd>
                        </div>
                      )}
                    </dl>

                    <div className="result-card__actions">
                      <button
                        type="button"
                        onClick={() => beginEditing(result)}
                      >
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
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}