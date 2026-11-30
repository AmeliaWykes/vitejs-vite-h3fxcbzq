import {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

// ---------- Types ----------

type Frequency =
  | 'Once daily'
  | 'Twice daily'
  | 'Three times daily'
  | 'Every other day'
  | 'Every third day'
  | 'Every fourth day'
  | 'Weekly'
  | 'One-time dose'
  | 'As directed by my clinic';

type ReminderOffset =
  | 'At dose time'
  | '5 minutes before'
  | '10 minutes before'
  | '15 minutes before'
  | '30 minutes before'
  | '1 hour before';

interface MedicationEntry {
  id: string;
  name: string;
  dose: string;
  route: string;
  frequency: Frequency;
  times: string[];
  startDate: string;
  endDate: string;
  timezone: string;
  remindersEnabled: boolean;
  reminderOffset: ReminderOffset;
  privateNotification: boolean;
  notes: string;
  isTaken: boolean;
  takenAt: string | null;
  createdAt: string;
  stockTrackingEnabled?: boolean;
stockQuantity?: number;
stockUnit?: StockUnit;
customStockUnit?: string;
stockUsedPerDose?: number;
}

type DoseStatus = 'taken' | 'skipped';
type StockUnit =
  | 'Patches'
  | 'Pessaries'
  | 'Tablets'
  | 'Capsules'
  | 'Pre-filled syringes'
  | 'Pens'
  | 'Vials'
  | 'Ampoules'
  | 'Sachets'
  | 'Sprays'
  | 'Doses'
  | 'Other';

interface DoseHistoryEntry {
  status: DoseStatus;
  updatedAt: string;
  stockDeducted?: number;
}

type DoseHistoryMap = Record<string, DoseHistoryEntry>;

interface MedicationOption {
  name: string;
  doses: string[];
  routes: string[];
}

interface FormState {
  medicationChoice: string;
  customName: string;
  dose: string;
  customDose: string;
  route: string;
  frequency: Frequency;
  times: string[];
  startDate: string;
  endDate: string;
  remindersEnabled: boolean;
  reminderOffset: ReminderOffset;
  privateNotification: boolean;
  notes: string;
  stockTrackingEnabled?: boolean;
stockQuantity?: string;
stockUnit?: StockUnit | '';
customStockUnit?: string;
stockUsedPerDose?: string;
}
const STOCK_UNITS: StockUnit[] = [
  'Patches',
  'Pessaries',
  'Tablets',
  'Capsules',
  'Pre-filled syringes',
  'Pens',
  'Vials',
  'Ampoules',
  'Sachets',
  'Sprays',
  'Doses',
  'Other',
];
// ---------- Constants ----------

const STORAGE_KEY = 'ivf-medications';
const DOSE_HISTORY_KEY = 'ivf-dose-history';
const DOSE_HISTORY_EVENT = 'ivf-dose-history-updated';
const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTE_OPTIONS = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];
const FREQUENCIES: Frequency[] = [
  'Once daily',
  'Twice daily',
  'Three times daily',
  'Every other day',
  'Every third day',
  'Every fourth day',
  'Weekly',
  'One-time dose',
  'As directed by my clinic',
];

const REMINDER_OFFSETS: ReminderOffset[] = [
  'At dose time',
  '5 minutes before',
  '10 minutes before',
  '15 minutes before',
  '30 minutes before',
  '1 hour before',
];

const ALL_ROUTES = [
  'Injection',
  'Orally',
  'Vaginally',
  'Rectally',
  'Nasal spray',
  'Skin patch',
];

const IU_SERIES = [
  '25 IU',
  '37.5 IU',
  '50 IU',
  '75 IU',
  '100 IU',
  '112.5 IU',
  '125 IU',
  '150 IU',
  '175 IU',
  '187.5 IU',
  '200 IU',
  '225 IU',
  '250 IU',
  '300 IU',
  '375 IU',
  '450 IU',
];

const OTHER_MEDICATION = 'Other medication…';

const MEDICATION_OPTIONS: MedicationOption[] = [
  {name: 'Combined oral contraceptive pill',
    doses: ['As directed by my clinic'],
    routes: ['Orally'],
 },

  { name: 'Follitropin alfa (Gonal - F)', doses: IU_SERIES, routes: ['Injection'] },
  { name: 'Follitropin beta ', doses: IU_SERIES, routes: ['Injection'] },
  {
    name: 'Follitropin delta',
    doses: ['3 micrograms', '6 micrograms', '9 micrograms', '12 micrograms'],
    routes: ['Injection'],
  },
  { name: 'Menotropins hMG (Menopur) ', doses: IU_SERIES, routes: ['Injection'] },
  { name: 'Urofollitropin (FSH)', doses: IU_SERIES, routes: ['Injection'] },
  {
    name: 'Corifollitropin alfa',
    doses: ['100 micrograms', '150 micrograms'],
    routes: ['Injection'],
  },
  { name: 'Cetrorelix', doses: ['0.25 mg', '3 mg'], routes: ['Injection'] },
  { name: 'Ganirelix', doses: ['0.25 mg'], routes: ['Injection'] },
  {
    name: 'Leuprolide / Leuprorelin',
    doses: ['0.5 mg', '1 mg', 'Clinic-prescribed number of units'],
    routes: ['Injection'],
  },
  {
    name: 'Buserelin',
    doses: [
      '0.2 mg',
      '0.5 mg',
      'Clinic-prescribed number of sprays',
      'Clinic-prescribed number of units',
    ],
    routes: ['Injection', 'Nasal spray'],
  },
  {
    name: 'Nafarelin',
    doses: ['200 micrograms', '400 micrograms'],
    routes: ['Nasal spray'],
  },
  { name: 'Triptorelin', doses: ['0.1 mg', '0.2 mg'], routes: ['Injection'] },
  {
    name: 'Chorionic gonadotropin (hCG)',
    doses: ['5,000 IU', '10,000 IU'],
    routes: ['Injection'],
  },
  {
    name: 'Choriogonadotropin alfa',
    doses: ['250 micrograms'],
    routes: ['Injection'],
  },
  {
    name: 'Progesterone',
    doses: [
      '25 mg',
      '50 mg',
      '90 mg',
      '100 mg',
      '200 mg',
      '400 mg',
      '600 mg',
      '800 mg',
    ],
    routes: ['Injection', 'Orally', 'Rectally', 'Vaginally'],
  },
  {
    name: 'Dydrogesterone',
    doses: ['10 mg', '20 mg', '30 mg'],
    routes: ['Orally'],
  },
  {
    name: 'Estradiol',
    doses: ['1 mg', '2 mg', '4 mg', '6 mg', '50 micrograms', '100 micrograms'],
    routes: ['Orally', 'Vaginally', 'Skin patch', 'Injection'],
  },
  {
    name: 'Letrozole',
    doses: ['2.5 mg', '5 mg', '7.5 mg'],
    routes: ['Orally'],
  },
  {
    name: 'Clomifene citrate',
    doses: ['50 mg', '100 mg', '150 mg'],
    routes: ['Orally'],
  },
  {
    name: 'Cabergoline',
    doses: ['0.25 mg', '0.5 mg'],
    routes: ['Orally', 'Vaginally'],
  },
  { name: OTHER_MEDICATION, doses: [], routes: ALL_ROUTES },
];

const BRAND_NAMES: Record<string, string[]> = {
  'Follitropin alfa': ['Gonal-F'],
  'Follitropin beta': ['Follistim AQ'],
  'Menotropins (hMG)': ['Menopur'],
  'Cetrorelix': ['Cetrotide'],
  'Choriogonadotropin alfa': ['Ovidrel'],
  'Chorionic gonadotropin (hCG)': ['Novarel', 'Pregnyl'],
  'Leuprolide / Leuprorelin': ['Lupron'],
  'Estradiol': ['Estrace'],
};

// ---------- Journey stage grouping ----------

type MedicationStage =
  | 'Cycle preparation'
  | 'Down-regulation and ovulation prevention'
  | 'Ovarian stimulation'
  | 'Trigger injection'
  | 'Luteal and progesterone support'
  | 'Frozen embryo transfer preparation'
  | 'Clinic-prescribed additional medication'
  | 'Other medication';

const MEDICATION_STAGE_ORDER: MedicationStage[] = [
  'Cycle preparation',
  'Down-regulation and ovulation prevention',
  'Ovarian stimulation',
  'Trigger injection',
  'Luteal and progesterone support',
  'Frozen embryo transfer preparation',
  'Clinic-prescribed additional medication',
  'Other medication',
];

// Primary stage for each catalog medicine. Medicines used across more than
// one stage are listed once, under the stage where they are most commonly
// started, with a short cross-reference note shown in the dropdown label.
const STAGE_BY_MEDICATION: Record<string, MedicationStage> = {
  'Combined oral contraceptive pill': 'Cycle preparation',
  'Follitropin alfa': 'Ovarian stimulation',
  'Follitropin beta': 'Ovarian stimulation',
  'Follitropin delta': 'Ovarian stimulation',
  'Menotropins (hMG)': 'Ovarian stimulation',
  'Urofollitropin (FSH)': 'Ovarian stimulation',
  'Corifollitropin alfa': 'Ovarian stimulation',
  'Letrozole': 'Ovarian stimulation',
  'Clomifene citrate (Clomid)': 'Ovarian stimulation',

  'Cetrorelix': 'Down-regulation and ovulation prevention',
  'Ganirelix': 'Down-regulation and ovulation prevention',
  'Nafarelin': 'Down-regulation and ovulation prevention',
  'Leuprolide / Leuprorelin': 'Down-regulation and ovulation prevention',
  'Buserelin': 'Down-regulation and ovulation prevention',
  'Triptorelin': 'Down-regulation and ovulation prevention',

  'Chorionic gonadotropin (hCG)': 'Trigger injection',
  'Choriogonadotropin alfa': 'Trigger injection',

  'Progesterone': 'Luteal and progesterone support',
  'Dydrogesterone': 'Luteal and progesterone support',

  'Estradiol': 'Frozen embryo transfer preparation',

  'Cabergoline': 'Clinic-prescribed additional medication',

  [OTHER_MEDICATION]: 'Other medication',
};

// Short cross-reference shown after a medicine name when it's also
// commonly used at another stage, or to surface a familiar brand name.
const CROSS_REFERENCE_BY_MEDICATION: Record<string, string> = {
  'Leuprolide / Leuprorelin': 'also used as a trigger injection',
  'Buserelin': 'also used as a trigger injection',
  'Triptorelin': 'also used as a trigger injection',
  'Chorionic gonadotropin (hCG)': 'also used for luteal support',
  'Progesterone': 'also used during FET preparation',
  'Estradiol': 'also used for cycle prep and luteal support',


};

// Medicines that should only be taken when specifically prescribed by a
// fertility clinic for an individual's protocol — not a default step.
const CLINIC_PRESCRIBED_ONLY_MEDICATIONS = new Set<string>(['Cabergoline']);

function getMedicationStage(name: string): MedicationStage {
  return STAGE_BY_MEDICATION[name] ?? 'Other medication';
}

function isClinicPrescribedOnly(name: string): boolean {
  return CLINIC_PRESCRIBED_ONLY_MEDICATIONS.has(name);
}

function getMedicationHint(name: string): string | undefined {
  const brands = BRAND_NAMES[name];
  const crossRef = CROSS_REFERENCE_BY_MEDICATION[name];
  if (brands && brands.length > 0) {
    return crossRef ? `${brands.join(', ')} — ${crossRef}` : brands.join(', ');
  }
  return crossRef;
}

// Groups MEDICATION_OPTIONS by journey stage, preserving each medicine's
// original position/order within its stage group.
function groupMedicationOptionsByStage<T extends { name: string }>(
  options: T[]
): { stage: MedicationStage; options: T[] }[] {
  const groups = new Map<MedicationStage, T[]>();
  for (const option of options) {
    const stage = getMedicationStage(option.name);
    if (!groups.has(stage)) groups.set(stage, []);
    groups.get(stage)!.push(option);
  }
  return MEDICATION_STAGE_ORDER.filter((stage) => groups.has(stage)).map(
    (stage) => ({ stage, options: groups.get(stage)! })
  );
}

function getMedicationOptionsByStage() {
  return groupMedicationOptionsByStage(MEDICATION_OPTIONS);
}

function getMedicationOptionLabel(option: { name: string }): string {
  if (option.name === OTHER_MEDICATION) {
    return option.name;
  }
  const hint = getMedicationHint(option.name);
  const clinicNote = isClinicPrescribedOnly(option.name)
    ? ' (only if prescribed by your clinic)'
    : '';
  return hint ? `${option.name} — ${hint}${clinicNote}` : `${option.name}${clinicNote}`;
}

// ---------- Helpers ----------

function createId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getLocalTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local time';
  } catch {
    return 'Local time';
  }
}

function expectedTimeCount(frequency: Frequency): number {
  if (frequency === 'Twice daily') return 2;
  if (frequency === 'Three times daily') return 3;
  return 1;
}

function defaultTimesForFrequency(frequency: Frequency): string[] {
  if (frequency === 'Twice daily') return ['08:00', '20:00'];
  if (frequency === 'Three times daily') return ['08:00', '14:00', '20:00'];
  return ['20:00'];
}

function adjustTimes(times: string[], frequency: Frequency): string[] {
  const count = expectedTimeCount(frequency);
  const defaults = defaultTimesForFrequency(frequency);
  const next = times.slice(0, count);
  while (next.length < count) {
    next.push(defaults[next.length] ?? '20:00');
  }
  return next;
}

function migrateEntry(raw: unknown, index: number): MedicationEntry {
  const record = (raw && typeof raw === 'object' ? raw : {}) as Record<
    string,
    unknown
  >;

  const id =
    typeof record.id === 'string' && record.id
      ? record.id
      : `migrated-${Date.now()}-${index}`;

  const name =
    typeof record.name === 'string' && record.name
      ? record.name
      : typeof record.medication === 'string' && record.medication
      ? record.medication
      : 'Not recorded';

  const dose =
    typeof record.dose === 'string' && record.dose
      ? record.dose
      : 'Not recorded';
  const route =
    typeof record.route === 'string' && record.route
      ? record.route
      : 'Not recorded';

  const frequency = FREQUENCIES.includes(record.frequency as Frequency)
    ? (record.frequency as Frequency)
    : 'Once daily';

  let times: string[] = [];
  if (Array.isArray(record.times)) {
    times = record.times.filter(
      (item): item is string => typeof item === 'string'
    );
  } else if (typeof record.time === 'string' && record.time) {
    times = [record.time];
  }
  if (times.length === 0) {
    times = defaultTimesForFrequency(frequency);
  }
  times = adjustTimes(times, frequency);

  const today = getLocalDateString();
  const startDate =
    typeof record.startDate === 'string' && record.startDate
      ? record.startDate
      : today;
  const endDate = typeof record.endDate === 'string' ? record.endDate : '';
  const timezone =
    typeof record.timezone === 'string' && record.timezone
      ? record.timezone
      : getLocalTimezone();
  const remindersEnabled =
    typeof record.remindersEnabled === 'boolean'
      ? record.remindersEnabled
      : false;
  const reminderOffset = REMINDER_OFFSETS.includes(
    record.reminderOffset as ReminderOffset
  )
    ? (record.reminderOffset as ReminderOffset)
    : 'At dose time';
  const privateNotification =
    typeof record.privateNotification === 'boolean'
      ? record.privateNotification
      : true;
  const notes = typeof record.notes === 'string' ? record.notes : '';
  const isTaken =
    typeof record.isTaken === 'boolean'
      ? record.isTaken
      : typeof record.taken === 'boolean'
      ? record.taken
      : false;
  const takenAt = typeof record.takenAt === 'string' ? record.takenAt : null;
  const stockTrackingEnabled =
  typeof record.stockTrackingEnabled === 'boolean'
    ? record.stockTrackingEnabled
    : false;

const parseStockNumber = (value: unknown): number | undefined => {
  const parsed =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
      ? Number(value)
      : NaN;

  return Number.isFinite(parsed) ? Math.max(0, parsed) : undefined;
};

const stockQuantity = parseStockNumber(record.stockQuantity);

const stockUnit =
  typeof record.stockUnit === 'string' && record.stockUnit
    ? (record.stockUnit as MedicationEntry['stockUnit'])
    : undefined;

const customStockUnit =
  typeof record.customStockUnit === 'string'
    ? record.customStockUnit
    : '';

const stockUsedPerDose = parseStockNumber(record.stockUsedPerDose);
  const createdAt =
    typeof record.createdAt === 'string' && record.createdAt
      ? record.createdAt
      : new Date().toISOString();

  return {
    id,
    name,
    dose,
    route,
    frequency,
    times,
    startDate,
    endDate,
    timezone,
    remindersEnabled,
    reminderOffset,
    privateNotification,
    notes,
    isTaken,
    takenAt,
    stockTrackingEnabled,
    stockQuantity,
    stockUnit,
    customStockUnit,
    stockUsedPerDose,
    createdAt,
  };
}

function loadEntries(): MedicationEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item, index) => migrateEntry(item, index));
  } catch {
    return [];
  }
}


function loadDoseHistory(): DoseHistoryMap {
  try {
    const raw = localStorage.getItem(DOSE_HISTORY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};

    const result: DoseHistoryMap = {};
    for (const [key, value] of Object.entries(
      parsed as Record<string, unknown>
    )) {
      if (value === 'taken' || value === 'skipped') {
        result[key] = { status: value, updatedAt: new Date().toISOString() };
      } else if (
        value &&
        typeof value === 'object' &&
        ((value as Record<string, unknown>).status === 'taken' ||
          (value as Record<string, unknown>).status === 'skipped')
      ) {
        const v = value as Record<string, unknown>;
        result[key] = {
          status: v.status as DoseStatus,
          updatedAt:
            typeof v.updatedAt === 'string'
              ? v.updatedAt
              : new Date().toISOString(),
          ...(typeof v.stockDeducted === 'number'
            ? { stockDeducted: v.stockDeducted }
            : {}),
        };
      }
    } // ← closes the for loop
    return result;
  } catch {
    return {};
  }
}

function saveDoseHistory(map: DoseHistoryMap) {
  localStorage.setItem(DOSE_HISTORY_KEY, JSON.stringify(map));
  window.dispatchEvent(new Event(DOSE_HISTORY_EVENT));
}

function parseLocalDateString(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

function doesEntryOccurOnDate(
  entry: MedicationEntry,
  dateString: string
): boolean {
  const target = parseLocalDateString(dateString);
  const start = parseLocalDateString(entry.startDate);
  if (!target || !start) return false;
  if (target.getTime() < start.getTime()) return false;

  const end = entry.endDate ? parseLocalDateString(entry.endDate) : null;
  if (end && target.getTime() > end.getTime()) return false;

  const dayDiff = Math.round(
    (target.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
  );
  
  if (entry.frequency === 'One-time dose') {
    return dayDiff === 0;
  }
  if (entry.frequency === 'Every other day') {
    return dayDiff >= 0 && dayDiff % 2 === 0;
  }
  if (entry.frequency === 'Every third day') {
    return dayDiff >= 0 && dayDiff % 3 === 0;
  }
  if (entry.frequency === 'Every fourth day') {
    return dayDiff >= 0 && dayDiff % 4 === 0;
  }
  if (entry.frequency === 'Weekly') {
    return dayDiff >= 0 && dayDiff % 7 === 0;
  }
  return dayDiff >= 0;
  
}

function routeIcon(route: string): string {
  switch (route) {
    case 'Injection':
      return '💉';
    case 'Orally':
      return '💊';
    case 'Vaginally':
    case 'Rectally':
    case 'Skin patch':
      return '🩹';
    case 'Nasal spray':
      return '👃';
    default:
      return '📋';
  }
}

function formatTime(time: string): string {
  const [hoursStr, minutesStr] = time.split(':');
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  return `${displayHour}:${`${minutes}`.padStart(2, '0')} ${period}`;
}

function formatDate(dateString: string): string {
  const date = parseLocalDateString(dateString);
  if (!date) return dateString;
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function createDefaultForm(): FormState {
  
  const defaultOption = MEDICATION_OPTIONS[0];
  return {
    medicationChoice: defaultOption.name,
    customName: '',
    dose: defaultOption.doses[0] ?? '',
    customDose: '',
    route: defaultOption.routes[0] ?? 'Injection',
    frequency: 'Once daily',
    times: defaultTimesForFrequency('Once daily'),
    startDate: getLocalDateString(),
    endDate: '',
    remindersEnabled: true,
    reminderOffset: '10 minutes before',
    privateNotification: true,
    notes: '',
    stockTrackingEnabled: false,
stockQuantity: '',
stockUnit: '',
customStockUnit: '',
stockUsedPerDose: '',
    
  };
}

// ---------- Component ----------

function MedicationTracker() {
  const [entries, setEntries] = useState<MedicationEntry[]>(loadEntries);
  const [doseHistory, setDoseHistory] =
    useState<DoseHistoryMap>(loadDoseHistory);
  const [form, setForm] = useState<FormState>(createDefaultForm) ;

  const [editingId, setEditingId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }, [entries]);

  useEffect(() => {
    function refresh() {
      setDoseHistory(loadDoseHistory());
    }
    window.addEventListener('storage', refresh);
    window.addEventListener(DOSE_HISTORY_EVENT, refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener(DOSE_HISTORY_EVENT, refresh);
    };
  }, []);

  const todayDateString = getLocalDateString();

  const isOtherMedication = form.medicationChoice === OTHER_MEDICATION;

  const selectedOption = useMemo(
    () =>
      MEDICATION_OPTIONS.find(
        (option) => option.name === form.medicationChoice
      ) ?? MEDICATION_OPTIONS[0],
    [form.medicationChoice]
  );

  const doseOptions = selectedOption.doses;
  const routeOptions = selectedOption.routes;

  const todayDoses = useMemo(() => {
    const list: { key: string; entry: MedicationEntry; time: string }[] = [];
    entries.forEach((entry) => {
      if (!doesEntryOccurOnDate(entry, todayDateString)) return;
      entry.times.forEach((time) => {
        const key = `${entry.id}|${todayDateString}|${time}`;
        list.push({ key, entry, time });
      });
    });
    return list.sort((a, b) => a.time.localeCompare(b.time));
  }, [entries, todayDateString]);

  const remainingTodayCount = useMemo(
    () => todayDoses.filter((dose) => !doseHistory[dose.key]).length,
    [todayDoses, doseHistory]
  );

  function setDoseStatus(key: string, status: DoseStatus) {
    const [medicationId] = key.split("|");
    const existing = doseHistory[key];
  
    if (status === "taken" && existing?.status === "taken") {
      return; // already taken, don't double-deduct
    }
  
    let stockDeducted: number | undefined;
  
    if (status === "taken") {
      const entry = entries.find((e) => e.id === medicationId);
  
      if (
        entry?.stockTrackingEnabled &&
        typeof entry.stockQuantity === "number" &&
        Number.isFinite(entry.stockQuantity) &&
        typeof entry.stockUsedPerDose === "number" &&
        Number.isFinite(entry.stockUsedPerDose) &&
        entry.stockUsedPerDose > 0
      ) {
        const amount = Math.min(Math.max(entry.stockQuantity, 0), entry.stockUsedPerDose);
        if (amount > 0) {
          stockDeducted = amount;
          setEntries((prevEntries) =>
            prevEntries.map((e) =>
              e.id === medicationId
                ? { ...e, stockQuantity: (e.stockQuantity ?? 0) - amount }
                : e
            )
          );
        }
      }
    }
  
    setDoseHistory((prevHistory) => {
      const next = {
        ...prevHistory,
        [key]: {
          status,
          updatedAt: new Date().toISOString(),
          ...(stockDeducted ? { stockDeducted } : {}),
        },
      };
      saveDoseHistory(next);
      return next;
    });
  }
  
  function resetDoseStatus(key: string) {
    const [medicationId] = key.split("|");
    const previousDose = doseHistory[key];
  
    if (
      previousDose?.status === "taken" &&
      typeof previousDose.stockDeducted === "number" &&
      previousDose.stockDeducted > 0
    ) {
      setEntries((prevEntries) =>
        prevEntries.map((e) =>
          e.id === medicationId
            ? { ...e, stockQuantity: (e.stockQuantity ?? 0) + previousDose.stockDeducted! }
            : e
        )
      );
    }
  
    setDoseHistory((prevHistory) => {
      const next = { ...prevHistory };
      delete next[key];
      saveDoseHistory(next);
      return next;
    });
  }
 


  function handleMedicationChange(event: ChangeEvent<HTMLSelectElement>) {
    const value = event.target.value;
    const option =
      MEDICATION_OPTIONS.find((item) => item.name === value) ??
      MEDICATION_OPTIONS[0];
    setForm((prev) => ({
      ...prev,
      medicationChoice: value,
      dose: option.doses[0] ?? '',
      customDose: '',
      route: option.routes[0] ?? 'Injection',
    }));
  }

  function handleDoseChange(event: ChangeEvent<HTMLSelectElement>) {
    setForm((prev) => ({ ...prev, dose: event.target.value }));
  }

  function handleRouteChange(event: ChangeEvent<HTMLSelectElement>) {
    setForm((prev) => ({ ...prev, route: event.target.value }));
  }

  function handleFrequencyChange(event: ChangeEvent<HTMLSelectElement>) {
    const frequency = event.target.value as Frequency;
    setForm((prev) => ({
      ...prev,
      frequency,
      times: adjustTimes(prev.times, frequency),
    }));
  }

  function handleTimeChange(index: number, value: string) {
    setForm((prev) => {
      const times = [...prev.times];
      times[index] = value;
      return { ...prev, times };
    });
  }

  function handleField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function validateForm(): string[] {
    const problems: string[] = [];
    const name = isOtherMedication
      ? form.customName.trim()
      : form.medicationChoice;
    if (!name) problems.push('Please provide the medication name.');

    const dose = doseOptions.length === 0 ? form.customDose.trim() : form.dose;
    if (!dose) problems.push('Please provide the dose.');

    if (!form.route) problems.push('Please choose how this dose is taken.');
    if (!form.startDate) problems.push('Please choose a start date.');
    if (form.endDate && form.endDate < form.startDate) {
      problems.push('End date must be on or after the start date.');
    }
    form.times.forEach((time, index) => {
      if (!time) problems.push(`Please set a time for dose ${index + 1}.`);
    });
    return problems;
  }
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problems = validateForm();
    if (problems.length > 0) {
      setErrors(problems);
      return;
    }
    setErrors([]);

    const name = isOtherMedication
      ? form.customName.trim()
      : form.medicationChoice;
    const dose = doseOptions.length === 0 ? form.customDose.trim() : form.dose;

    const stockTrackingEnabled = form.stockTrackingEnabled === true;

const stockQuantity =
  stockTrackingEnabled && (form.stockQuantity ?? '').trim()!== ''
    ? Number(form.stockQuantity)
    : undefined;

const stockUsedPerDose =
stockTrackingEnabled && (form.stockUsedPerDose ?? '').trim() !== ''
    ? Number(form.stockUsedPerDose)
    : undefined;

const stockUnit =
  stockTrackingEnabled && form.stockUnit ? form.stockUnit : undefined;

const customStockUnit =
  stockTrackingEnabled && form.stockUnit === 'Other'
    ? (form.customStockUnit ?? '').trim()
    : undefined;

    if (editingId) {
      setEntries((prev) =>
        prev.map((entry) =>
          entry.id === editingId
            ? {
                ...entry,
                name,
                dose,
                route: form.route,
                frequency: form.frequency,
                times: form.times,
                startDate: form.startDate,
                endDate: form.endDate,
                remindersEnabled: form.remindersEnabled,
                reminderOffset: form.reminderOffset,
                privateNotification: form.privateNotification,
                notes: form.notes,
                stockTrackingEnabled,
stockQuantity,
stockUnit,
customStockUnit,
stockUsedPerDose,
              }
            : entry
        )
      );
      setEditingId(null);
    } else {
      const newEntry: MedicationEntry = {
        id: createId(),
        name,
        dose,
        route: form.route,
        frequency: form.frequency,
        times: form.times,
        startDate: form.startDate,
        endDate: form.endDate,
        timezone: getLocalTimezone(),
        remindersEnabled: form.remindersEnabled,
        reminderOffset: form.reminderOffset,
        privateNotification: form.privateNotification,
        notes: form.notes,
        stockTrackingEnabled,
stockQuantity,
stockUnit,
customStockUnit,
stockUsedPerDose,
        isTaken: false,
        takenAt: null,
        createdAt: new Date().toISOString(),
      };
      setEntries((prev) => [...prev, newEntry]);
    }

    setForm(createDefaultForm());
    setIsFormOpen(false);
  }

  function handleEdit(entry: MedicationEntry) {
    const option = MEDICATION_OPTIONS.find((item) => item.name === entry.name);
    const isKnown = Boolean(option);
    const doseIsKnown = isKnown && option!.doses.includes(entry.dose);

    setForm({
      medicationChoice: isKnown ? entry.name : OTHER_MEDICATION,
      customName: isKnown ? '' : entry.name,
      dose: doseIsKnown ? entry.dose : '',
      customDose: doseIsKnown ? '' : entry.dose,
      route: entry.route,
      frequency: entry.frequency,
      times: entry.times,
      startDate: entry.startDate,
      endDate: entry.endDate,
      remindersEnabled: entry.remindersEnabled,
      reminderOffset: entry.reminderOffset,
      privateNotification: entry.privateNotification,
      notes: entry.notes,
      stockTrackingEnabled: entry.stockTrackingEnabled ?? false,
stockQuantity:
  typeof entry.stockQuantity === 'number'
    ? String(entry.stockQuantity)
    : '',
stockUnit: entry.stockUnit ?? '',
customStockUnit: entry.customStockUnit ?? '',
stockUsedPerDose:
  typeof entry.stockUsedPerDose === 'number'
    ? String(entry.stockUsedPerDose)
    : '',
    });
    setEditingId(entry.id);
    setErrors([]);
    setIsFormOpen(true);

        window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }

  function handleCancelEdit() {
    setForm(createDefaultForm());
    setEditingId(null);
    setErrors([]);
    setIsFormOpen(false);
  }
  
  function handleRemove(id: string) {
    const entryToRemove = entries.find((entry) => entry.id === id);
  
    if (!entryToRemove) {
      return;
    }
  
    const confirmed = window.confirm(
      `Remove ${entryToRemove.name} from your medication schedule?`
    );
  
    if (!confirmed) {
      return;
    }
  
    setEntries((previousEntries) =>
      previousEntries.filter((entry) => entry.id !== id)
    );
  
    if (editingId === id) {
      setForm(createDefaultForm());
      setEditingId(null);
      setErrors([]);
      setIsFormOpen(false);
    }
  }
  
  return (
    <main className="tracker">
      <header className="tracker__header">
        <p className="tracker__eyebrow">Your routine</p>
        <h1>Medication</h1>
        <p className="tracker__intro">
          Keep every dose, time and reminder in one calm place.
        </p>
        <button
          type="button"
          className="tracker__add-button"
          onClick={() => setIsFormOpen((open) => !open)}
          aria-expanded={isFormOpen}
        >
          {isFormOpen ? 'Close form' : 'Add medication +'}
        </button>
      </header>

      {entries.length === 0 && !isFormOpen ? (
        <section className="tracker__empty" aria-label="No medication yet">
          <svg className="tracker__empty-art" viewBox="0 0 120 90" aria-hidden="true">
            <circle cx="60" cy="45" r="38" fill="#e7ead9" />
            <g transform="rotate(-35 60 45)">
              <rect x="30" y="34" width="60" height="22" rx="11" fill="#fffaf2" stroke="#c9c3b4" strokeWidth="2" />
              <path d="M60 34 h19 a11 11 0 0 1 0 22 h-19 Z" fill="#a4a883" />
            </g>
            <path d="M92 20 l2.2 5.8 5.8 2.2 -5.8 2.2 -2.2 5.8 -2.2 -5.8 -5.8 -2.2 5.8 -2.2 Z" fill="#c99a74" />
            <circle cx="28" cy="22" r="2.5" fill="#c99a74" />
          </svg>
          <h2>No medication added yet</h2>
          <p>
            Add each medication from your clinic plan, and you'll see what's due
            today right here.
          </p>
          <button
            type="button"
            className="tracker__empty-button"
            onClick={() => setIsFormOpen(true)}
          >
            Add your first medication
          </button>
        </section>
      ) : entries.length > 0 ? (
        <section className="tracker__today" aria-label="Today's doses">
          <div className="tracker__today-text">
            <p className="tracker__today-label">Today</p>
            {todayDoses.length === 0 ? (
              <>
                <p className="tracker__today-main">Nothing scheduled today</p>
                <p className="tracker__today-sub">Enjoy a little breathing space.</p>
              </>
            ) : remainingTodayCount === 0 ? (
              <>
                <p className="tracker__today-main">All done for today</p>
                <p className="tracker__today-sub">
                  {todayDoses.length} of {todayDoses.length} dose{todayDoses.length === 1 ? '' : 's'} taken. Well done. 💛
                </p>
              </>
            ) : (
              <>
                <p className="tracker__today-main">
                  {remainingTodayCount} dose{remainingTodayCount === 1 ? '' : 's'} to go
                </p>
                <p className="tracker__today-sub">
                  {todayDoses.length - remainingTodayCount} of {todayDoses.length} taken today
                </p>
              </>
            )}
          </div>
          {todayDoses.length > 0 && (
            <svg
              className="tracker__ring"
              viewBox="0 0 44 44"
              role="img"
              aria-label={`${todayDoses.length - remainingTodayCount} of ${todayDoses.length} doses taken`}
            >
              <circle cx="22" cy="22" r="18" fill="none" stroke="#e7ead9" strokeWidth="5" />
              {todayDoses.length - remainingTodayCount > 0 && (
              <circle
                cx="22"
                cy="22"
                r="18"
                fill="none"
                stroke="#7d815d"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={`${(2 * Math.PI * 18 * (todayDoses.length - remainingTodayCount)) / todayDoses.length} ${2 * Math.PI * 18}`}
                transform="rotate(-90 22 22)"
              />
              )}
            </svg>
          )}
        </section>
      ) : null}

      <p className="tracker__reminder-note">
        Reminder times are saved with each dose. Phone alerts aren't switched on yet.
      </p>

      <div ref={formRef}>
        <form
          className="tracker__form"
          onSubmit={handleSubmit}
          style={{ display: isFormOpen ? 'block' : 'none' }}
        >
          <fieldset>
            <legend>Medication</legend>
            <label>
              Medication
              <select
  value={form.medicationChoice}
  onChange={handleMedicationChange}
>
  {getMedicationOptionsByStage().map(({ stage, options }) => (
    <optgroup key={stage} label={stage}>
      {options.map((option) => (
        <option key={option.name} value={option.name}>
          {getMedicationOptionLabel(option)}
        </option>
      ))}
    </optgroup>
  ))}
</select>
            </label>

            {isOtherMedication && (
              <label>
                Medication name
                <input
                  type="text"
                  value={form.customName}
                  onChange={(e) => handleField('customName', e.target.value)}
                  placeholder="Clinic-provided name"
                />
              </label>
            )}

            <label>
              Dose
              {doseOptions.length > 0 ? (
                <select value={form.dose} onChange={handleDoseChange}>
                  {doseOptions.map((dose) => (
                    <option key={dose} value={dose}>
                      {dose}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={form.customDose}
                  onChange={(e) => handleField('customDose', e.target.value)}
                  placeholder="Clinic-provided dose"
                />
              )}
            </label>

            <label>
              How it’s taken
              <select value={form.route} onChange={handleRouteChange}>
                {routeOptions.map((route) => (
                  <option key={route} value={route}>
                    {route}
                  </option>
                ))}
              </select>
            </label>
          </fieldset>

          <fieldset>
            <legend>Schedule</legend>
            <label>
              Frequency
              <select value={form.frequency} onChange={handleFrequencyChange}>
                {FREQUENCIES.map((freq) => (
                  <option key={freq} value={freq}>
                    {freq}
                  </option>
                ))}
              </select>
            </label>

            {form.times.map((time, index) => {
  const [hourStr, minuteStr] = time ? time.split(':') : ['00', '00'];
  const hour = hourStr || '00';
  const minute = minuteStr || '00';

  return (
    <label key={index}>
      {`Time ${index + 1}`}
      <span style={{ display: 'inline-flex', gap: '4px', alignItems: 'center' }}>
        <select
          aria-label={`Time ${index + 1} hour`}
          value={hour}
          onChange={(e) => handleTimeChange(index, `${e.target.value}:${minute}`)}
        >
          {HOUR_OPTIONS.map((h) => (
            <option key={h} value={h}>{h}</option>
          ))}
        </select>
        :
        <select
          aria-label={`Time ${index + 1} minute`}
          value={minute}
          onChange={(e) => handleTimeChange(index, `${hour}:${e.target.value}`)}
        >
          {MINUTE_OPTIONS.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </span>
    </label>
  );
})}

            <label>
              Start date
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => handleField('startDate', e.target.value)}
              />
            </label>

            <label>
              End date (optional)
              <input
                type="date"
                value={form.endDate}
                min={form.startDate}
                onChange={(e) => handleField('endDate', e.target.value)}
              />
            </label>
          </fieldset>

          <fieldset>
            <legend>Reminders</legend>
            <label>
              <input
                type="checkbox"
                checked={form.remindersEnabled}
                onChange={(e) =>
                  handleField('remindersEnabled', e.target.checked)
                }
              />
              Enable reminders
            </label>

            {form.remindersEnabled && (
              <label>
                Remind me
                <select
                  value={form.reminderOffset}
                  onChange={(e) =>
                    handleField(
                      'reminderOffset',
                      e.target.value as ReminderOffset
                    )
                  }
                >
                  {REMINDER_OFFSETS.map((offset) => (
                    <option key={offset} value={offset}>
                      {offset}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label>
              <input
                type="checkbox"
                checked={form.privateNotification}
                onChange={(e) =>
                  handleField('privateNotification', e.target.checked)
                }
              />
              Keep notification private
            </label>
          </fieldset>

          <fieldset>
            <legend>Notes</legend>
            <label>
              Notes (optional)
              <textarea
                value={form.notes}
                onChange={(e) => handleField('notes', e.target.value)}
              />
            </label>
          </fieldset>

          <fieldset>
  <legend>Medication stock</legend>

  <label
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      marginBottom: form.stockTrackingEnabled ? '18px' : '0',
    }}
  >
    <input
      type="checkbox"
      checked={form.stockTrackingEnabled}
      onChange={(e) =>
        setForm((current) => ({
          ...current,
          stockTrackingEnabled: e.target.checked,
        }))
      }
    />
    <span>Track stock for this medication</span>
  </label>

  {form.stockTrackingEnabled && (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
    >
      <label style={{ display: 'block' }}>
        <span
          style={{
            display: 'block',
            marginBottom: '7px',
            fontWeight: 600,
          }}
        >
          Current stock quantity
        </span>

        <input
          type="number"
          min="0"
          step="any"
          inputMode="decimal"
          value={form.stockQuantity}
          onChange={(e) => handleField('stockQuantity', e.target.value)}
          placeholder="For example, 14"
          style={{
            display: 'block',
            width: '100%',
            boxSizing: 'border-box',
            minHeight: '46px',
            padding: '11px 14px',
            border: '1px solid #d8cebf',
            borderRadius: '12px',
            backgroundColor: '#f7f2e8',
            color: '#493827',
            font: 'inherit',
          }}
        />

        <span
          style={{
            display: 'block',
            marginTop: '6px',
            color: '#74685d',
            fontSize: '13px',
            lineHeight: 1.4,
          }}
        >
          Enter how many you currently have.
        </span>
      </label>

      <label style={{ display: 'block' }}>
        <span
          style={{
            display: 'block',
            marginBottom: '7px',
            fontWeight: 600,
          }}
        >
          Stock unit
        </span>

        <select
          value={form.stockUnit}
          onChange={(e) =>
            handleField('stockUnit', e.target.value as StockUnit | '')
          }
          style={{
            display: 'block',
            width: '100%',
            boxSizing: 'border-box',
          }}
        >
          <option value="">Select a unit</option>

          {STOCK_UNITS.map((unit) => (
            <option key={unit} value={unit}>
              {unit}
            </option>
          ))}
        </select>
      </label>

      {form.stockUnit === 'Other' && (
        <label style={{ display: 'block' }}>
          <span
            style={{
              display: 'block',
              marginBottom: '7px',
              fontWeight: 600,
            }}
          >
            Custom stock unit
          </span>

          <input
            type="text"
            value={form.customStockUnit}
            onChange={(e) =>
              handleField('customStockUnit', e.target.value)
            }
            placeholder="Enter the stock unit"
            style={{
              display: 'block',
              width: '100%',
              boxSizing: 'border-box',
              minHeight: '46px',
              padding: '11px 14px',
              border: '1px solid #d8cebf',
              borderRadius: '12px',
              backgroundColor: '#f7f2e8',
              color: '#493827',
              font: 'inherit',
            }}
          />
        </label>
      )}

      <label style={{ display: 'block' }}>
        <span
          style={{
            display: 'block',
            marginBottom: '7px',
            fontWeight: 600,
          }}
        >
          Amount used per dose
        </span>

        <input
          type="number"
          min="0"
          step="any"
          inputMode="decimal"
          value={form.stockUsedPerDose}
          onChange={(e) =>
            handleField('stockUsedPerDose', e.target.value)
          }
          placeholder="For example, 2"
          style={{
            display: 'block',
            width: '100%',
            boxSizing: 'border-box',
            minHeight: '46px',
            padding: '11px 14px',
            border: '1px solid #d8cebf',
            borderRadius: '12px',
            backgroundColor: '#f7f2e8',
            color: '#493827',
            font: 'inherit',
          }}
        />

        <span
          style={{
            display: 'block',
            marginTop: '6px',
            color: '#74685d',
            fontSize: '13px',
            lineHeight: 1.4,
          }}
        >
          Enter how many are used each time you take this medication.
        </span>
      </label>

      <p
        style={{
          margin: '0',
          padding: '12px',
          borderRadius: '12px',
          backgroundColor: '#f8f3e9',
          color: '#65584c',
          fontSize: '14px',
          lineHeight: 1.5,
        }}
      >
        Stock will reduce when you mark a dose as taken. You’ll see a
        running-low warning when 10 or fewer units remain.
      </p>
    </div>
  )}
</fieldset>

          {errors.length > 0 && (
            <ul className="tracker__errors">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          )}

          <div className="tracker__form-actions">
            <button type="submit">
              {editingId ? 'Save changes' : 'Add a dose'}
            </button>
            {editingId && (
              <button type="button" onClick={handleCancelEdit}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {MEDICATION_STAGE_ORDER.map((stage) => {
  const stageEntries = entries.filter(
    (entry) => getMedicationStage(entry.name) === stage
  );

  if (stageEntries.length === 0) {
    return null;
  }

  return (
    <div key={stage} className="tracker__stage-group">
      <h3 className="tracker__stage-heading">{stage}</h3>
      <div className="tracker__list">
        {stageEntries.map((entry) => {
          const occursToday = doesEntryOccurOnDate(entry, todayDateString);
          const stockQuantity =
          entry.stockTrackingEnabled &&
          typeof entry.stockQuantity === 'number' &&
          Number.isFinite(entry.stockQuantity)
            ? Math.max(0, entry.stockQuantity)
            : null;
        
        const stockLevel =
          stockQuantity === null
            ? null
            : stockQuantity === 0
              ? 'out'
              : stockQuantity <= 10
                ? 'low'
                : 'available';
        
        const stockUnitLabel =
          entry.stockUnit === 'Other'
            ? entry.customStockUnit?.trim() || 'items'
            : entry.stockUnit || 'items';
          return (
            <article key={entry.id} className="tracker__card">
              <div
                className="tracker__card-header"
                style={{ display: 'flex', gap: '10px', alignItems: 'center' }}
              >
                <span className="tracker__route-icon">
                  {routeIcon(entry.route)}
                </span>
                <div>
                  <p className="tracker__card-name">{entry.name}</p>
                  <p className="tracker__dose">{entry.dose}</p>
                </div>
              </div>

              <div className="tracker__details">
                <p className="tracker__detail">
                  <span
                    className="tracker__detail-icon"
                    style={{ color: '#7d815d' }}
                    aria-hidden="true"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M17 2l4 4-4 4" />
                      <path d="M3 11V9a3 3 0 0 1 3-3h15" />
                      <path d="M7 22l-4-4 4-4" />
                      <path d="M21 13v2a3 3 0 0 1-3 3H3" />
                    </svg>
                  </span>

                  {entry.frequency}
                </p>

                <p className="tracker__detail">
                  <span
                    className="tracker__detail-icon"
                    style={{ color: '#9f6d47' }}
                    aria-hidden="true"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="12" r="8.5" />
                      <path d="M12 7.5V12l3 2" />
                    </svg>
                  </span>

                  {entry.times.map(formatTime).join(', ')}
                </p>

                <p className="tracker__detail">
                  <span
                    className="tracker__detail-icon"
                    style={{ color: '#7d815d' }}
                    aria-hidden="true"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
                      <path d="M8 3.5V7" />
                      <path d="M16 3.5V7" />
                      <path d="M3.5 9.5h17" />
                      <path d="M8 13h.01" />
                      <path d="M12 13h.01" />
                      <path d="M16 13h.01" />
                      <path d="M8 17h.01" />
                      <path d="M12 17h.01" />
                    </svg>
                  </span>

                  {formatDate(entry.startDate)}
                  {entry.endDate ? ` – ${formatDate(entry.endDate)}` : ''}
                </p>

                <p className="tracker__detail">
                  <span
                    className="tracker__detail-icon"
                    style={{ color: '#9f6d47' }}
                    aria-hidden="true"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                      <path d="M10 21h4" />
                    </svg>
                  </span>

                  {entry.remindersEnabled
                    ? `Reminder ${entry.reminderOffset.toLowerCase()}`
                    : 'Reminders off'}
                  {entry.privateNotification ? ' · Private' : ''}
                </p>
              </div>
              {stockQuantity !== null && stockLevel && (
                <div
                  role="status"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    alignSelf: 'flex-start',
                    marginTop: '10px',
                    padding: '6px 10px',
                    borderRadius: '999px',
                    border: `1px solid ${
                      stockLevel === 'out'
                        ? '#d9a5a0'
                        : stockLevel === 'low'
                          ? '#dfc28e'
                          : '#bdc9a8'
                    }`,
                    backgroundColor:
                      stockLevel === 'out'
                        ? '#f8e7e5'
                        : stockLevel === 'low'
                          ? '#fbf0dc'
                          : '#edf2e5',
                    color:
                      stockLevel === 'out'
                        ? '#9c3f3f'
                        : stockLevel === 'low'
                          ? '#98621f'
                          : '#5f713f',
                    fontSize: '13px',
                    fontWeight: 700,
                  }}
                >
                  {stockQuantity} {stockUnitLabel}
                  {stockLevel === 'out'
                    ? ' · Out of stock'
                    : stockLevel === 'low'
                      ? ' · Running low'
                      : ' · In stock'}
                </div>
              )}
              {entry.notes && <p className="tracker__notes">{entry.notes}</p>}

              {occursToday && (
                <div className="tracker__status" style={{ marginTop: '10px' }}>
                  <p style={{ fontWeight: 600, marginBottom: '6px' }}>
                    Today’s doses
                  </p>

                  <ul
                    style={{
                      listStyle: 'none',
                      padding: 0,
                      margin: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    {entry.times.map((time) => {
                      const key = `${entry.id}|${todayDateString}|${time}`;
                      const status = doseHistory[key]?.status ?? null;
                      const isTaken = status === 'taken';

                      return (
                        <li
                          key={key}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                          }}
                        >
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              flexWrap: 'wrap',
                            }}
                          >
                            <span>{formatTime(time)}</span>

                            {status === 'taken' ? (
                              <span
                                aria-label="Taken"
                                title="Taken"
                                style={{
                                  width: '18px',
                                  height: '18px',
                                  borderRadius: '50%',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  flexShrink: 0,
                                  backgroundColor: '#8f9b5d',
                                  color: '#33291f',
                                  fontSize: '12px',
                                  fontWeight: 800,
                                  lineHeight: 1,
                                }}
                              >
                                ✓
                              </span>
                            ) : status === 'skipped' ? (
                              <>
                                <span>· Skipped</span>
                                <span
                                  aria-label="Skipped"
                                  title="Skipped"
                                  style={{
                                    width: '18px',
                                    height: '18px',
                                    borderRadius: '50%',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    backgroundColor: '#e8d3c0',
                                    color: '#623d20',
                                    fontSize: '13px',
                                    fontWeight: 800,
                                    lineHeight: 1,
                                  }}
                                >
                                  −
                                </span>
                              </>
                            ) : (
                              <span>· Not yet</span>
                            )}
                          </span>

                          <span
                            style={{
                              display: 'grid',
                              gridTemplateColumns: '84px 44px',
                              alignItems: 'center',
                              columnGap: '10px',
                              flexShrink: 0,
                            }}
                          >
                            <button
                              type="button"
                              className="tracker__taken-button"
                              aria-pressed={isTaken}
                              onClick={() => setDoseStatus(key, 'taken')}
                              style={{
                                width: '84px',
                                backgroundColor: isTaken ? '#8f9b5d' : '#e8d3c0',
                                borderColor: isTaken ? '#7d815d' : '#d4b99f',
                                color: isTaken ? '#33291f' : '#623d20',
                                transition:
                                  'background-color 180ms ease, border-color 180ms ease, color 180ms ease',
                              }}
                            >
                              {isTaken ? 'Taken' : 'Take'}
                            </button>

                            {status ? (
                              <button
                                type="button"
                                className="tracker__text-button"
                                onClick={() => resetDoseStatus(key)}
                              >
                                Undo
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="tracker__text-button"
                                onClick={() => setDoseStatus(key, 'skipped')}
                              >
                                Skip
                              </button>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              <div className="tracker__card-actions">
                <button
                  type="button"
                  className="tracker__text-button"
                  onClick={() => handleEdit(entry)}
                >
                  Edit details
                </button>
                <button
                  type="button"
                  className="tracker__text-button"
                  onClick={() => handleRemove(entry.id)}
                >
                  Remove
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
})}

      <style>{`
  .tracker {
    max-width: 640px;
    margin: 0 auto;
    padding: 24px 18px 40px;
    font-family: "Nunito Sans", sans-serif;
    color: #443725;
  }

  .tracker__header {
    margin: 0 0 20px;
  }

  .tracker__eyebrow {
    text-transform: uppercase;
    letter-spacing: 0.16em;
    font-size: 0.72rem;
    font-weight: 700;
    color: #7d815d;
    margin: 0 0 8px;
  }

  .tracker__header h1 {
    font-family: "Lora", serif;
    font-size: 2rem;
    font-weight: 600;
    line-height: 1.15;
    color: #33291f;
    margin: 0 0 8px;
  }

  .tracker__intro {
    font-size: 1rem;
    line-height: 1.6;
    color: #766858;
    margin: 0 0 18px;
  }

  .tracker__header .tracker__add-button {
    width: 100%;
    padding: 14px 20px;
    border: none;
    border-radius: 999px;
    background: #6c7150;
    color: #fbf8f2;
    font: inherit;
    font-weight: 700;
    font-size: 1rem;
    cursor: pointer;
    box-shadow: 0 10px 22px -14px rgba(51, 41, 31, 0.6);
  }

  .tracker__empty {
    text-align: center;
    padding: 26px 22px 24px;
    margin-bottom: 14px;
    border-radius: 24px;
    background: rgba(255, 255, 255, 0.7);
    border: 1px solid rgba(125, 129, 93, 0.16);
    box-shadow: 0 8px 24px -18px rgba(51, 41, 31, 0.35);
  }

  .tracker__empty-art {
    width: 120px;
    height: 90px;
    display: block;
    margin: 0 auto 10px;
  }

  .tracker__empty h2 {
    font-family: "Lora", serif;
    font-size: 1.2rem;
    font-weight: 600;
    color: #33291f;
    margin: 0 0 6px;
  }

  .tracker__empty p {
    font-size: 0.95rem;
    line-height: 1.6;
    color: #766858;
    margin: 0 auto 16px;
    max-width: 320px;
  }

  .tracker__empty-button {
    padding: 11px 20px;
    border-radius: 999px;
    border: 1px solid rgba(125, 129, 93, 0.35);
    background: #fffdf9;
    color: #33291f;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }

  .tracker__today {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 20px 22px;
    margin-bottom: 14px;
    border-radius: 24px;
    background: linear-gradient(160deg, #eceee0 0%, #fffdf9 100%);
    border: 1px solid rgba(125, 129, 93, 0.16);
    box-shadow: 0 8px 24px -18px rgba(51, 41, 31, 0.35);
  }

  .tracker__today-text {
    flex: 1;
    min-width: 0;
  }

  .tracker__today-label {
    margin: 0 0 4px;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: #7d815d;
  }

  .tracker__today-main {
    margin: 0 0 2px;
    font-family: "Lora", serif;
    font-size: 1.3rem;
    font-weight: 600;
    color: #33291f;
  }

  .tracker__today-sub {
    margin: 0;
    font-size: 0.92rem;
    color: #766858;
  }

  .tracker__ring {
    flex: 0 0 64px;
    width: 64px;
    height: 64px;
  }

  .tracker__reminder-note {
    margin: 0 4px 22px;
    font-size: 0.8rem;
    line-height: 1.5;
    color: #a09382;
  }

  .tracker__form {
    background: #ffffff;
    border: 1px solid #dfe1d2;
    border-radius: 16px;
    padding: 20px;
    margin-bottom: 28px;
  }

  .tracker__form fieldset {
    border: none;
    padding: 0;
    margin: 0 0 20px;
  }

  .tracker__form fieldset:last-of-type {
    margin-bottom: 0;
  }

  .tracker__form legend {
    font-family: "Lora", serif;
    font-weight: 600;
    color: #623d20;
    font-size: 1rem;
    margin-bottom: 10px;
    padding: 0;
  }

  .tracker__form label {
    display: block;
    font-size: 0.9rem;
    font-weight: 600;
    color: #443725;
    margin-bottom: 14px;
  }

  .tracker__form label:last-child {
    margin-bottom: 0;
  }

  .tracker__form input[type="text"],
  .tracker__form input[type="date"],
  .tracker__form input[type="time"],
  .tracker__form select,
  .tracker__form textarea {
    display: block;
    width: 100%;
    margin-top: 6px;
    padding: 10px 12px;
    font-size: 0.95rem;
    font-family: inherit;
    color: #443725;
    background: #f3efe5;
    border: 1px solid #dfe1d2;
    border-radius: 10px;
    box-sizing: border-box;
  }

  .tracker__form textarea {
    min-height: 80px;
    resize: vertical;
  }

  .tracker__form input:focus,
  .tracker__form select:focus,
  .tracker__form textarea:focus {
    outline: none;
    border-color: #8f9b5d;
    box-shadow: 0 0 0 3px rgba(143, 155, 93, 0.25);
  }

  .tracker__form label input[type="checkbox"] {
    width: auto;
    margin: 0 8px 0 0;
    vertical-align: middle;
  }

  .tracker__errors {
    background: #e8d3c0;
    border-radius: 10px;
    padding: 14px 16px;
    margin: 0 0 18px;
    color: #623d20;
    font-size: 0.88rem;
    list-style: disc;
    padding-left: 32px;
  }

  .tracker__form-actions {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
  }

  .tracker__form-actions button[type="submit"] {
    background: #8f9b5d;
    color: #f3efe5;
    border: none;
    border-radius: 999px;
    padding: 10px 22px;
    font-weight: 600;
    font-size: 0.9rem;
    cursor: pointer;
  }

  .tracker__form-actions button[type="submit"]:hover {
    background: #7d815d;
  }

  .tracker__form-actions button[type="button"] {
    background: transparent;
    color: #766858;
    border: 1px solid #dfe1d2;
    border-radius: 999px;
    padding: 10px 22px;
    font-weight: 600;
    font-size: 0.9rem;
    cursor: pointer;
  }

  .tracker__list {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .tracker__stage-group {
    margin-bottom: 24px;
  }

  .tracker__stage-group:last-child {
    margin-bottom: 0;
  }

  .tracker__stage-heading {
    font-family: "Lora", serif;
    font-weight: 700;
    font-size: 1.1rem;
    color: #623d20;
    margin: 0 0 12px;
    padding-bottom: 6px;
    border-bottom: 1px solid #dfe1d2;
  }
  .tracker__card {
    background: #ffffff;
    border: 1px solid #dfe1d2;
    border-radius: 16px;
    padding: 18px;
  }

  .tracker__card-header {
    margin-bottom: 4px;
  }

  .tracker__route-icon {
    font-size: 1.4rem;
    background: #dfe1d2;
    border-radius: 50%;
    width: 42px;
    height: 42px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .tracker__card-name {
    font-family: "Lora", serif;
    font-weight: 700;
    font-size: 1.05rem;
    color: #623d20;
    margin: 0;
  }

  .tracker__dose {
    font-size: 0.85rem;
    color: #766858;
    margin: 2px 0 0;
  }

  .tracker__details {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 14px 0;
  }

  .tracker__detail {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.85rem;
    color: #766858;
    margin: 0;
  }

  .tracker__detail-icon {
    flex-shrink: 0;
  }

  .tracker__notes {
    background: #e8d3c0;
    color: #623d20;
    border-radius: 10px;
    padding: 10px 14px;
    font-size: 0.85rem;
    font-style: italic;
    margin: 0 0 14px;
  }

  .tracker__status {
    border-top: 1px solid #dfe1d2;
    padding-top: 12px;
    margin-top: 12px;
    font-size: 0.85rem;
    color: #766858;
  }

  .tracker__card-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 14px;
  }

  .tracker__taken-button {
    background: #8f9b5d;
    color: #f3efe5;
    border: none;
    border-radius: 999px;
    padding: 8px 16px;
    font-size: 0.82rem;
    font-weight: 600;
    cursor: pointer;
  }

  .tracker__taken-button:hover {
    background: #7d815d;
  }

  .tracker__text-button {
    background: transparent;
    border: none;
    color: #766858;
    font-size: 0.82rem;
    font-weight: 600;
    text-decoration: underline;
    cursor: pointer;
    padding: 8px 4px;
  }

  .tracker__text-button:hover {
    color: #33291f;
  }

  @media (min-width: 620px) {
    .tracker__details {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px 16px;
    }

    .tracker__list {
      display: grid;
      grid-template-columns: 1fr 1fr;
    }
  }
`}</style>
    </main>
  );
}

export default MedicationTracker;
