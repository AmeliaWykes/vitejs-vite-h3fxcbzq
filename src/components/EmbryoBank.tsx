import { DateField } from "./Pickers";
import { askConfirm } from "./ConfirmSheet";
import { useState, useEffect, useRef, type FormEvent } from "react";
import "./EmbryoBank.css";
import { BANK_CHANGED, addLabEmbryosToBank, describeGap, labGaps } from "../lib/embryoLink";


const EMBRYO_STORAGE_KEY = "ivf-embryo-bank";

const developmentDays = [
  "Day 1",
  "Day 2",
  "Day 3",
  "Day 4",
  "Day 5",
  "Day 6",
  "Day 7",
];

const pgtaStatuses = ["Untested", "Euploid", "Aneuploid", "Mosaic"];

const pgtmStatuses = [
  "Untested",
  "Affected",
  "Carrier",
  "Unaffected",
  "Inconclusive",
];

const embryoStatuses = [
  "In Storage",
  "Transferred",
  "Not Viable",
  "Pregnancy",
] as const;

type EmbryoStatus = (typeof embryoStatuses)[number];

type Embryo = {
  id: string;
  roundNumber: number;
  dateCollected: string;
  dateFertilised: string;
  developmentDay: string;
  grade: string;
  pgtaStatus: string;
  pgtmStatus: string;
  sex: string;
  fertilisationMethod: string;
  storageLocation: string;
  status: EmbryoStatus;
  transferDate: string;
  createdAt: string;
  updatedAt: string;
};

type EmbryoDraft = {
  roundNumber: number | "";
  dateCollected: string;
  dateFertilised: string;
  developmentDay: string;
  grade: string;
  pgtaStatus: string;
  pgtmStatus: string;
  sex: string;
  fertilisationMethod: string;
  storageLocation: string;
  status: EmbryoStatus;
  transferDate: string;
};

type StorageChoice = "" | "saved" | "other";

type EmbryoBankProps = {
  savedClinic?: string;
};

const emptyDraft: EmbryoDraft = {
  roundNumber: "",
  dateCollected: "",
  dateFertilised: "",
  developmentDay: "",
  grade: "",
  pgtaStatus: "Untested",
  pgtmStatus: "Untested",
  sex: "",
  fertilisationMethod: "",
  storageLocation: "",
  status: "In Storage",
  transferDate: "",
};

function createId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getRoundDateKey(
  dateCollected: string | undefined,
  dateFertilised: string | undefined,
) {
  const collected = dateCollected || "";
  const fertilised = dateFertilised || "";

  if (!collected && !fertilised) {
    return "";
  }

  return `${collected}|${fertilised}`;
}

function addRoundNumbersToSavedEmbryos(
  savedEmbryos: Partial<Embryo>[],
): Embryo[] {
  const dateRoundMap = new Map<string, number>();

  let highestRoundNumber = savedEmbryos.reduce((highest, embryo) => {
    const roundNumber = Number(embryo.roundNumber);

    if (Number.isInteger(roundNumber) && roundNumber > 0) {
      const dateKey = getRoundDateKey(
        embryo.dateCollected,
        embryo.dateFertilised,
      );

      if (dateKey) {
        dateRoundMap.set(dateKey, roundNumber);
      }

      return Math.max(highest, roundNumber);
    }

    return highest;
  }, 0);

  return savedEmbryos.map((embryo) => {
    const savedRoundNumber = Number(embryo.roundNumber);

    if (
      Number.isInteger(savedRoundNumber) &&
      savedRoundNumber > 0
    ) {
      return {
        ...embryo,
        roundNumber: savedRoundNumber,
      } as Embryo;
    }

    const dateKey = getRoundDateKey(
      embryo.dateCollected,
      embryo.dateFertilised,
    );

    const matchingRoundNumber = dateKey
      ? dateRoundMap.get(dateKey)
      : undefined;

    if (matchingRoundNumber) {
      return {
        ...embryo,
        roundNumber: matchingRoundNumber,
      } as Embryo;
    }

    highestRoundNumber += 1;

    if (dateKey) {
      dateRoundMap.set(dateKey, highestRoundNumber);
    }

    return {
      ...embryo,
      roundNumber: highestRoundNumber,
    } as Embryo;
  });
}

function loadEmbryos(): Embryo[] {
  try {
    const savedEmbryos = localStorage.getItem(EMBRYO_STORAGE_KEY);

    if (!savedEmbryos) {
      return [];
    }

    const parsedEmbryos = JSON.parse(savedEmbryos);

    if (!Array.isArray(parsedEmbryos)) {
      return [];
    }

    const validEmbryos = parsedEmbryos.filter(
      (embryo) =>
        embryo &&
        typeof embryo === "object" &&
        !Array.isArray(embryo),
    );

    return addRoundNumbersToSavedEmbryos(validEmbryos);
  } catch {
    return [];
  }
}

function saveEmbryos(embryos: Embryo[]) {
  localStorage.setItem(EMBRYO_STORAGE_KEY, JSON.stringify(embryos));
}

function getRoundNumbers(embryos: Embryo[]) {
  return Array.from(
    new Set(
      embryos
        .map((embryo) => embryo.roundNumber)
        .filter(
          (roundNumber) =>
            Number.isInteger(roundNumber) && roundNumber > 0,
        ),
    ),
  ).sort((firstRound, secondRound) => firstRound - secondRound);
}

function getNextRoundNumber(embryos: Embryo[]) {
  const roundNumbers = getRoundNumbers(embryos);

  if (roundNumbers.length === 0) {
    return 1;
  }

  return Math.max(...roundNumbers) + 1;
}

function formatSavedDate(date: string) {
  if (!date) {
    return "";
  }

  const [year, month, day] = date.split("-").map(Number);

  if (!year || !month || !day) {
    return date;
  }

  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

export default function EmbryoBank({
  savedClinic = "",
}: EmbryoBankProps) {
  const cleanSavedClinic = savedClinic.trim();

  const [embryos, setEmbryos] = useState<Embryo[]>(loadEmbryos);
  const [labNote, setLabNote] = useState("");
  useEffect(() => {
    const reload = () => setEmbryos(loadEmbryos());
    window.addEventListener(BANK_CHANGED, reload);
    window.addEventListener("ivf-sync-changed", reload);
    return () => {
      window.removeEventListener(BANK_CHANGED, reload);
      window.removeEventListener("ivf-sync-changed", reload);
    };
  }, []);
  const gaps = labGaps().filter((g) => g.missingFrozen + g.missingTransferred > 0);
  const [draft, setDraft] = useState<EmbryoDraft>({
    ...emptyDraft,
  });
  const [showAllEmbryos, setShowAllEmbryos] = useState(false);
  const [storageChoice, setStorageChoice] =
    useState<StorageChoice>("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedEmbryoIds, setExpandedEmbryoIds] = useState<
    string[]
  >([]);
  const [expandedRounds, setExpandedRounds] = useState<number[]>([]);
  const previousRoundCountRef = useRef<number>(0);
  
  useEffect(() => {
    const roundsPresent = Array.from(
      new Set(embryos.map((embryo) => embryo.roundNumber)),
    ).sort((a, b) => a - b);
  
    if (roundsPresent.length === 0) {
      return;
    }
  
    const highestRound = roundsPresent[roundsPresent.length - 1];
  
    if (roundsPresent.length !== previousRoundCountRef.current) {
      // Number of distinct rounds changed — expand only the newest round
      setExpandedRounds([highestRound]);
      previousRoundCountRef.current = roundsPresent.length;
    } else {
      setExpandedRounds((current) =>
        current.length === 0 ? [highestRound] : current,
      );
    }
  }, [embryos]);
  
  const toggleRoundExpanded = (roundNumber: number) => {
    setExpandedRounds((current) =>
      current.includes(roundNumber)
        ? current.filter((value) => value !== roundNumber)
        : [...current, roundNumber],
    );
  };

  const roundNumbers = getRoundNumbers(embryos);
  const nextRoundNumber = getNextRoundNumber(embryos);

  const toggleEmbryoDetails = (embryoId: string) => {
    setExpandedEmbryoIds((current) =>
      current.includes(embryoId)
        ? current.filter((id) => id !== embryoId)
        : [...current, embryoId],
    );
  };

  const updateDraft = <Key extends keyof EmbryoDraft>(
    field: Key,
    value: EmbryoDraft[Key],
  ) => {
    setDraft((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const resetForm = () => {
    setDraft({ ...emptyDraft });
    setStorageChoice("");
    setEditingId(null);
    setIsFormOpen(false);
  };

  const openNewEmbryoForm = () => {
    setDraft({
      ...emptyDraft,
      roundNumber: nextRoundNumber,
    });
    setStorageChoice("");
    setEditingId(null);
    setIsFormOpen(true);
  };

  const beginEditing = (embryo: Embryo) => {
    setDraft({
      roundNumber: embryo.roundNumber || 1,
      dateCollected: embryo.dateCollected || "",
      dateFertilised: embryo.dateFertilised || "",
      developmentDay: embryo.developmentDay || "",
      grade: embryo.grade || "",
      pgtaStatus: embryo.pgtaStatus || "Untested",
      pgtmStatus: embryo.pgtmStatus || "Untested",
      sex: embryo.sex || "",
      fertilisationMethod: embryo.fertilisationMethod || "",
      storageLocation: embryo.storageLocation || "",
      status: embryo.status || "In Storage",
      transferDate: embryo.transferDate || "",
    });

    if (
      cleanSavedClinic &&
      embryo.storageLocation.trim() === cleanSavedClinic
    ) {
      setStorageChoice("saved");
    } else if (embryo.storageLocation) {
      setStorageChoice("other");
    } else {
      setStorageChoice("");
    }

    setEditingId(embryo.id);
    setIsFormOpen(true);
  };

  const handleRoundChange = (value: string) => {
    const selectedRoundNumber = Number(value);

    if (
      !Number.isInteger(selectedRoundNumber) ||
      selectedRoundNumber <= 0
    ) {
      return;
    }

    const embryosFromSelectedRound = embryos.filter(
      (embryo) => embryo.roundNumber === selectedRoundNumber,
    );

    if (embryosFromSelectedRound.length === 0) {
      setDraft((current) => ({
        ...current,
        roundNumber: selectedRoundNumber,
        dateCollected: "",
        dateFertilised: "",
      }));

      return;
    }

    const collectedDate =
      embryosFromSelectedRound.find(
        (embryo) => embryo.dateCollected,
      )?.dateCollected || "";

    const fertilisedDate =
      embryosFromSelectedRound.find(
        (embryo) => embryo.dateFertilised,
      )?.dateFertilised || "";

    setDraft((current) => ({
      ...current,
      roundNumber: selectedRoundNumber,
      dateCollected: collectedDate,
      dateFertilised: fertilisedDate,
    }));
  };

  const handleStorageChoice = (choice: StorageChoice) => {
    setStorageChoice(choice);

    if (choice === "saved") {
      updateDraft("storageLocation", cleanSavedClinic);
    } else {
      updateDraft("storageLocation", "");
    }
  };

  const handleStatusChange = (status: EmbryoStatus) => {
    setDraft((current) => ({
      ...current,
      status,
      transferDate:
        status === "Transferred" ? current.transferDate : "",
    }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (draft.status === "Transferred" && !draft.transferDate) {
      return;
    }

    const now = new Date().toISOString();

    const draftToSave = {
      ...draft,
      roundNumber: draft.roundNumber || nextRoundNumber,
      grade: draft.grade.trim(),
      storageLocation: draft.storageLocation.trim(),
    };

    if (editingId) {
      const updatedEmbryos = embryos.map((embryo) =>
        embryo.id === editingId
          ? {
              ...embryo,
              ...draftToSave,
              updatedAt: now,
            }
          : embryo,
      );

      setEmbryos(updatedEmbryos);
      saveEmbryos(updatedEmbryos);
    } else {
      const newEmbryo: Embryo = {
        id: createId(),
        ...draftToSave,
        createdAt: now,
        updatedAt: now,
      };

      const updatedEmbryos = [...embryos, newEmbryo];

      setEmbryos(updatedEmbryos);
      saveEmbryos(updatedEmbryos);
    }

    resetForm();
  };

  const removeEmbryo = async (
    embryo: Embryo,
    embryoNumber: number,
  ) => {
    const confirmed = await askConfirm({
      title: `Remove Embryo ${embryoNumber}?`,
      body: "It will be removed from your embryo bank.",
      yes: "Remove",
      danger: true,
    });

    if (!confirmed) {
      return;
    }

    const updatedEmbryos = embryos.filter(
      (savedEmbryo) => savedEmbryo.id !== embryo.id,
    );

    setEmbryos(updatedEmbryos);
    saveEmbryos(updatedEmbryos);

    if (editingId === embryo.id) {
      resetForm();
    }
  };

  return (
    <section
      className="embryo-bank"
      aria-labelledby="embryo-bank-title"
    >
      <div className="embryo-bank__header">
        <div>
          <p className="embryo-bank__eyebrow"></p>

          <h2 id="embryo-bank-title">Embryo bank</h2>

          <p>
            Keep the details and current status of each embryo
            together.
          </p>
        </div>

        {!isFormOpen && (
          <button
            type="button"
            className="embryo-bank__add-button"
            onClick={openNewEmbryoForm}
          >
            Add embryo
          </button>
        )}
      </div>

      {gaps.map((g) => (
        <div
          key={g.collectionDate}
          style={{ margin: "0 0 14px", padding: "14px 16px", borderRadius: 18, background: "#eef0e3", border: "1px solid rgba(125,129,93,0.25)" }}
        >
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: "#33291f" }}>
            <strong>From your lab updates</strong> (egg collection{" "}
            {new Date(`${g.collectionDate}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}): {describeGap(g)}{" "}
            {g.missingFrozen + g.missingTransferred === 1 ? "isn't" : "aren't"} in your embryo bank yet.
          </p>
          <button
            type="button"
            onClick={() => {
              const n = addLabEmbryosToBank(g.collectionDate);
              setEmbryos(loadEmbryos());
              setLabNote(n ? `Added ${n} to Round ${g.roundNumber}. Tap any embryo to add its grade or test results.` : "");
            }}
            style={{ marginTop: 10, minHeight: 44, padding: "0 18px", border: "none", borderRadius: 999, background: "#6c7150", color: "#fbf8f2", font: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer" }}
          >
            Add them to Round {g.roundNumber}
          </button>
        </div>
      ))}
      {labNote && (
        <p role="status" style={{ margin: "0 0 14px", padding: "10px 14px", borderRadius: 14, background: "#eef0e3", fontSize: 14.5, color: "#4f5a35" }}>
          ✓ {labNote}
        </p>
      )}

      {isFormOpen && (
        <form className="embryo-form" onSubmit={handleSubmit}>
          <div className="embryo-form__heading">
            <h3>{editingId ? "Edit embryo" : "Add an embryo"}</h3>

            <button
              type="button"
              className="embryo-form__close"
              onClick={resetForm}
              aria-label="Close embryo form"
            >
              ×
            </button>
          </div>

          <div className="embryo-form__grid">
            <div className="embryo-form__field">
              <label htmlFor="embryo-round">
                Treatment round
              </label>

              <select
                id="embryo-round"
                value={draft.roundNumber}
                onChange={(event) =>
                  handleRoundChange(event.target.value)
                }
              >
                {roundNumbers.map((roundNumber) => (
                  <option key={roundNumber} value={roundNumber}>
                    Round {roundNumber}
                  </option>
                ))}

                <option value={nextRoundNumber}>
                  Round {nextRoundNumber} — new round
                </option>
              </select>
            </div>

            <div className="embryo-form__field">
              <label htmlFor="embryo-date-collected">
                Date collected
              </label>

              <DateField
                id="embryo-date-collected"
                label="Date collected"
                value={draft.dateCollected}
                onChange={(v) => updateDraft("dateCollected", v)}
                quick={["today", "yesterday"]}
              />
            </div>

            <div className="embryo-form__field">
              <label htmlFor="embryo-date-fertilised">
                Date fertilised
              </label>

              <DateField
                id="embryo-date-fertilised"
                label="Date fertilised"
                value={draft.dateFertilised}
                onChange={(v) => updateDraft("dateFertilised", v)}
                quick={["today", "yesterday"]}
              />
            </div>

            <div className="embryo-form__field">
              <label htmlFor="embryo-development-day">
                Days of development
              </label>

              <select
                id="embryo-development-day"
                value={draft.developmentDay}
                onChange={(event) =>
                  updateDraft(
                    "developmentDay",
                    event.target.value,
                  )
                }
              >
                <option value="">Choose a day</option>

                {developmentDays.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>

            <div className="embryo-form__field">
              <label htmlFor="embryo-grade">Grade</label>

              <input
                id="embryo-grade"
                type="text"
                value={draft.grade}
                onChange={(event) =>
                  updateDraft("grade", event.target.value)
                }
                placeholder="For example, 4AA"
              />
            </div>

            <div className="embryo-form__field">
              <label htmlFor="embryo-pgta-status">
                PGT-A status
              </label>

              <select
                id="embryo-pgta-status"
                value={draft.pgtaStatus}
                onChange={(event) =>
                  updateDraft("pgtaStatus", event.target.value)
                }
              >
                {pgtaStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="embryo-form__field">
              <label htmlFor="embryo-pgtm-status">
                PGT-M status
              </label>

              <select
                id="embryo-pgtm-status"
                value={draft.pgtmStatus}
                onChange={(event) =>
                  updateDraft("pgtmStatus", event.target.value)
                }
              >
                {pgtmStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            <div className="embryo-form__field">
              <label htmlFor="embryo-sex">Sex</label>

              <select
                id="embryo-sex"
                value={draft.sex}
                onChange={(event) =>
                  updateDraft("sex", event.target.value)
                }
              >
                <option value="">Not recorded</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            <div className="embryo-form__field">
              <label htmlFor="embryo-method">
                Fertilisation method
              </label>

              <select
                id="embryo-method"
                value={draft.fertilisationMethod}
                onChange={(event) =>
                  updateDraft(
                    "fertilisationMethod",
                    event.target.value,
                  )
                }
              >
                <option value="">Choose a method</option>
                <option value="IVF">IVF</option>
                <option value="ICSI">ICSI</option>
              </select>
            </div>
          </div>

          <div className="embryo-form__field">
            <label htmlFor="embryo-storage-choice">
              Storage location
            </label>

            <select
              id="embryo-storage-choice"
              value={storageChoice}
              onChange={(event) =>
                handleStorageChoice(
                  event.target.value as StorageChoice,
                )
              }
            >
              <option value="">Choose a location</option>

              {cleanSavedClinic && (
                <option value="saved">{cleanSavedClinic}</option>
              )}

              <option value="other">
                Another clinic or location
              </option>
            </select>
          </div>

          {storageChoice === "other" && (
            <div className="embryo-form__field">
              <label htmlFor="embryo-storage-location">
                Clinic or storage location
              </label>

              <input
                id="embryo-storage-location"
                type="text"
                value={draft.storageLocation}
                onChange={(event) =>
                  updateDraft(
                    "storageLocation",
                    event.target.value,
                  )
                }
                placeholder="Enter a clinic or storage location"
              />
            </div>
          )}

          <fieldset className="embryo-status-fieldset">
            <legend>Status</legend>

            <div className="embryo-status-options">
              {embryoStatuses.map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`embryo-status-button embryo-status-button--${status
                    .toLowerCase()
                    .replaceAll(" ", "-")} ${
                    draft.status === status ? "is-selected" : ""
                  }`}
                  aria-pressed={draft.status === status}
                  onClick={() => handleStatusChange(status)}
                >
                  {status}
                </button>
              ))}
            </div>
          </fieldset>

          {draft.status === "Transferred" && (
            <div className="embryo-form__field">
              <label htmlFor="embryo-transfer-date">
                Transfer date
                <span aria-hidden="true"> *</span>
              </label>

              <DateField
                id="embryo-transfer-date"
                label="Transfer date"
                required
                value={draft.transferDate}
                onChange={(v) => updateDraft("transferDate", v)}
              />
            </div>
          )}

          <div className="embryo-form__actions">
            <button
              type="button"
              className="embryo-form__cancel"
              onClick={resetForm}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="embryo-form__save"
            >
              {editingId ? "Save changes" : "Save embryo"}
            </button>
          </div>
        </form>
      )}

      {embryos.length === 0 && !isFormOpen ? (
        <div className="embryo-bank__empty">
          <p>No embryos have been added yet.</p>
          <span>Add an embryo whenever you feel ready.</span>
        </div>
      ) : (
        <>
          {(() => {
            const visibleEntries = embryos
              .map((embryo, index) => ({ embryo, index }))
              .sort(
                (a, b) =>
                  new Date(
                    b.embryo.dateCollected ||
                      b.embryo.dateFertilised ||
                      0,
                  ).getTime() -
                  new Date(
                    a.embryo.dateCollected ||
                      a.embryo.dateFertilised ||
                      0,
                  ).getTime(),
              )
              .slice(0, showAllEmbryos ? embryos.length : 3);

            const roundGroups = new Map<
              number,
              { embryo: Embryo; index: number }[]
            >();

            visibleEntries.forEach((entry) => {
              const existing =
                roundGroups.get(entry.embryo.roundNumber) || [];
              existing.push(entry);
              roundGroups.set(entry.embryo.roundNumber, existing);
            });

            const sortedRoundNumbers = Array.from(
              roundGroups.keys(),
            ).sort((a, b) => b - a);

            return (
              <div className="embryo-list">
                {sortedRoundNumbers.map((roundNumber) => {
                  const roundIsExpanded =
                    expandedRounds.includes(roundNumber);
                  const roundEntries =
                    roundGroups.get(roundNumber) || [];

                  return (
                    <div
                      className="embryo-round-group"
                      key={roundNumber}
                    >
                      <button
                        type="button"
                        className="embryo-round-group__header"
                        aria-expanded={roundIsExpanded}
                        onClick={() =>
                          toggleRoundExpanded(roundNumber)
                        }
                      >
                        <span>Round {roundNumber}</span>

                        <span className="embryo-round-group__count">
                          {(() => {
                            const total = embryos.filter((e) => e.roundNumber === roundNumber).length;
                            return `${total} embryo${total === 1 ? "" : "s"}`;
                          })()}
                        </span>

                        <span
                          className="embryo-round-group__chevron"
                          aria-hidden="true"
                        >
                          {roundIsExpanded ? "−" : "+"}
                        </span>
                      </button>

                      {roundIsExpanded && (
                        <div className="embryo-round-group__cards">
                          {roundEntries.map(({ embryo, index }) => {
                            const isExpanded =
                              expandedEmbryoIds.includes(
                                embryo.id,
                              );

                            return (
                              <article
                                className="embryo-card"
                                key={embryo.id}
                              >
                                <div className="embryo-card__heading">
                                  <div className="embryo-card__summary">
                                    <p className="embryo-card__number">
                                      Embryo {index + 1} · Round{" "}
                                      {embryo.roundNumber}
                                    </p>

                                    <h3>
                                      {[
                                        embryo.developmentDay,
                                        embryo.grade,
                                      ]
                                        .filter(Boolean)
                                        .join(" · ") ||
                                        "Embryo details"}
                                    </h3>
                                  </div>

                                  <div className="embryo-card__status-area">
                                    <span
                                      className={`embryo-card__status embryo-card__status--${embryo.status
                                        .toLowerCase()
                                        .replaceAll(" ", "-")}`}
                                    >
                                      {embryo.status}
                                    </span>

                                    <button
                                      type="button"
                                      className="embryo-card__view-button"
                                      aria-expanded={isExpanded}
                                      onClick={() =>
                                        toggleEmbryoDetails(
                                          embryo.id,
                                        )
                                      }
                                    >
                                      {isExpanded ? "Hide" : "View"}
                                    </button>
                                  </div>
                                </div>

                                {isExpanded && (
                                  <div className="embryo-card__expanded">
                                    <dl className="embryo-card__details">
                                      <div>
                                        <dt>Treatment round</dt>
                                        <dd>
                                          Round {embryo.roundNumber}
                                        </dd>
                                      </div>

                                      {embryo.dateCollected && (
                                        <div>
                                          <dt>Collected</dt>
                                          <dd>
                                            {formatSavedDate(
                                              embryo.dateCollected,
                                            )}
                                          </dd>
                                        </div>
                                      )}

                                      {embryo.dateFertilised && (
                                        <div>
                                          <dt>Fertilised</dt>
                                          <dd>
                                            {formatSavedDate(
                                              embryo.dateFertilised,
                                            )}
                                          </dd>
                                        </div>
                                      )}

                                      {embryo.developmentDay && (
                                        <div>
                                          <dt>Development</dt>
                                          <dd>
                                            {embryo.developmentDay}
                                          </dd>
                                        </div>
                                      )}

                                      {embryo.grade && (
                                        <div>
                                          <dt>Grade</dt>
                                          <dd>{embryo.grade}</dd>
                                        </div>
                                      )}

                                      {embryo.pgtaStatus && (
                                        <div>
                                          <dt>PGT-A</dt>
                                          <dd>
                                            {embryo.pgtaStatus}
                                          </dd>
                                        </div>
                                      )}

                                      {embryo.pgtmStatus && (
                                        <div>
                                          <dt>PGT-M</dt>
                                          <dd>
                                            {embryo.pgtmStatus}
                                          </dd>
                                        </div>
                                      )}

                                      {embryo.sex && (
                                        <div>
                                          <dt>Sex</dt>
                                          <dd>{embryo.sex}</dd>
                                        </div>
                                      )}

                                      {embryo.fertilisationMethod && (
                                        <div>
                                          <dt>Method</dt>
                                          <dd>
                                            {
                                              embryo.fertilisationMethod
                                            }
                                          </dd>
                                        </div>
                                      )}

                                      {embryo.storageLocation && (
                                        <div>
                                          <dt>Storage location</dt>
                                          <dd>
                                            {embryo.storageLocation}
                                          </dd>
                                        </div>
                                      )}

                                      {embryo.status ===
                                        "Transferred" &&
                                        embryo.transferDate && (
                                          <div>
                                            <dt>Transfer date</dt>
                                            <dd>
                                              {formatSavedDate(
                                                embryo.transferDate,
                                              )}
                                            </dd>
                                          </div>
                                        )}
                                    </dl>

                                    <div className="embryo-card__actions">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          beginEditing(embryo)
                                        }
                                      >
                                        Edit
                                      </button>

                                      <button
                                        type="button"
                                        className="embryo-card__remove"
                                        onClick={() =>
                                          removeEmbryo(
                                            embryo,
                                            index + 1,
                                          )
                                        }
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
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {embryos.length > 3 && (
            <button
              type="button"
              className="embryo-bank__view-all-button"
              onClick={() => setShowAllEmbryos((prev) => !prev)}
            >
              {showAllEmbryos ? "Show less" : "View all"}
            </button>
          )}
        </>
      )}
    </section>
  );
}