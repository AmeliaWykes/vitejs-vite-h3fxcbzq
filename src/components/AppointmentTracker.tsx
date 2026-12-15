import AppointmentAttend from "./AppointmentAttend";
import { Icon } from "./Icon";
import { openPlanSheet, usePlan, viewOnly } from "../lib/plan";
import { TrialEndedBar } from "./Plan";
import { AppointmentQuestions } from "./ClinicQuestions";
import ClinicBag from "./ClinicBag";
import RetestReminders from "./RetestReminders";
import EmbryoUpdates from "./EmbryoUpdates";
import ProcedureDayCard from "./ProcedureDayCard";
import { addToPhoneCalendar } from "../lib/calendarFile";
import { nextProcedure } from "../lib/treatmentDates";
import { DateField, SelectField, TimeField } from "./Pickers";
import { askConfirm } from "./ConfirmSheet";
import { useFocusItem } from "../lib/focusItem";
import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useJourney } from "../lib/journey";
import {
  getNextTreatmentRoundNumber,
  readTreatmentRounds,
} from "../utils/treatmentRounds";

const PROFILE_STORAGE_KEY = "ivf-profile";
const APPOINTMENTS_STORAGE_KEY = "ivf-appointments";
const APPOINTMENTS_UPDATED_EVENT = "ivf-appointments-updated";

type AppointmentDocument = {
  id: string;
  name: string;
  fileType: "image" | "pdf";
  dataUrl: string;
  uploadedAt: string;
};

type AppointmentDraft = {
  type: string;
  roundNumber: number | "";
  date: string;
  time: string;
  clinic: string;
  /** Minutes it takes to get there, for the "leave by" time. */
  travelMinutes?: number;
  notes: string;
  hcgResult: string;
  eggsCollected: string;
  eggsMature: string;
  eggsFertilised: string;
  blastocysts: string;
  documents: AppointmentDocument[];
};

type Appointment = AppointmentDraft & {
  id: string;
  createdAt: string;
  updatedAt: string;
};

type StoredProfile = {
  clinic?: string;
};

const appointmentTypes = [
  "Consultation",
  "Nurse Planning / Injection Teach",
  "Counselling",
  "Acupuncture",
  "ID Check",
  "Consent Forms",
  "GP Appointment",
  "Ultrasound (Baseline)",
  "Ultrasound (Monitoring Scan)",
  "Ultrasound (Ovulation Tracking Scan)",
  "Ultrasound (Lining Scan)",
  "Scan",
  "Blood test (Labs)",
  "Blood test (AMH / Hormone levels)",
  "Blood test (Virology & Sexual Health Screening)",
  "Blood test (Screening)",
  "Blood test (HCG)",
  "Blood test (Blood Clotting test)",
  "Blood test (Immune testing)",
  "Cervical Screening (Smear test)",
  "Semen Analysis",
  "Sperm Sample Drop-off",
  "Carrier Screening",
  "HyCoSy (tube check scan)",
  "Hysterosalpingogram (HSG)",
  "Hysteroscopy",
  "Laparoscopy",
  "Saline Infusion Sonogram (SIS/SHG)",
  "Mock Embryo Transfer",
  "Egg Collection",
  "Oocyte Aspiration (Surgical egg collection)",
  "Surgical Sperm Retrieval (SSR)",
  "IUI (Insemination)",
  "Embryo Transfer",
  "Early Pregnancy Scan",
  "Follow-up",

  "Other",
];

function createId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const TRAVEL_KEY = "ivf-travel-minutes";
function readTravelDefault(): number | undefined {
  const n = Number(localStorage.getItem(TRAVEL_KEY));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

/** "8:15am" for when to set off, or "" if no travel time is set. */
export function leaveBy(time: string, travelMinutes?: number): string {
  if (!travelMinutes || !/^\d{2}:\d{2}/.test(time)) return "";
  const [h, m] = time.split(":").map(Number);
  const total = (((h * 60 + m - travelMinutes) % 1440) + 1440) % 1440;
  const hh = Math.floor(total / 60);
  const mm = total % 60;
  return `${hh % 12 || 12}${mm ? `:${String(mm).padStart(2, "0")}` : ""}${hh < 12 ? "am" : "pm"}`;
}

const TRAVEL_OPTIONS = [15, 30, 45, 60, 90];

function createEmptyDraft(clinic = ""): AppointmentDraft {
  return {
    type: "",
    roundNumber: "",
    date: "",
    time: "",
    clinic,
    travelMinutes: readTravelDefault(),
    notes: "",
    hcgResult: "",
    eggsCollected: "",
    eggsMature: "",
    eggsFertilised: "",
    blastocysts: "",
    documents: [],
  };
}

function readProfileClinic() {
  try {
    const storedProfile = localStorage.getItem(PROFILE_STORAGE_KEY);

    if (!storedProfile) {
      return "";
    }

    const parsed = JSON.parse(storedProfile) as StoredProfile;

    return typeof parsed.clinic === "string" ? parsed.clinic.trim() : "";
  } catch {
    return "";
  }
}

function readDocuments(value: unknown): AppointmentDocument[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((document) => {
      if (!document || typeof document !== "object") {
        return false;
      }

      const candidate = document as Partial<AppointmentDocument>;

      return (
        typeof candidate.id === "string" &&
        typeof candidate.name === "string" &&
        (candidate.fileType === "image" ||
          candidate.fileType === "pdf") &&
        typeof candidate.dataUrl === "string"
      );
    })
    .map((document) => {
      const candidate = document as AppointmentDocument;

      return {
        id: candidate.id,
        name: candidate.name,
        fileType: candidate.fileType,
        dataUrl: candidate.dataUrl,
        uploadedAt:
          typeof candidate.uploadedAt === "string"
            ? candidate.uploadedAt
            : new Date().toISOString(),
      };
    });
}

/** Corrects spellings that older versions of the app saved. */
const TYPE_SPELLING_FIXES: Record<string, string> = {
  "Ultrasound (Lining Scan": "Ultrasound (Lining Scan)",
  "Blood test (Screeing)": "Blood test (Screening)",
};

function fixTypeSpelling(type: string): string {
  return TYPE_SPELLING_FIXES[type] ?? type;
}

function readAppointments(): Appointment[] {
  try {
    const storedAppointments = localStorage.getItem(
      APPOINTMENTS_STORAGE_KEY
    );

    if (!storedAppointments) {
      return [];
    }

    const parsed = JSON.parse(storedAppointments);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter(
        (appointment) =>
          appointment &&
          typeof appointment === "object" &&
          typeof appointment.id === "string"
      )
      .map((appointment): Appointment => {
        const now = new Date().toISOString();
        return {
          id: appointment.id,
          type:
            typeof appointment.type === "string"
              ? fixTypeSpelling(appointment.type)
              : "",
          roundNumber:
            typeof appointment.roundNumber === "number" &&
            Number.isInteger(appointment.roundNumber) &&
            appointment.roundNumber > 0
              ? appointment.roundNumber
              : "",
          date:
            typeof appointment.date === "string"
              ? appointment.date
              : "",
         
          time:
            typeof appointment.time === "string"
              ? appointment.time
              : "",
          clinic:
            typeof appointment.clinic === "string"
              ? appointment.clinic
              : "",
          ...(typeof appointment.travelMinutes === "number" && appointment.travelMinutes > 0
            ? { travelMinutes: appointment.travelMinutes }
            : {}),
          notes:
            typeof appointment.notes === "string"
              ? appointment.notes
              : "",
          hcgResult:
            typeof appointment.hcgResult === "string"
              ? appointment.hcgResult
              : "",
          eggsCollected:
            typeof appointment.eggsCollected === "string"
              ? appointment.eggsCollected
              : "",
          eggsMature:
            typeof appointment.eggsMature === "string"
              ? appointment.eggsMature
              : "",
          eggsFertilised:
            typeof appointment.eggsFertilised === "string"
              ? appointment.eggsFertilised
              : "",
          blastocysts:
            typeof appointment.blastocysts === "string"
              ? appointment.blastocysts
              : "",
          documents: readDocuments(appointment.documents),
          createdAt:
            typeof appointment.createdAt === "string"
              ? appointment.createdAt
              : now,
          updatedAt:
            typeof appointment.updatedAt === "string"
              ? appointment.updatedAt
              : now,
        };
      });
  } catch {
    return [];
  }
}

function formatDate(date: string) {
  if (!date) {
    return "";
  }

  const parsedDate = new Date(`${date}T12:00:00`);

  if (Number.isNaN(parsedDate.getTime())) {
    return date;
  }

  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parsedDate);
}

function formatTime(time: string) {
  if (!time) {
    return "";
  }

  const [hour, minute] = time.split(":").map(Number);

  if (Number.isNaN(hour) || Number.isNaN(minute)) {
    return time;
  }

  const date = new Date();
  date.setHours(hour, minute, 0, 0);

  return new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function isPastDate(date: string, time: string) {
  if (!date) {
    return false;
  }

  const appointmentDate = new Date(
    `${date}T${time || "23:59"}:00`
  );

  if (Number.isNaN(appointmentDate.getTime())) {
    return false;
  }

  return appointmentDate.getTime() < Date.now();
}

function isToday(date: string) {
  if (!date) {
    return false;
  }

  const today = new Date();
  const localDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  return date === localDate;
}

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("The selected file could not be read."));
      }
    };

    reader.onerror = () => {
      reject(new Error("The selected file could not be read."));
    };

    reader.readAsDataURL(file);
  });
}


type AppointmentTrackerProps = {
  appointmentToEditId?: string | null;
  onAppointmentEditOpened?: () => void;
};

export default function AppointmentTracker({
  appointmentToEditId,
  onAppointmentEditOpened,
  bagOtherName,
  bagForPartner = false,
  attendOther,
}: AppointmentTrackerProps & { bagOtherName?: string; bagForPartner?: boolean; attendOther?: string }) {
 
  const journey = useJourney();
  const [bagFromTodo, setBagFromTodo] = useState(() => window.location.hash.endsWith("clinic-bag"));
  useEffect(() => {
    const onHash = () => setBagFromTodo(window.location.hash.endsWith("clinic-bag"));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const [customAppointmentType, setCustomAppointmentType] = useState("");
  const [defaultClinic, setDefaultClinic] = useState(readProfileClinic);
  const [appointments, setAppointments] =
    useState<Appointment[]>(readAppointments);
  const [draft, setDraft] = useState<AppointmentDraft>(() =>
    createEmptyDraft(readProfileClinic())
  );
  const [clinicMode, setClinicMode] = useState<"saved" | "other">(
    readProfileClinic() ? "saved" : "other"
  );
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const viewOnlyPlan = viewOnly(usePlan());
  const [showPast, setShowPast] = useState(false);
  useFocusItem("appointments", () => setShowPast(true));

  useEffect(() => {
    if (!isFormOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("[data-picker-open]")) setIsFormOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [isFormOpen]);
  const [savedMessage, setSavedMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [isReadingDocuments, setIsReadingDocuments] =
    useState(false);

  useEffect(() => {
    const reloadAppointments = () => {
      setAppointments(readAppointments());
      setDefaultClinic(readProfileClinic());
    };

    window.addEventListener(
      APPOINTMENTS_UPDATED_EVENT,
      reloadAppointments
    );
    window.addEventListener("storage", reloadAppointments);
    window.addEventListener("ivf-sync-changed", reloadAppointments);

    return () => {
      window.removeEventListener("ivf-sync-changed", reloadAppointments);
      window.removeEventListener(
        APPOINTMENTS_UPDATED_EVENT,
        reloadAppointments
      );
      window.removeEventListener("storage", reloadAppointments);
    };
  }, []);

  const upcoming = useMemo(
    () =>
      appointments
        .filter(
          (appointment) =>
            !isPastDate(appointment.date, appointment.time)
        )
        .sort((a, b) =>
          `${a.date}T${a.time}`.localeCompare(
            `${b.date}T${b.time}`
          )
        ),
    [appointments]
  );

  const past = useMemo(
    () =>
      appointments
        .filter((appointment) =>
          isPastDate(appointment.date, appointment.time)
        )
        .sort((a, b) =>
          `${b.date}T${b.time}`.localeCompare(
            `${a.date}T${a.time}`
          )
        ),
    [appointments]
  );

  const openNewAppointmentForm = (type = "") => {
    if (viewOnlyPlan) {
      openPlanSheet();
      return;
    }
    const latestClinic = readProfileClinic();

    setDefaultClinic(latestClinic);
    setEditingId(null);
    setDraft({ ...createEmptyDraft(latestClinic), type });
    setClinicMode(latestClinic ? "saved" : "other");
    setFormError("");
    setSavedMessage("");
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setEditingId(null);
    setDraft(createEmptyDraft(defaultClinic));
    setClinicMode(defaultClinic ? "saved" : "other");
    setFormError("");
    setIsFormOpen(false);
  };

  const beginEditing = (appointment: Appointment) => {
    if (viewOnlyPlan) {
      openPlanSheet();
      return;
    }
    const latestClinic = readProfileClinic();
  
    const isStandardAppointmentType = appointmentTypes.includes(
      appointment.type
    );
  
    setCustomAppointmentType(
      isStandardAppointmentType ? "" : appointment.type
    );
  
    setDefaultClinic(latestClinic);
    setEditingId(appointment.id);
  
    setDraft({
      type: isStandardAppointmentType
        ? appointment.type
        : "Other",
      roundNumber: appointment.roundNumber ?? "",
      date: appointment.date,
      time: appointment.time,
      clinic: appointment.clinic,
      travelMinutes: appointment.travelMinutes,
      notes: appointment.notes,
      hcgResult: appointment.hcgResult,
      eggsCollected: appointment.eggsCollected,
      eggsMature: appointment.eggsMature,
      eggsFertilised: appointment.eggsFertilised,
      blastocysts: appointment.blastocysts,
      documents: appointment.documents,
    });
  
    setClinicMode(
      latestClinic && appointment.clinic === latestClinic
        ? "saved"
        : "other"
    );
  
    setFormError("");
    setSavedMessage("");
    setIsFormOpen(true);
  };
  
  useEffect(() => {
    if (!appointmentToEditId) return;

    const matchingAppointment = appointments.find(
      (appointment) => appointment.id === appointmentToEditId
    );

    if (!matchingAppointment) return;

    beginEditing(matchingAppointment);
    onAppointmentEditOpened?.();
  }, [
    appointmentToEditId,
    appointments,
    onAppointmentEditOpened,
  ]);

  const saveAppointments = (nextAppointments: Appointment[]) => {
    localStorage.setItem(
      APPOINTMENTS_STORAGE_KEY,
      JSON.stringify(nextAppointments)
    );

    setAppointments(nextAppointments);
    window.dispatchEvent(new Event(APPOINTMENTS_UPDATED_EVENT));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    const cleanedAppointmentType =
  draft.type === "Other"
    ? customAppointmentType.trim()
    : draft.type.trim();

    const hasCompleteTime = /^\d{2}:\d{2}$/.test(draft.time);

    if (!cleanedAppointmentType) {
      setFormError(
        draft.type === "Other"
          ? "Please enter your appointment type."
          : "Please choose an appointment type."
      );
      return;
    }
    
    if (!draft.date || !hasCompleteTime) {
      setFormError(
        "Please choose an appointment date and time."
      );
      return;
    }

    const now = new Date().toISOString();

    const cleanedDraft: AppointmentDraft = {
      type: cleanedAppointmentType,
      roundNumber: draft.roundNumber,
      date: draft.date,
      time: draft.time,
      clinic: draft.clinic.trim(),
      ...(draft.travelMinutes ? { travelMinutes: draft.travelMinutes } : {}),
      notes: draft.notes.trim(),
      hcgResult: draft.hcgResult.trim(),
      eggsCollected: draft.eggsCollected.trim(),
      eggsMature: draft.eggsMature.trim(),
      eggsFertilised: draft.eggsFertilised.trim(),
      blastocysts: draft.blastocysts.trim(),
      documents: draft.documents,
    };

    let nextAppointments: Appointment[];

    if (editingId) {
      nextAppointments = readAppointments().map((appointment) =>
        appointment.id === editingId
          ? {
              ...appointment,
              ...cleanedDraft,
              updatedAt: now,
            }
          : appointment
      );
    } else {
      nextAppointments = [
        ...readAppointments(),
        {
          ...cleanedDraft,
          id: createId(),
          createdAt: now,
          updatedAt: now,
        },
      ];
    }

    try {
      saveAppointments(nextAppointments);

      setSavedMessage(
        editingId
          ? "Your appointment has been updated."
          : "Your appointment has been saved."
      );

      setEditingId(null);
      setDraft(createEmptyDraft(defaultClinic));
      setCustomAppointmentType("");
      setClinicMode(defaultClinic ? "saved" : "other");
      setIsFormOpen(false);

      window.setTimeout(() => {
        setSavedMessage("");
      }, 3000);
    } catch {
      setFormError(
        "This appointment could not be saved. Large uploaded files may use more device storage than is available."
      );
    }
  };

  const removeAppointment = async (appointment: Appointment) => {
    const shouldRemove = await askConfirm({
      title: `Remove ${appointment.type} on ${formatDate(appointment.date)}?`,
      yes: "Remove",
      danger: true,
    });

    if (!shouldRemove) {
      return;
    }

    const nextAppointments = readAppointments().filter(
      (item) => item.id !== appointment.id
    );

    try {
      saveAppointments(nextAppointments);

      if (editingId === appointment.id) {
        closeForm();
      }
    } catch {
      setFormError("This appointment could not be removed.");
    }
  };

  const handleDocumentUpload = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files ?? []);

    if (files.length === 0) {
      return;
    }

    setFormError("");
    setIsReadingDocuments(true);

    try {
      const uploadedDocuments = await Promise.all(
        files.map(async (file): Promise<AppointmentDocument> => {
          const isPdf =
            file.type === "application/pdf" ||
            file.name.toLowerCase().endsWith(".pdf");

          const isImage = file.type.startsWith("image/");

          if (!isPdf && !isImage) {
            throw new Error(
              "Please choose an image or PDF document."
            );
          }

          return {
            id: createId(),
            name: file.name,
            fileType: isPdf ? "pdf" : "image",
            dataUrl: await fileToDataUrl(file),
            uploadedAt: new Date().toISOString(),
          };
        })
      );

      setDraft((current) => ({
        ...current,
        documents: [
          ...current.documents,
          ...uploadedDocuments,
        ],
      }));
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "One or more documents could not be added."
      );
    } finally {
      setIsReadingDocuments(false);
      event.target.value = "";
    }
  };

  const removeDraftDocument = (documentId: string) => {
    setDraft((current) => ({
      ...current,
      documents: current.documents.filter(
        (document) => document.id !== documentId
      ),
    }));
  };

  const isCollectionType = (type: string) => /egg collection|oocyte aspiration|egg retrieval/i.test(type);
  const todayDateKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  const renderAppointment = (
    appointment: Appointment,
    isPast: boolean
  ) => {
    const hasEggResults =
      appointment.eggsCollected ||
      appointment.eggsMature ||
      appointment.eggsFertilised ||
      appointment.blastocysts;

    return (
      <article className="appointments__card" key={appointment.id} data-focus-id={appointment.id}>
        <div className="appointments__card-top">
          <div>
            <div className="appointments__badges">
              {isToday(appointment.date) && (
                <span className="appointments__badge appointments__badge--today">
                  Today
                </span>
              )}

              {isPast && (
                <span className="appointments__badge appointments__badge--past">
                  Past
                </span>
              )}
            </div>

            <h3>{appointment.type}</h3>
          </div>

          <div
            className="appointments__card-mark"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <rect x="4" y="5" width="16" height="15" rx="2" />
              <path d="M8 3v4M16 3v4M4 10h16" />
            </svg>
          </div>
        </div>

        <div className="appointments__details">
          <p className="appointments__detail">
            <strong>Date</strong>
            <span>{formatDate(appointment.date)}</span>
          </p>

          <p className="appointments__detail">
            <strong>Time</strong>
            <span>{formatTime(appointment.time)}</span>
          </p>

          {leaveBy(appointment.time, appointment.travelMinutes) && (
            <p className="appointments__detail">
              <strong>Leave by</strong>
              <span>{leaveBy(appointment.time, appointment.travelMinutes)}</span>
            </p>
          )}

          {appointment.clinic && (
            <p className="appointments__detail">
              <strong>Clinic</strong>
              <span>{appointment.clinic}</span>
            </p>
          )}
        </div>

        {appointment.hcgResult && (
          <div className="appointments__results">
            <h4>Result</h4>

            <p>
              <span>HCG</span>
              <strong>{appointment.hcgResult} mIU/mL</strong>
            </p>
          </div>
        )}

        {isCollectionType(appointment.type) && appointment.date <= todayDateKey() ? (
          <EmbryoUpdates appointment={appointment} />
        ) : hasEggResults && (
          <div className="appointments__results">
            <h4>Collection results</h4>

            <div className="appointments__result-grid">
              {appointment.eggsCollected && (
                <p>
                  <span>Collected</span>
                  <strong>{appointment.eggsCollected}</strong>
                </p>
              )}

              {appointment.eggsMature && (
                <p>
                  <span>Mature</span>
                  <strong>{appointment.eggsMature}</strong>
                </p>
              )}

              {appointment.eggsFertilised && (
                <p>
                  <span>Fertilised</span>
                  <strong>{appointment.eggsFertilised}</strong>
                </p>
              )}

              {appointment.blastocysts && (
                <p>
                  <span>Blastocysts</span>
                  <strong>{appointment.blastocysts}</strong>
                </p>
              )}
            </div>
          </div>
        )}

        {appointment.notes && (
          <p className="appointments__notes">
            {appointment.notes}
          </p>
        )}

        {appointment.documents.length > 0 && (
          <div className="appointments__documents">
            <h4>
              Documents
              <span>{appointment.documents.length}</span>
            </h4>

            <div className="appointments__document-list">
              {appointment.documents.map((document) => (
                <a
                  key={document.id}
                  href={document.dataUrl}
                  target="_blank"
                  rel="noreferrer"
                  download={document.name}
                  className="appointments__document-link"
                >
                  <span
                    className="appointments__document-icon"
                    aria-hidden="true"
                  >
                    {document.fileType === "pdf" ? "PDF" : "IMG"}
                  </span>

                  <span>{document.name}</span>
                </a>
              ))}
            </div>
          </div>
        )}

        {!isPast && !viewOnlyPlan && attendOther !== undefined && <AppointmentAttend appt={appointment} otherName={attendOther} />}

        {!viewOnlyPlan && <AppointmentQuestions appointmentId={appointment.id} type={appointment.type} date={appointment.date} />}

        <div className="appointments__actions">
          <button
            type="button"
            onClick={() => beginEditing(appointment)}
          >
            Edit
          </button>

          {!isPast && (
            <button
              type="button"
              onClick={() => void addToPhoneCalendar([appointment], appointment.type)}
            >
              Add to calendar
            </button>
          )}

          <button
            type="button"
            className="appointments__remove-button"
            onClick={() => removeAppointment(appointment)}
          >
            Remove
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="appointments">
      <style>{`
        .appointments {
          min-height: 100%;
          padding: 24px 18px 120px;
          color: #33291f;
          background: #f3efe5;
          font-family: "DM Sans", sans-serif;
        }

        .appointments__inner {
          width: 100%;
          max-width: 680px;
          margin: 0 auto;
        }

        .appointments__header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 24px;
        }

        .appointments__eyebrow {
          margin: 0 0 6px;
          color: #6a5f3f;
          font-size: 0.75rem;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
        }

        .appointments__header h1 {
          margin: 0;
          color: #443725;
          font-family: "DM Serif Text", serif;
          font-size: clamp(2rem, 8vw, 2.7rem);
          font-weight: 600;
          line-height: 1.05;
        }

        .appointments__intro {
          max-width: 470px;
          margin: 10px 0 0;
          color: #71675c;
          font-size: 0.95rem;
          line-height: 1.55;
        }

        .appointments__time-off-button {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 16px;
          border-radius: 20px;
          background: #fffdf9;
          border: 1px solid rgba(125, 129, 93, 0.18);
          box-shadow: 0 10px 24px -22px rgba(51, 41, 31, 0.5);
          text-decoration: none;
        }

        .appointments__add-button {
          flex: 0 0 auto;
          border: 0;
          border-radius: 999px;
          padding: 12px 17px;
          color: #fffdf7;
          background: #667044;
          box-shadow: 0 8px 18px rgba(68, 55, 37, 0.12);
          font: inherit;
          font-size: 0.9rem;
          font-weight: 800;
          cursor: pointer;
        }

        .appointments__saved-message,
        .appointments__error {
          margin: 0 0 18px;
          border-radius: 15px;
          padding: 12px 15px;
          font-size: 0.9rem;
          line-height: 1.45;
        }

        .appointments__saved-message {
          color: #48502f;
          background: #e4e8d4;
          border: 1px solid #cbd2ad;
        }

        .appointments__error {
          color: #704b42;
          background: #f1dfda;
          border: 1px solid #dfc0b8;
        }

        .appointments__form-card {
          margin-bottom: 30px;
          border: 1px solid rgba(68, 55, 37, 0.12);
          border-radius: 24px;
          padding: 22px;
          background: #fffdf7;
          box-shadow: 0 10px 30px rgba(68, 55, 37, 0.08);
        }

        .appointments__sheet-bg {
          position: fixed; inset: 0; z-index: 10000;
          background: rgba(51, 41, 31, 0.45);
          display: flex; align-items: flex-end; justify-content: center;
          animation: appointments-fade 0.15s ease-out;
        }
        .appointments__sheet {
          width: 100%; max-width: 560px; box-sizing: border-box;
          max-height: calc(100dvh - 24px); overflow-y: auto; overscroll-behavior: contain;
          margin: 0 !important; border-radius: 26px 26px 0 0 !important;
          padding-bottom: calc(22px + env(safe-area-inset-bottom)) !important;
          animation: appointments-up 0.22s ease-out;
        }
        @media (min-width: 640px) {
          .appointments__sheet-bg { align-items: center; padding: 20px; }
          .appointments__sheet { border-radius: 26px !important; max-height: calc(100dvh - 40px); }
        }
        @keyframes appointments-fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes appointments-up { from { transform: translateY(30px); opacity: 0.6; } to { transform: none; opacity: 1; } }
        .appointments__sheet-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: -22px -22px 18px; padding: 18px 22px 12px; position: sticky; top: -22px; z-index: 2; background: #fffdf7; border-radius: 26px 26px 0 0; }
        @media (max-width: 640px) { .appointments__sheet-head { margin: -18px -15px 16px; padding: 16px 15px 10px; top: -18px; } }
        .appointments__sheet-head h2 { margin: 0 !important; }
        .appointments__sheet-close {
          flex: none; width: 40px; height: 40px; border-radius: 50%; border: none;
          background: #f3ede2; color: #443725; display: grid; place-items: center; cursor: pointer;
        }
        .appointments__past-toggle {
          display: flex; align-items: center; justify-content: space-between; gap: 8px;
          width: 100%; min-height: 48px; padding: 12px 16px; border-radius: 16px;
          border: 1px solid rgba(68, 55, 37, 0.12); background: #fffdf7;
          color: #5f6447; font: inherit; font-size: 0.95rem; font-weight: 700; cursor: pointer;
        }

        .appointments__form-card h2 {
          margin: 0 0 20px;
          color: #443725;
          font-family: "DM Serif Text", serif;
          font-size: 1.45rem;
          font-weight: 600;
        }

        .appointments__form {
          display: grid;
          gap: 18px;
        }

        .appointments__travel { display: flex; flex-wrap: wrap; gap: 6px; }
        .appointments__travel button { min-height: 40px; padding: 0 14px; border-radius: 999px; border: 1px solid rgba(125,129,93,0.3); background: #fffdf9; font: inherit; font-size: 0.9rem; font-weight: 700; color: #4a3f33; cursor: pointer; }
        .appointments__travel button.is-on { background: #33291f; border-color: #33291f; color: #fbf8f2; }
        .appointments__travel-hint { margin: 6px 0 0; font-size: 0.84rem; color: #776a5a; }
        .appointments__field {
          display: grid;
          gap: 8px;
        }

        .appointments__field label,
        .appointments__form-subheading {
          color: #4a3d2f;
          font-size: 0.86rem;
          font-weight: 800;
        }

        .appointments__field input,
        .appointments__field select,
        .appointments__field textarea {
          width: 100%;
          box-sizing: border-box;
          border: 1px solid #d7d0c1;
          border-radius: 13px;
          padding: 12px 13px;
          color: #33291f;
          background: #fffefa;
          font: inherit;
          font-size: 16px;
          outline: none;
        }

        .appointments__field input:focus,
        .appointments__field select:focus,
        .appointments__field textarea:focus {
          border-color: #8f9b5d;
          box-shadow: 0 0 0 3px rgba(143, 155, 93, 0.15);
        }

        .appointments__field textarea {
          min-height: 105px;
          resize: vertical;
        }

        .appointments__form-row {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }

        .appointments__time-selects {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }

        .appointments__result-fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
          border: 1px solid #ddd7ca;
          border-radius: 18px;
          padding: 16px;
          background: #f7f3e9;
        }

        .appointments__result-fields h3 {
          grid-column: 1 / -1;
          margin: 0 0 2px;
          color: #443725;
          font-family: "DM Serif Text", serif;
          font-size: 1rem;
        }

        .appointments__upload-help {
          margin: 0;
          color: #7a7065;
          font-size: 0.8rem;
          line-height: 1.45;
        }

        .appointments__draft-documents {
          display: grid;
          gap: 8px;
        }

        .appointments__draft-document {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          border: 1px solid #ddd6c8;
          border-radius: 12px;
          padding: 10px 12px;
          background: #f8f5ed;
        }

        .appointments__draft-document span {
          min-width: 0;
          overflow: hidden;
          font-size: 0.85rem;
          font-weight: 700;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .appointments__draft-document button {
          flex: 0 0 auto;
          border: 0;
          padding: 4px;
          color: #8a5349;
          background: transparent;
          font: inherit;
          font-size: 0.8rem;
          font-weight: 800;
          cursor: pointer;
        }

        .appointments__form-actions {
          display: flex;
          gap: 12px;
          margin-top: 2px;
        }

        .appointments__save-button,
        .appointments__cancel-button {
          border-radius: 999px;
          padding: 12px 18px;
          font: inherit;
          font-size: 0.9rem;
          font-weight: 800;
          cursor: pointer;
        }

        .appointments__save-button {
          border: 0;
          color: #fffdf7;
          background: #667044;
        }

        .appointments__save-button:disabled {
          cursor: wait;
          opacity: 0.65;
        }

        .appointments__cancel-button {
          border: 1px solid #cfc7b7;
          color: #5c5146;
          background: transparent;
        }

        .appointments__section {
          margin-top: 30px;
        }

        .appointments__section-title-row {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 13px;
        }

        .appointments__section-title {
          margin: 0;
          color: #443725;
          font-family: "DM Serif Text", serif;
          font-size: 1.35rem;
          font-weight: 600;
        }

        .appointments__count {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 25px;
          height: 25px;
          border-radius: 999px;
          color: #596139;
          background: #dfe3cc;
          font-size: 0.75rem;
          font-weight: 800;
        }

        .appointments__list {
          display: grid;
          gap: 14px;
        }

        .appointments__card {
          border: 1px solid rgba(68, 55, 37, 0.12);
          border-radius: 21px;
          padding: 18px;
          background: #fffdf7;
          box-shadow: 0 7px 22px rgba(68, 55, 37, 0.06);
        }

        .appointments__card-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 14px;
        }

        .appointments__card h3 {
          margin: 5px 0 0;
          color: #443725;
          font-family: "DM Serif Text", serif;
          font-size: 1.2rem;
          font-weight: 600;
        }

        .appointments__card-mark {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 39px;
          height: 39px;
          border-radius: 13px;
          color: #667044;
          background: #e7ead9;
        }

        .appointments__card-mark svg {
          width: 21px;
          height: 21px;
        }

        .appointments__badges {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }

        .appointments__badge {
          display: inline-flex;
          border-radius: 999px;
          padding: 4px 9px;
          font-size: 0.68rem;
          font-weight: 800;
        }

        .appointments__badge--today {
          color: #4f5831;
          background: #dfe5c9;
        }

        .appointments__badge--past {
          color: #74695e;
          background: #ece7de;
        }

        .appointments__details {
          display: grid;
          gap: 8px;
          margin-top: 17px;
        }

        .appointments__detail {
          display: grid;
          grid-template-columns: 65px 1fr;
          gap: 10px;
          margin: 0;
          font-size: 0.88rem;
          line-height: 1.4;
        }

        .appointments__detail strong {
          color: #766b60;
          font-size: 0.78rem;
        }

        .appointments__detail span {
          color: #40362d;
          font-weight: 700;
        }

        .appointments__notes {
          margin: 15px 0 0;
          border-radius: 13px;
          padding: 12px 13px;
          color: #655b50;
          background: #f5f1e8;
          font-size: 0.87rem;
          line-height: 1.5;
          white-space: pre-wrap;
        }

        .appointments__results {
          margin-top: 15px;
          border-radius: 15px;
          padding: 13px;
          background: #eef0e3;
        }

        .appointments__results h4,
        .appointments__documents h4 {
          margin: 0 0 10px;
          color: #4e5634;
          font-size: 0.8rem;
          font-weight: 800;
          letter-spacing: 0.03em;
          text-transform: uppercase;
        }

        .appointments__results p {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin: 0;
          color: #665e52;
          font-size: 0.82rem;
        }

        .appointments__results strong {
          color: #3f462b;
        }

        .appointments__result-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px 18px;
        }

        .appointments__result-grid p {
          align-items: flex-start;
          flex-direction: column;
          gap: 2px;
        }

        .appointments__documents {
          margin-top: 15px;
        }

        .appointments__documents h4 {
          display: flex;
          align-items: center;
          gap: 7px;
          color: #62584e;
        }

        .appointments__documents h4 span {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 20px;
          height: 20px;
          border-radius: 999px;
          color: #596139;
          background: #e2e6d2;
          font-size: 0.68rem;
        }

        .appointments__document-list {
          display: grid;
          gap: 7px;
        }

        .appointments__document-link {
          display: flex;
          align-items: center;
          gap: 9px;
          min-width: 0;
          border: 1px solid #ddd7ca;
          border-radius: 11px;
          padding: 9px 10px;
          color: #4d463d;
          background: #f8f5ee;
          font-size: 0.82rem;
          font-weight: 700;
          text-decoration: none;
        }

        .appointments__document-link > span:last-child {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .appointments__document-icon {
          flex: 0 0 auto;
          border-radius: 6px;
          padding: 3px 5px;
          color: #566039;
          background: #e2e6d2;
          font-size: 0.58rem;
          font-weight: 900;
        }

        .appointments__actions {
          display: flex;
          gap: 17px;
          margin-top: 17px;
          padding-top: 14px;
          border-top: 1px solid #ebe6dc;
        }

        .appointments__actions button {
          border: 0;
          padding: 0;
          color: #667044;
          background: transparent;
          font: inherit;
          font-size: 0.82rem;
          font-weight: 800;
          cursor: pointer;
        }

        .appointments__calendar-all {
          display: block;
          width: 100%;
          min-height: 46px;
          margin: 0 0 14px;
          border: 1px solid rgba(125, 129, 93, 0.3);
          border-radius: 999px;
          background: #fffdf9;
          color: #5f6447;
          font: inherit;
          font-size: 0.92rem;
          font-weight: 800;
          cursor: pointer;
        }

        .appointments__actions .appointments__remove-button {
          color: #8a5349;
        }

        .appointments__empty {
          border: 1px dashed #ccc4b4;
          border-radius: 20px;
          padding: 25px 20px;
          text-align: center;
          background: rgba(255, 253, 247, 0.56);
        }

        .appointments__empty-mark {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 45px;
          height: 45px;
          margin: 0 auto 11px;
          border-radius: 15px;
          color: #7d8654;
          background: #e5e8d6;
        }

        .appointments__empty-mark svg {
          width: 23px;
          height: 23px;
        }

        .appointments__empty h3 {
          margin: 0;
          color: #4a3d2f;
          font-family: "DM Serif Text", serif;
          font-size: 1.05rem;
          font-weight: 600;
        }

        .appointments__empty p {
          margin: 7px 0 0;
          color: #7a7065;
          font-size: 0.86rem;
        }

        @media (max-width: 430px) {
          .appointments {
            padding: 20px 15px 110px;
          }

          .appointments__header {
            align-items: flex-start;
            flex-direction: column;
          }

          .appointments__add-button {
            width: 100%;
          }

          .appointments__form-card {
            padding: 18px 15px;
          }

          .appointments__form-row,
          .appointments__result-fields {
            grid-template-columns: 1fr;
          }

          .appointments__result-fields h3 {
            grid-column: auto;
          }

          .appointments__form-actions {
            flex-direction: column;
          }

          .appointments__save-button,
          .appointments__cancel-button {
            width: 100%;
          }

          .appointments__cancel-button {
            order: 2;
          }
        }
      `}</style>

      <div className="appointments__inner">
        <header className="appointments__header">
          <div>
            <p className="appointments__eyebrow">Clinic visits</p>
            <h1>Appointments</h1>

            <p className="appointments__intro">
              {journey.surrogacy
                ? `Keep ${journey.surrogateOwn} scans and appointments, and your own clinic visits, together with notes and documents.`
                : "Keep your upcoming visits, results, notes, and clinic documents together."}
            </p>
          </div>

          <button
            type="button"
            className="appointments__add-button"
            onClick={() => openNewAppointmentForm()}
          >
            Add +
          </button>
        </header>

        <TrialEndedBar what="appointments" />

        {!viewOnlyPlan && (<>
        <div style={{ display: "grid", gap: 12, marginBottom: 22 }}>
          <a href="#time-off" className="appointments__time-off-button">
            <span aria-hidden="true" style={{ color: "#7d815d", display: "inline-flex" }}><Icon name="bag" size={22} /></span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontWeight: 800, fontSize: "1rem", color: "#33291f" }}>Ask for time off work</span>
              <span style={{ display: "block", fontSize: "0.85rem", color: "#71675c" }}>Plan the days you'll need and write a message to your manager</span>
            </span>
            <span aria-hidden="true" style={{ fontWeight: 800, color: "#5f6447" }}>→</span>
          </a>
          {/* The clinic bag lives on the to-do list; it only opens here when that link brings you. */}
          {bagFromTodo && <ClinicBag otherName={bagOtherName} forPartner={bagForPartner} />}
          <RetestReminders
            key={appointments.length}
            onBook={(type) => {
              openNewAppointmentForm(type);
            }}
          />
        </div>

        {nextProcedure() && (
          <div style={{ marginBottom: 22 }}>
            <ProcedureDayCard />
          </div>
        )}
        </>)}

        {savedMessage && (
          <p
            className="appointments__saved-message"
            role="status"
          >
            {savedMessage}
          </p>
        )}

        {formError && !isFormOpen && (
          <p className="appointments__error" role="alert">
            {formError}
          </p>
        )}

        {isFormOpen && (
          <div
            className="appointments__sheet-bg"
            onClick={(e) => { if (e.target === e.currentTarget) closeForm(); }}
          >
          <section className="appointments__form-card appointments__sheet" role="dialog" aria-modal="true" aria-labelledby="appointment-sheet-title">
            <div className="appointments__sheet-head">
              <h2 id="appointment-sheet-title">
                {editingId
                  ? "Edit appointment"
                  : "Add an appointment"}
              </h2>
              <button type="button" className="appointments__sheet-close" onClick={closeForm} aria-label="Close">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>

            <form
              className="appointments__form"
              onSubmit={handleSubmit}
            >
              {formError && (
                <p className="appointments__error" role="alert">
                  {formError}
                </p>
              )}

              <div className="appointments__field">
                <label htmlFor="appointment-type">
                  Appointment type
                </label>

                <SelectField
  id="appointment-type"
  label="Appointment type"
  value={draft.type}
  onChange={(nextType) => {
    setDraft((current) => ({
      ...current,
      type: nextType,
    }));
    setCustomAppointmentType("");
  }}
  options={appointmentTypes}
  placeholder="Choose a type"
/>
{draft.type === "Other" && (
  <label htmlFor="appointment-custom-type">
  

    <input
      id="appointment-custom-type"
      type="text"
      value={customAppointmentType}
      onChange={(event) =>
        setCustomAppointmentType(event.target.value)
      }
      placeholder="Enter appointment type"
      autoComplete="off"
      required
    />
  </label>
)}
              </div>

              <div className="appointments__form-row">
                <div className="appointments__field">
                  <label htmlFor="appointment-date">Date</label>

                  <DateField
                    id="appointment-date"
                    label="Appointment date"
                    value={draft.date}
                    onChange={(v) => setDraft((current) => ({ ...current, date: v }))}
                    quick={["today", "tomorrow", "nextWeek"]}
                    required
                  />
                </div>

                <div className="appointments__field">
                  <label>Time</label>

                  <TimeField
                    value={draft.time}
                    label="Appointment time"
                    quick={["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"]}
                    onChange={(v) => setDraft((current) => ({ ...current, time: v }))}
                  />
                </div>
              </div>

              <div className="appointments__field">
                <label id="appointment-travel-label">How long to get there?</label>
                <div className="appointments__travel" role="group" aria-labelledby="appointment-travel-label">
                  {TRAVEL_OPTIONS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-pressed={draft.travelMinutes === n}
                      className={draft.travelMinutes === n ? "is-on" : ""}
                      onClick={() => {
                        const next = draft.travelMinutes === n ? undefined : n;
                        setDraft((current) => ({ ...current, travelMinutes: next }));
                        try {
                          if (next) localStorage.setItem(TRAVEL_KEY, String(next));
                        } catch {
                          /* fine */
                        }
                      }}
                    >
                      {n < 60 ? `${n} min` : n === 60 ? "1 hr" : "1½ hrs"}
                    </button>
                  ))}
                </div>
                {draft.travelMinutes && /^\d{2}:\d{2}$/.test(draft.time) ? (
                  <p className="appointments__travel-hint">Leave by {leaveBy(draft.time, draft.travelMinutes)}. If reminders are on, you'll get a nudge then.</p>
                ) : (
                  <p className="appointments__travel-hint">Optional. We'll work out when to leave.</p>
                )}
              </div>

              <div className="appointments__field">
                <label htmlFor="appointment-clinic">
                  Clinic
                </label>

                <SelectField
                  id="appointment-clinic"
                  label="Clinic"
                  value={clinicMode}
                  onChange={(v) => {
                    const nextMode = v as "saved" | "other";
                    setClinicMode(nextMode);
                    setDraft((current) => ({
                      ...current,
                      clinic: nextMode === "saved" ? defaultClinic : "",
                    }));
                  }}
                  options={[
                    ...(defaultClinic ? [{ value: "saved", label: defaultClinic }] : []),
                    { value: "other", label: "Other clinic" },
                  ]}
                  placeholder="Choose a clinic"
                />

                {clinicMode === "other" && (
                  <input
                    id="appointment-clinic-other"
                    type="text"
                    value={draft.clinic}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        clinic: event.target.value,
                      }))
                    }
                    placeholder="Clinic or hospital name"
                  />
                )}
              </div>

              {draft.type === "Blood test" && (
                <div className="appointments__field">
                  <label htmlFor="appointment-hcg">
                    HCG result (mIU/mL)
                  </label>

                  <input
                    id="appointment-hcg"
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={draft.hcgResult}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        hcgResult: event.target.value,
                      }))
                    }
                    placeholder="e.g. 120"
                  />
                </div>
              )}

{(
  draft.type === "Egg Collection" ||
  draft.type === "Oocyte Aspiration (Surgical egg collection)"
) && (
                <div className="appointments__result-fields">
                  <label>
  <span>Treatment round</span>

  <select
    value={draft.roundNumber}
    onChange={(event) => {
      const selectedValue = event.target.value;

      setDraft((currentDraft) => ({
        ...currentDraft,
        roundNumber:
          selectedValue === ""
            ? ""
            : Number(selectedValue),
      }));
    }}
  >
    <option value="">Not linked to a round</option>

    {readTreatmentRounds().map((round) => (
      <option
        key={round.roundNumber}
        value={round.roundNumber}
      >
        Round {round.roundNumber}
      </option>
    ))}

    <option value={getNextTreatmentRoundNumber()}>
      Round {getNextTreatmentRoundNumber()} — new round
    </option>
  </select>
</label>
                  <p className="appointments__hint" style={{ margin: "4px 0 0", fontSize: 14, lineHeight: 1.5, color: "#6f6457" }}>
                    After collection, record the egg and embryo numbers in <strong>Embryo updates</strong> on this appointment.
                  </p>
                </div>
              )}

              <div className="appointments__field">
                <label htmlFor="appointment-documents">
                  Documents or photos
                </label>

                <input
                  id="appointment-documents"
                  type="file"
                  accept="image/*,application/pdf,.pdf"
                  multiple
                  onChange={handleDocumentUpload}
                  disabled={isReadingDocuments}
                />

                <p className="appointments__upload-help">
                  Add a clinic letter, result, scan photo, or PDF.
                </p>

                {draft.documents.length > 0 && (
                  <div className="appointments__draft-documents">
                    {draft.documents.map((document) => (
                      <div
                        key={document.id}
                        className="appointments__draft-document"
                      >
                        <span>{document.name}</span>

                        <button
                          type="button"
                          onClick={() =>
                            removeDraftDocument(document.id)
                          }
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="appointments__field">
                <label htmlFor="appointment-notes">Notes</label>

                <textarea
                  id="appointment-notes"
                  value={draft.notes}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      notes: event.target.value,
                    }))
                  }
                  placeholder="Anything you would like to remember"
                />
              </div>

              <div className="appointments__form-actions">
                <button
                  type="submit"
                  className="appointments__save-button"
                  disabled={isReadingDocuments}
                >
                  {isReadingDocuments
                    ? "Adding documents..."
                    : editingId
                      ? "Save changes"
                      : "Save appointment"}
                </button>

                <button
                  type="button"
                  className="appointments__cancel-button"
                  onClick={closeForm}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
          </div>
        )}

        <section className="appointments__section">
          <div className="appointments__section-title-row">
            <h2 className="appointments__section-title">
              Upcoming
            </h2>

            <span className="appointments__count">
              {upcoming.length}
            </span>
          </div>

          {upcoming.length > 1 && (
            <button
              type="button"
              className="appointments__calendar-all"
              onClick={() => void addToPhoneCalendar(upcoming, "ivf-appointments")}
            >
              Add all {upcoming.length} to my phone's calendar
            </button>
          )}

          {upcoming.length === 0 ? (
            <div className="appointments__empty">
              <div
                className="appointments__empty-mark"
                aria-hidden="true"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M7 7h10v10H7z" />
                  <path d="M7 7l-3 3" />
                  <path d="M17 7l3 3" />
                </svg>
              </div>

              <h3>No upcoming appointments</h3>
              <p>Add one to keep everything in one calm place.</p>
            </div>
          ) : (
            <div className="appointments__list">
              {upcoming.map((appointment) =>
                renderAppointment(appointment, false)
              )}
            </div>
          )}
        </section>

        <section className="appointments__section">
          <div className="appointments__section-title-row">
            <h2 className="appointments__section-title">Past</h2>

            <span className="appointments__count">
              {past.length}
            </span>
          </div>

          {past.length > 0 && (
            <button
              type="button"
              className="appointments__past-toggle"
              aria-expanded={showPast}
              onClick={() => setShowPast((v) => !v)}
            >
              {showPast ? "Hide past appointments" : `Show ${past.length} past appointment${past.length === 1 ? "" : "s"}`}
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: showPast ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}><path d="M6 9l6 6 6-6" /></svg>
            </button>
          )}

          {past.length === 0 ? (
            <div className="appointments__empty">
              <div
                className="appointments__empty-mark"
                aria-hidden="true"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M7 7h10v10H7z" />
                  <path d="M7 7l-3 3" />
                  <path d="M17 7l3 3" />
                </svg>
              </div>

              <h3>No past appointments</h3>
              <p>Your clinic history will appear here.</p>
            </div>
          ) : !showPast ? null : (
            <div className="appointments__list" style={{ marginTop: 12 }}>
              {past.map((appointment) =>
                renderAppointment(appointment, true)
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
