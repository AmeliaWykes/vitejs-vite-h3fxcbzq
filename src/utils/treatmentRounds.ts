const EMBRYO_STORAGE_KEY = "ivf-embryo-bank";
const APPOINTMENT_STORAGE_KEY = "ivf-appointments";

const EGG_COLLECTION_TYPES = new Set([
  "Egg Collection",
  "Oocyte Aspiration (Surgical egg collection)",
]);

type StoredRecord = Record<string, unknown>;

export type TreatmentRound = {
  roundNumber: number;
  dateCollected: string;
  dateFertilised: string;
};

function isRecord(value: unknown): value is StoredRecord {
  return Boolean(
    value &&
      typeof value === "object" &&
      !Array.isArray(value),
  );
}

function readStoredArray(
  storageKey: string,
  wrapperKey?: string,
): StoredRecord[] {
  try {
    const savedValue = localStorage.getItem(storageKey);

    if (!savedValue) {
      return [];
    }

    const parsedValue: unknown = JSON.parse(savedValue);

    if (Array.isArray(parsedValue)) {
      return parsedValue.filter(isRecord);
    }

    if (
      wrapperKey &&
      isRecord(parsedValue) &&
      Array.isArray(parsedValue[wrapperKey])
    ) {
      return parsedValue[wrapperKey].filter(isRecord);
    }

    return [];
  } catch {
    return [];
  }
}

function getPositiveRoundNumber(value: unknown) {
  const roundNumber = Number(value);

  return Number.isInteger(roundNumber) && roundNumber > 0
    ? roundNumber
    : null;
}

function getSavedString(value: unknown) {
  return typeof value === "string" ? value : "";
}

export type EggCollectionAppointment = {
  id: string;
  date: string;
  type: string;
  roundNumber: number | null;
  eggsCollected: string;
  eggsMature: string;
  eggsFertilised: string;
  blastocysts: string;
  updatedAt: string;
};

export function readEggCollectionAppointments():
  EggCollectionAppointment[] {
  const appointments = readStoredArray(
    APPOINTMENT_STORAGE_KEY,
    "appointments",
  );

  return appointments
    .filter((appointment) => {
      const id = getSavedString(appointment.id);
      const type = getSavedString(appointment.type);

      return Boolean(id) && EGG_COLLECTION_TYPES.has(type);
    })
    .map((appointment) => ({
      id: getSavedString(appointment.id),
      date: getSavedString(appointment.date),
      type: getSavedString(appointment.type),
      roundNumber: getPositiveRoundNumber(
        appointment.roundNumber,
      ),
      eggsCollected: getSavedString(
        appointment.eggsCollected,
      ),
      eggsMature: getSavedString(appointment.eggsMature),
      eggsFertilised: getSavedString(
        appointment.eggsFertilised,
      ),
      blastocysts: getSavedString(appointment.blastocysts),
      updatedAt: getSavedString(appointment.updatedAt),
    }));
}

export function readTreatmentRounds(): TreatmentRound[] {
  const rounds = new Map<number, TreatmentRound>();

  const ensureRound = (roundNumber: number) => {
    const existingRound = rounds.get(roundNumber);

    if (existingRound) {
      return existingRound;
    }

    const newRound: TreatmentRound = {
      roundNumber,
      dateCollected: "",
      dateFertilised: "",
    };

    rounds.set(roundNumber, newRound);
    return newRound;
  };

  const embryos = readStoredArray(EMBRYO_STORAGE_KEY);

  embryos.forEach((embryo) => {
    const roundNumber = getPositiveRoundNumber(
      embryo.roundNumber,
    );

    if (!roundNumber) {
      return;
    }

    const round = ensureRound(roundNumber);
    const dateCollected = getSavedString(
      embryo.dateCollected,
    );
    const dateFertilised = getSavedString(
      embryo.dateFertilised,
    );

    if (!round.dateCollected && dateCollected) {
      round.dateCollected = dateCollected;
    }

    if (!round.dateFertilised && dateFertilised) {
      round.dateFertilised = dateFertilised;
    }
  });

  const appointments = readStoredArray(
    APPOINTMENT_STORAGE_KEY,
    "appointments",
  );

  appointments
    .filter((appointment) =>
      EGG_COLLECTION_TYPES.has(
        getSavedString(appointment.type),
      ),
    )
    .sort((first, second) =>
      getSavedString(first.updatedAt).localeCompare(
        getSavedString(second.updatedAt),
      ),
    )
    .forEach((appointment) => {
      const roundNumber = getPositiveRoundNumber(
        appointment.roundNumber,
      );

      if (!roundNumber) {
        return;
      }

      const round = ensureRound(roundNumber);
      const appointmentDate = getSavedString(
        appointment.date,
      );

      if (appointmentDate) {
        round.dateCollected = appointmentDate;
      }
    });

  return Array.from(rounds.values()).sort(
    (first, second) =>
      first.roundNumber - second.roundNumber,
  );
}

export function getNextTreatmentRoundNumber(
  rounds = readTreatmentRounds(),
)
{
  if (rounds.length === 0) {
    return 1;
  }

  return (
    Math.max(
      ...rounds.map((round) => round.roundNumber),
    ) + 1
  );
}
