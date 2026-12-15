import { Icon } from "./Icon";
import { useFocusItem } from '../lib/focusItem';
import { openPlanSheet, usePlan, viewOnly } from '../lib/plan';
import { TrialEndedBar } from './Plan';
import type React from 'react';
import { Fragment } from 'react';
import { DateField, TimeField } from './Pickers';
import MedPhotos from './MedPhotos';
import { InjectionSitePicker, quickName } from './InjectionMap';
import InjectionHelper from './InjectionHelper';
import { createPortal } from 'react-dom';
import { logInjectionSite } from '../lib/injectionSites';
import { useRemembered } from './CollapsibleCard';
import { useContacts } from './ClinicContacts';
import { isPartnerMode, useSync } from '../lib/sync';
import { SITES_EVENT, loadSiteLog, type SiteLogEntry } from '../lib/injectionSites';
import { useJourney } from '../lib/journey';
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
  /** Who ticked it, when the phones are linked. */
  by?: { id: string; name: string };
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
  'Injection into muscle',
  'Orally',
  'Vaginally',
  'Rectally',
  'Nasal spray',
  'Skin patch',
  'Skin gel',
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

// ---------- Medication catalogue (UK) ----------
// One list holds each medicine's name, UK brand names, treatment stage, usual
// doses and routes, so names and stage groups can't drift apart.

type MedicationStage =
  | 'Cycle preparation'
  | 'Down-regulation and ovulation prevention'
  | 'Ovarian stimulation'
  | 'Trigger injection'
  | 'Frozen embryo transfer preparation'
  | 'Luteal and progesterone support'
  | 'Clinic-prescribed additional medication'
  | 'Vitamins and supplements'
  | 'Other medication';

const MEDICATION_STAGE_ORDER: MedicationStage[] = [
  'Cycle preparation',
  'Down-regulation and ovulation prevention',
  'Ovarian stimulation',
  'Trigger injection',
  'Frozen embryo transfer preparation',
  'Luteal and progesterone support',
  'Clinic-prescribed additional medication',
  'Vitamins and supplements',
  'Other medication',
];

interface CatalogItem {
  /** Saved name, e.g. "Follitropin alfa (Gonal-f)". */
  name: string;
  stage: MedicationStage;
  doses: string[];
  routes: string[];
  /** Short extra note shown in the list. */
  note?: string;
  clinicOnly?: boolean;
  /** Usually stored in the fridge before opening. */
  fridge?: boolean;
  /** Other spellings people (or older versions of the app) may have saved. */
  aliases?: string[];
}

const AS_DIRECTED = 'As directed by my clinic';
const PUMPS = ['1 pump', '2 pumps', '3 pumps', '4 pumps', AS_DIRECTED];

const MEDICATION_CATALOG: CatalogItem[] = [
  // Cycle preparation
  { name: 'Combined oral contraceptive pill (e.g. Microgynon, Rigevidon)', stage: 'Cycle preparation', doses: [AS_DIRECTED], routes: ['Orally'], aliases: ['Combined oral contraceptive pill'] },
  { name: 'Norethisterone (Primolut N)', stage: 'Cycle preparation', doses: ['5 mg', '10 mg', '15 mg'], routes: ['Orally'], note: 'used to time a period' },
  { name: 'Medroxyprogesterone (Provera)', stage: 'Cycle preparation', doses: ['5 mg', '10 mg'], routes: ['Orally'], note: 'used to bring on a period' },

  // Down-regulation and stopping early ovulation
  { name: 'Cetrorelix (Cetrotide)', fridge: true, stage: 'Down-regulation and ovulation prevention', doses: ['0.25 mg'], routes: ['Injection'], aliases: ['Cetrorelix'] },
  { name: 'Ganirelix (Fyremadel, Orgalutran)', stage: 'Down-regulation and ovulation prevention', doses: ['0.25 mg'], routes: ['Injection'], aliases: ['Ganirelix'] },
  { name: 'Buserelin (Suprecur, Suprefact)', stage: 'Down-regulation and ovulation prevention', doses: ['0.2 mg', '0.5 mg', 'Clinic-prescribed number of sprays', 'Clinic-prescribed number of units'], routes: ['Injection', 'Nasal spray'], note: 'also used as a trigger', aliases: ['Buserelin'] },
  { name: 'Nafarelin (Synarel)', stage: 'Down-regulation and ovulation prevention', doses: ['200 micrograms', '400 micrograms'], routes: ['Nasal spray'], aliases: ['Nafarelin'] },
  { name: 'Triptorelin (Decapeptyl, Gonapeptyl)', stage: 'Down-regulation and ovulation prevention', doses: ['0.1 mg', '0.2 mg', '3 mg', '3.75 mg'], routes: ['Injection'], note: 'also used as a trigger', aliases: ['Triptorelin'] },
  { name: 'Leuprorelin (Prostap)', stage: 'Down-regulation and ovulation prevention', doses: ['0.5 mg', '1 mg', '3.75 mg', 'Clinic-prescribed number of units'], routes: ['Injection'], aliases: ['Leuprolide / Leuprorelin'] },

  // Ovarian stimulation
  { name: 'Follitropin alfa (Gonal-f)', fridge: true, stage: 'Ovarian stimulation', doses: IU_SERIES, routes: ['Injection'], aliases: ['Follitropin alfa (Gonal - F)', 'Follitropin alfa', 'Gonal-F'] },
  { name: 'Follitropin alfa (Ovaleap, Bemfola)', fridge: true, stage: 'Ovarian stimulation', doses: IU_SERIES, routes: ['Injection'] },
  { name: 'Follitropin beta (Puregon)', fridge: true, stage: 'Ovarian stimulation', doses: IU_SERIES, routes: ['Injection'], aliases: ['Follitropin beta'] },
  { name: 'Follitropin delta (Rekovelle)', fridge: true, stage: 'Ovarian stimulation', doses: ['3 micrograms', '6 micrograms', '9 micrograms', '12 micrograms', '15 micrograms'], routes: ['Injection'], aliases: ['Follitropin delta'] },
  { name: 'Menotropin (Menopur, Meriofert)', stage: 'Ovarian stimulation', doses: IU_SERIES, routes: ['Injection'], aliases: ['Menotropins hMG (Menopur)', 'Menotropins (hMG)', 'Menopur'] },
  { name: 'Urofollitropin (Fostimon)', stage: 'Ovarian stimulation', doses: IU_SERIES, routes: ['Injection'], aliases: ['Urofollitropin (FSH)'] },
  { name: 'Lutropin alfa (Luveris)', stage: 'Ovarian stimulation', doses: ['75 IU', '150 IU'], routes: ['Injection'] },
  { name: 'Follitropin alfa + lutropin alfa (Pergoveris)', fridge: true, stage: 'Ovarian stimulation', doses: ['150 IU / 75 IU', '300 IU / 150 IU', '450 IU / 225 IU', '900 IU / 450 IU'], routes: ['Injection'] },
  { name: 'Corifollitropin alfa (Elonva)', fridge: true, stage: 'Ovarian stimulation', doses: ['100 micrograms', '150 micrograms'], routes: ['Injection'], aliases: ['Corifollitropin alfa'] },
  { name: 'Letrozole (Femara)', stage: 'Ovarian stimulation', doses: ['2.5 mg', '5 mg', '7.5 mg'], routes: ['Orally'], aliases: ['Letrozole'] },
  { name: 'Clomifene (Clomid)', stage: 'Ovarian stimulation', doses: ['50 mg', '100 mg', '150 mg'], routes: ['Orally'], aliases: ['Clomifene citrate', 'Clomifene citrate (Clomid)'] },

  // Trigger
  { name: 'Choriogonadotropin alfa (Ovitrelle)', fridge: true, stage: 'Trigger injection', doses: ['250 micrograms'], routes: ['Injection'], aliases: ['Choriogonadotropin alfa'] },
  { name: 'hCG (Pregnyl, Gonasi)', stage: 'Trigger injection', doses: ['1,500 IU', '5,000 IU', '10,000 IU'], routes: ['Injection', 'Injection into muscle'], note: 'also used for luteal support', aliases: ['Chorionic gonadotropin (hCG)'] },

  // Frozen embryo transfer preparation (oestrogen)
  { name: 'Estradiol valerate (Progynova)', stage: 'Frozen embryo transfer preparation', doses: ['1 mg', '2 mg', '4 mg', '6 mg', '8 mg'], routes: ['Orally', 'Vaginally'], aliases: ['Progynova'] },
  { name: 'Estradiol tablets (Elleste Solo, Zumenon)', stage: 'Frozen embryo transfer preparation', doses: ['1 mg', '2 mg', '4 mg', '6 mg'], routes: ['Orally', 'Vaginally'], aliases: ['Estradiol'] },
  { name: 'Estradiol patches (Evorel, Estradot)', stage: 'Frozen embryo transfer preparation', doses: ['25 micrograms', '50 micrograms', '75 micrograms', '100 micrograms'], routes: ['Skin patch'] },
  { name: 'Estradiol gel (Oestrogel, Sandrena)', stage: 'Frozen embryo transfer preparation', doses: PUMPS, routes: ['Skin gel'] },

  // Luteal and progesterone support
  { name: 'Progesterone pessaries (Cyclogest)', stage: 'Luteal and progesterone support', doses: ['200 mg', '400 mg'], routes: ['Vaginally', 'Rectally'], aliases: ['Cyclogest'] },
  { name: 'Progesterone capsules (Utrogestan)', stage: 'Luteal and progesterone support', doses: ['100 mg', '200 mg', '300 mg', '400 mg'], routes: ['Vaginally', 'Orally'], aliases: ['Utrogestan'] },
  { name: 'Progesterone gel (Crinone)', stage: 'Luteal and progesterone support', doses: ['90 mg (one applicator)'], routes: ['Vaginally'], aliases: ['Crinone'] },
  { name: 'Progesterone vaginal tablets (Lubion, Endometrin)', stage: 'Luteal and progesterone support', doses: ['100 mg'], routes: ['Vaginally'] },
  { name: 'Progesterone injection (Lubion)', stage: 'Luteal and progesterone support', doses: ['25 mg'], routes: ['Injection'] },
  { name: 'Progesterone in oil (Gestone)', stage: 'Luteal and progesterone support', doses: ['25 mg', '50 mg', '100 mg'], routes: ['Injection into muscle'], aliases: ['Gestone'] },
  { name: 'Progesterone (other)', stage: 'Luteal and progesterone support', doses: ['25 mg', '50 mg', '90 mg', '100 mg', '200 mg', '400 mg', '600 mg', '800 mg'], routes: ['Injection', 'Orally', 'Rectally', 'Vaginally'], aliases: ['Progesterone'] },
  { name: 'Dydrogesterone (Duphaston)', stage: 'Luteal and progesterone support', doses: ['10 mg', '20 mg', '30 mg'], routes: ['Orally'], aliases: ['Dydrogesterone'] },

  // Extra medicines some clinics prescribe
  { name: 'Low-dose aspirin', stage: 'Clinic-prescribed additional medication', doses: ['75 mg', '150 mg'], routes: ['Orally'], clinicOnly: true },
  { name: 'Enoxaparin (Clexane, Inhixa)', stage: 'Clinic-prescribed additional medication', doses: ['20 mg', '40 mg', '60 mg', '80 mg'], routes: ['Injection'], clinicOnly: true, aliases: ['Clexane'] },
  { name: 'Tinzaparin (Innohep)', stage: 'Clinic-prescribed additional medication', doses: ['3,500 units', '4,500 units', AS_DIRECTED], routes: ['Injection'], clinicOnly: true },
  { name: 'Dalteparin (Fragmin)', stage: 'Clinic-prescribed additional medication', doses: ['2,500 units', '5,000 units', AS_DIRECTED], routes: ['Injection'], clinicOnly: true },
  { name: 'Prednisolone', stage: 'Clinic-prescribed additional medication', doses: ['5 mg', '10 mg', '20 mg', '25 mg'], routes: ['Orally'], clinicOnly: true },
  { name: 'Dexamethasone', stage: 'Clinic-prescribed additional medication', doses: ['0.5 mg', '1 mg'], routes: ['Orally'], clinicOnly: true },
  { name: 'Cabergoline (Dostinex)', stage: 'Clinic-prescribed additional medication', doses: ['0.25 mg', '0.5 mg'], routes: ['Orally', 'Vaginally'], clinicOnly: true, note: 'to lower the risk of OHSS', aliases: ['Cabergoline'] },
  { name: 'Metformin', stage: 'Clinic-prescribed additional medication', doses: ['500 mg', '850 mg', '1,000 mg'], routes: ['Orally'], clinicOnly: true },
  { name: 'Doxycycline', stage: 'Clinic-prescribed additional medication', doses: ['100 mg'], routes: ['Orally'], clinicOnly: true, note: 'antibiotic' },
  { name: 'Azithromycin', stage: 'Clinic-prescribed additional medication', doses: ['250 mg', '500 mg', '1 g'], routes: ['Orally'], clinicOnly: true, note: 'antibiotic' },
  { name: 'Levothyroxine', stage: 'Clinic-prescribed additional medication', doses: ['25 micrograms', '50 micrograms', '75 micrograms', '100 micrograms', '125 micrograms'], routes: ['Orally'] },

  // Vitamins and supplements
  { name: 'Folic acid', stage: 'Vitamins and supplements', doses: ['400 micrograms', '5 mg'], routes: ['Orally'] },
  { name: 'Vitamin D', stage: 'Vitamins and supplements', doses: ['10 micrograms (400 IU)', '25 micrograms (1,000 IU)', '50 micrograms (2,000 IU)'], routes: ['Orally'] },
  { name: 'Pregnancy multivitamin', stage: 'Vitamins and supplements', doses: ['1 tablet', '2 tablets'], routes: ['Orally'], aliases: ['Pregnancy multivitamin (e.g. Pregnacare)', 'Pregnacare'] },
  { name: 'Omega-3 / fish oil', stage: 'Vitamins and supplements', doses: ['1 capsule', '2 capsules'], routes: ['Orally'] },
  { name: 'Coenzyme Q10', stage: 'Vitamins and supplements', doses: ['100 mg', '200 mg', '300 mg', '600 mg'], routes: ['Orally'] },
  { name: 'Inositol', stage: 'Vitamins and supplements', doses: ['2 g', '4 g'], routes: ['Orally'] },
];

const OTHER_MEDICATION = 'Other medication…';

const MEDICATION_OPTIONS: MedicationOption[] = [
  ...MEDICATION_CATALOG.map(({ name, doses, routes }) => ({ name, doses, routes })),
  { name: OTHER_MEDICATION, doses: [], routes: ALL_ROUTES },
];

const normaliseName = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Finds the catalogue entry for a saved name, including older spellings. */
function findCatalogItem(name: string): CatalogItem | undefined {
  const key = normaliseName(name);
  if (!key) return undefined;
  return MEDICATION_CATALOG.find(
    (item) => normaliseName(item.name) === key || (item.aliases ?? []).some((alias) => normaliseName(alias) === key),
  );
}

function needsFridge(name: string): boolean {
  return findCatalogItem(name)?.fridge === true;
}

function getMedicationStage(name: string): MedicationStage {
  return findCatalogItem(name)?.stage ?? 'Other medication';
}

// Groups MEDICATION_OPTIONS by journey stage, keeping their order.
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
  const item = findCatalogItem(option.name);
  if (!item) return option.name;
  const note = item.note ? ` — ${item.note}` : '';
  const clinic = item.clinicOnly ? ' (only if prescribed)' : '';
  return `${item.name}${note}${clinic}`;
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
          ...(v.by && typeof v.by === 'object' && typeof (v.by as { id?: unknown }).id === 'string'
            ? { by: v.by as { id: string; name: string } }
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

type MedicationForm = 'injection' | 'tablet' | 'capsule' | 'pessary' | 'patch' | 'spray' | 'gel';

/** Works out what kind of medicine it is, for its icon. */
function medicationForm(entry: { name: string; route: string; stockUnit?: string }): MedicationForm {
  const route = entry.route.toLowerCase();
  const name = entry.name.toLowerCase();
  if (route.includes('inject')) return 'injection';
  if (route.includes('nasal')) return 'spray';
  if (route.includes('patch')) return 'patch';
  if (route.includes('gel') || name.includes(' gel')) return 'gel';
  if (route.includes('vagin') || route.includes('rect')) return 'pessary';
  if (entry.stockUnit === 'Capsules' || /capsule|omega|fish oil|coenzyme/.test(name)) return 'capsule';
  return 'tablet';
}

const FORM_STYLE: Record<MedicationForm, { bg: string; fg: string; label: string }> = {
  injection: { bg: '#f6e6e2', fg: '#a65d68', label: 'Injection' },
  tablet: { bg: '#eef0e3', fg: '#5f6447', label: 'Tablet' },
  capsule: { bg: '#f5ebdd', fg: '#9f6d47', label: 'Capsule' },
  pessary: { bg: '#efe8f2', fg: '#7a6688', label: 'Pessary' },
  patch: { bg: '#e6eef0', fg: '#4f6f7c', label: 'Patch' },
  spray: { bg: '#e6eef0', fg: '#4f6f7c', label: 'Nasal spray' },
  gel: { bg: '#f1ece2', fg: '#7d6a52', label: 'Gel' },
};

/** Icon for the kind of medicine: injection, tablet, capsule, pessary, patch, spray or gel. */
function MedicationIcon({ form }: { form: MedicationForm }) {
  const common = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (form) {
    case 'injection':
      return (
        <svg {...common}>
          <path d="M18 2l4 4" /><path d="M20 4l-4.5 4.5" /><path d="M14.5 6.5l3 3-9 9-3.5.5.5-3.5z" /><path d="M11 10l3 3" /><path d="M8.5 12.5l1.5 1.5" /><path d="M5 19l-3 3" />
        </svg>
      );
    case 'tablet':
      return (
        <svg {...common}>
          <ellipse cx="12" cy="12" rx="8.5" ry="6" transform="rotate(-30 12 12)" />
          <path d="M9.8 16.2l4.4-8.4" />
        </svg>
      );
    case 'capsule':
      return (
        <svg {...common}>
          <rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-35 12 12)" />
          <path d="M9.7 8.7l4.6 6.6" />
          <path d="M14.6 15.4l3-2.1a4 4 0 0 0-4.6-6.6l-1.2.8z" fill="currentColor" stroke="none" opacity="0.35" />
        </svg>
      );
    case 'pessary':
      return (
        <svg {...common}>
          <rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-35 12 12)" />
          <path d="M8.2 14.6a2.6 2.6 0 0 1-.1-3.3" opacity="0.55" />
        </svg>
      );
    case 'patch':
      return (
        <svg {...common}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" /><rect x="8" y="8" width="8" height="8" rx="2" />
          <path d="M6 6h.01M18 6h.01M6 18h.01M18 18h.01" />
        </svg>
      );
    case 'spray':
      return (
        <svg {...common}>
          <rect x="8" y="10" width="8" height="12" rx="2.5" /><path d="M10 10V7h4v3" /><path d="M11 7V3h2v4" /><path d="M16.5 3.5l2-1M17 5.5h2.5M16.5 7.5l2 1" />
        </svg>
      );
    case 'gel':
      return (
        <svg {...common}>
          <path d="M8 9h8v11a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z" /><path d="M10 9V6h4v3" /><path d="M12 6V3h4" /><path d="M10.5 14h3" />
        </svg>
      );
  }
}

/** "8am", "2:30pm" */
function formatTime(time: string): string {
  const [hoursStr, minutesStr] = time.split(':');
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;
  const period = hours >= 12 ? 'pm' : 'am';
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  return minutes === 0 ? `${displayHour}${period}` : `${displayHour}:${`${minutes}`.padStart(2, '0')}${period}`;
}

/** "26 Nov", or "26 Nov 2027" when not this year. */
function shiftDate(dateString: string, days: number): string {
  const d = parseLocalDateString(dateString) ?? new Date();
  d.setDate(d.getDate() + days);
  return getLocalDateString(d);
}

/**
 * When a tracked medicine will run out, if that's before its course ends (or within
 * three weeks for an ongoing one). Counts today's doses that haven't been ticked yet.
 */
function runOutDate(entry: MedicationEntry, today: string, history: DoseHistoryMap): string | null {
  if (!entry.stockTrackingEnabled) return null;
  const per = entry.stockUsedPerDose;
  let left = entry.stockQuantity;
  if (typeof per !== 'number' || !(per > 0) || typeof left !== 'number' || !Number.isFinite(left)) return null;
  const last = entry.endDate || shiftDate(today, 21);
  for (let day = today, n = 0; day <= last && n < 400; day = shiftDate(day, 1), n++) {
    if (!doesEntryOccurOnDate(entry, day)) continue;
    for (const t of entry.times) {
      if (day === today && history[`${entry.id}|${day}|${t}`]) continue;
      if (left < per) return day;
      left -= per;
    }
  }
  return null;
}

function formatDate(dateString: string): string {
  const date = parseLocalDateString(dateString);
  if (!date) return dateString;
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' as const } : {}),
  });
}

/** Brand name as the title when there is one, e.g. "Cyclogest" / "Progesterone pessaries". */
function splitMedicationName(name: string): { title: string; subtitle: string } {
  const match = /^(.*?)\s*\((.+)\)\s*$/.exec(name.trim());
  if (!match || /^e\.g\./i.test(match[2])) return { title: name.trim(), subtitle: '' };
  return { title: match[2].split(',')[0].trim(), subtitle: match[1].trim() };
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

function MedicationTracker({
  triggerSlot,
  remindersSlot,
  extrasSlot,
  onLogSideEffects,
  onOpenInjectionTips,
}: {
  triggerSlot?: React.ReactNode;
  remindersSlot?: React.ReactNode;
  extrasSlot?: React.ReactNode;
  /** Opens today's daily log at the side effects. */
  onLogSideEffects?: () => void;
  onOpenInjectionTips?: () => void;
} = {}) {
  const journey = useJourney();
  const viewOnlyPlan = viewOnly(usePlan());
  const surrogateOwn = journey.surrogateOwn.charAt(0).toUpperCase() + journey.surrogateOwn.slice(1);
  const [siteLog, setSiteLog] = useState<SiteLogEntry[]>(loadSiteLog);
  const [askSiteFor, setAskSiteFor] = useState<string | null>(null);
  const [helperFor, setHelperFor] = useState<string | null>(null);
  const [missedHelp, setMissedHelp] = useState<string | null>(null);
  const clinicPhone = useContacts()[0] ?? null;
  const sync = useSync();
  const linked = isPartnerMode(sync) || sync.partners.some((l) => l.status === 'accepted');
  const myId = sync.session?.user.id ?? null;
  const [showPast, setShowPast] = useRemembered('ui-med-past-open', false);
  useFocusItem('medication', () => setShowPast(true));
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  useEffect(() => {
    const refresh = () => setSiteLog(loadSiteLog());
    window.addEventListener(SITES_EVENT, refresh);
    return () => window.removeEventListener(SITES_EVENT, refresh);
  }, []);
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

  const nowTime = `${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`;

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
          ...(sync.session ? { by: { id: sync.session.user.id, name: sync.myName || 'Someone' } } : {}),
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
    if (viewOnlyPlan) {
      openPlanSheet();
      return;
    }
    const catalogName = findCatalogItem(entry.name)?.name;
    const option = MEDICATION_OPTIONS.find((item) => item.name === catalogName);
    const isKnown = Boolean(option);
    const doseIsKnown = isKnown && option!.doses.includes(entry.dose);

    setForm({
      medicationChoice: isKnown ? option!.name : OTHER_MEDICATION,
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
  
  /** Removes straight away (the card asks "Yes, remove" first). */
  function removeEntry(id: string) {
    setEntries((previousEntries) => previousEntries.filter((entry) => entry.id !== id));
    if (editingId === id) {
      setForm(createDefaultForm());
      setEditingId(null);
      setErrors([]);
      setIsFormOpen(false);
    }
  }

  return (
    <div className="tracker">
      <header className="tracker__header">
        <div className="tracker__title-row">
          <div>
            <p className="tracker__eyebrow">{journey.surrogacy ? `${surrogateOwn} routine` : 'Your routine'}</p>
            <h1>Medication</h1>
          </div>
          {(entries.length > 0 || isFormOpen) && (
            <button
              type="button"
              className="tracker__add-button"
              onClick={() => (viewOnlyPlan ? openPlanSheet() : setIsFormOpen((open) => !open))}
              aria-expanded={isFormOpen}
            >
              {isFormOpen ? 'Close' : '+ Add'}
            </button>
          )}
        </div>
        <p className="tracker__intro">
          {journey.surrogacy
            ? `Keep track of ${journey.surrogateOwn} medication, if you're helping with doses and reminders.`
            : 'Every dose, time and reminder in one calm place.'}
        </p>
      </header>

      <TrialEndedBar what="medication" />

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
            onClick={() => (viewOnlyPlan ? openPlanSheet() : setIsFormOpen(true))}
          >
            Add your first medication
          </button>
        </section>
      ) : entries.length > 0 ? (
        <section className="med-today" aria-labelledby="med-today-title">
          {(() => {
            const taken = todayDoses.length - remainingTodayCount;
            const next = todayDoses.find(({ key }) => !doseHistory[key]?.status);
            const nextName = next ? splitMedicationName(next.entry.name).title : '';
            const minsUntil = next ? (() => {
              const [h, m] = next.time.split(':').map(Number);
              const d = new Date();
              return h * 60 + m - (d.getHours() * 60 + d.getMinutes());
            })() : 0;
            const untilText = minsUntil > 60
              ? `in ${Math.floor(minsUntil / 60)} hr${Math.floor(minsUntil / 60) === 1 ? '' : 's'}${minsUntil % 60 ? ` ${minsUntil % 60} min` : ''}`
              : minsUntil > 0
                ? `in ${minsUntil} min`
                : minsUntil > -30
                  ? 'due now'
                  : 'overdue';
            const pct = todayDoses.length ? taken / todayDoses.length : 0;
            const C = 2 * Math.PI * 30;
            return (
              <div className="med-hero">
                <div className="med-hero__text">
                  <p className="med-hero__eyebrow" id="med-today-title">
                    Today · {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
                  </p>
                  {todayDoses.length === 0 ? (
                    <>
                      <p className="med-hero__big">Nothing due today</p>
                      <p className="med-hero__sub">Enjoy a little breathing space.</p>
                    </>
                  ) : !next ? (
                    <>
                      <p className="med-hero__big">All done for today</p>
                      <p className="med-hero__sub">Every dose ticked off. Well done.</p>
                    </>
                  ) : (
                    <>
                      <p className="med-hero__label">Next up</p>
                      <p className="med-hero__big">{nextName}</p>
                      <p className="med-hero__sub">
                        {[next.entry.dose, formatTime(next.time)].filter(Boolean).join(' at ')} · <span className={minsUntil <= -30 ? 'med-hero__late' : ''}>{untilText}</span>
                      </p>
                    </>
                  )}
                </div>
                {todayDoses.length > 0 && (
                  <svg className="med-hero__ring" viewBox="0 0 72 72" role="img" aria-label={`${taken} of ${todayDoses.length} doses taken`}>
                    <circle cx="36" cy="36" r="30" fill="none" stroke="#eceadb" strokeWidth="5" />
                    {taken > 0 && (
                      <circle cx="36" cy="36" r="30" fill="none" stroke="url(#medGold)" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${C * pct} ${C}`} transform="rotate(-90 36 36)" />
                    )}
                    <defs>
                      <linearGradient id="medGold" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#a9b285" />
                        <stop offset="1" stopColor="#5f6a3c" />
                      </linearGradient>
                    </defs>
                    <text x="36" y="35" textAnchor="middle" fontSize="17" fontWeight="700" fill="#33291f" fontFamily="DM Serif Text, Georgia, serif">{taken}/{todayDoses.length}</text>
                    <text x="36" y="48" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#8a7a68" letterSpacing="1">TAKEN</text>
                  </svg>
                )}
              </div>
            );
          })()}

          {(() => {
            const days = Array.from({ length: 7 }, (_, i) => shiftDate(todayDateString, i - 7)).map((day) => {
              let due = 0;
              let done = 0;
              entries.forEach((e) => {
                if (!doesEntryOccurOnDate(e, day)) return;
                e.times.forEach((t) => {
                  due++;
                  if (doseHistory[`${e.id}|${day}|${t}`]?.status === 'taken') done++;
                });
              });
              return { day, due, done };
            });
            if (!days.some((d) => d.due)) return null;
            const full = days.filter((d) => d.due && d.done === d.due).length;
            const counted = days.filter((d) => d.due).length;
            return (
              <div className="med-week" aria-label={`Last 7 days: everything ticked on ${full} of ${counted} days`}>
                <span className="med-week__label">Last 7 days</span>
                <span className="med-week__dots" aria-hidden="true">
                  {days.map((d) => {
                    const state = !d.due ? 'none' : d.done === d.due ? 'all' : d.done > 0 ? 'some' : 'missed';
                    const wd = (parseLocalDateString(d.day) ?? new Date()).toLocaleDateString('en-GB', { weekday: 'narrow' });
                    return (
                      <span key={d.day} className="med-week__day" title={`${formatDate(d.day)}: ${d.due ? `${d.done} of ${d.due} ticked` : 'nothing due'}`}>
                        <span className={`med-week__dot is-${state}`} />
                        <span className="med-week__wd">{wd}</span>
                      </span>
                    );
                  })}
                </span>
              </div>
            );
          })()}

          {todayDoses.length > 0 && (
            <ol className="med-tl">
              {todayDoses.map(({ key, entry, time }, i) => {
                const status = doseHistory[key]?.status ?? null;
                const form = medicationForm(entry);
                const look = FORM_STYLE[form];
                const { title } = splitMedicationName(entry.name);
                const late = !status && time < nowTime;
                const isNext = !status && todayDoses.findIndex(({ key: k }) => !doseHistory[k]?.status) === i;
                const hour = Number(time.slice(0, 2));
                const part = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening';
                const prevHour = i > 0 ? Number(todayDoses[i - 1].time.slice(0, 2)) : -1;
                const prevPart = prevHour < 0 ? '' : prevHour < 12 ? 'Morning' : prevHour < 17 ? 'Afternoon' : 'Evening';
                const sameTime = todayDoses.filter((d) => d.time === time && !doseHistory[d.key]?.status);
                const firstOfTime = todayDoses.findIndex((d) => d.time === time) === i;
                const tickAll = () => {
                  sameTime.forEach((d) => setDoseStatus(d.key, 'taken'));
                  const inj = sameTime.find((d) => medicationForm(d.entry) === 'injection');
                  if (inj) setAskSiteFor(inj.key);
                };
                return (
                  <Fragment key={key}>
                    {part !== prevPart && <li className="med-tl__part" aria-hidden="true">{part}</li>}
                    {firstOfTime && sameTime.length > 1 && (
                      <li className="med-tl__all">
                        <button type="button" onClick={tickAll}>✓ Tick all {formatTime(time)} ({sameTime.length})</button>
                      </li>
                    )}
                    <li className={`med-tl__row${status === 'taken' ? ' is-taken' : ''}${status === 'skipped' ? ' is-skipped' : ''}${late ? ' is-late' : ''}${isNext ? ' is-next' : ''}`}>
                      <span className="med-tl__time">
                        {formatTime(time)}
                        {late && (
                          <button type="button" className="med-tl__late" aria-expanded={missedHelp === key} onClick={() => setMissedHelp(missedHelp === key ? null : key)} aria-label={`${title} is late. What if I miss a dose?`}>
                            Late?
                          </button>
                        )}
                      </span>
                      <span className="med-tl__tile" style={{ background: look.bg, color: look.fg }} aria-hidden="true">
                        <MedicationIcon form={form} />
                      </span>
                      <span className="med-tl__what">
                        <strong>{title}</strong>
                        <span>
                          {[entry.dose, look.label].filter(Boolean).join(' · ')}
                          {!status && (
                            <>
                              {' · '}
                              <button type="button" className="med-tl__skip" onClick={() => setDoseStatus(key, 'skipped')} aria-label={`Skip ${title} at ${formatTime(time)}`}>
                                Skip
                              </button>
                            </>
                          )}
                          {!status && form === 'injection' && !viewOnlyPlan && (
                            <>
                              {' · '}
                              <button type="button" className="med-tl__skip med-tl__helper" onClick={() => setHelperFor(key)} aria-label={`Step-by-step helper for ${title} at ${formatTime(time)}`}>
                                Step by step
                              </button>
                            </>
                          )}
                          {status === 'taken' && (() => {
                            const h = doseHistory[key];
                            const at = h?.updatedAt ? new Date(h.updatedAt) : null;
                            const when = at && !Number.isNaN(at.getTime()) ? formatTime(`${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`) : '';
                            const who = h?.by && linked ? (h.by.id === myId ? 'you' : h.by.name) : '';
                            if (!when && !who) return null;
                            return <span className="med-tl__by">{who ? `${form === 'injection' ? 'Given' : 'Ticked'} by ${who}` : 'Taken'}{when ? ` at ${when}` : ''}</span>;
                          })()}
                          {status === 'skipped' && (
                            <>
                              {' · Skipped · '}
                              <button type="button" className="med-tl__skip" onClick={() => resetDoseStatus(key)} aria-label={`Undo skip for ${title} at ${formatTime(time)}`}>
                                Undo
                              </button>
                            </>
                          )}
                        </span>
                      </span>
                      {status !== 'skipped' && (
                        <button
                          type="button"
                          className={`med-tl__check${status === 'taken' ? ' is-on' : ''}`}
                          aria-pressed={status === 'taken'}
                          aria-label={status === 'taken' ? `${title} at ${formatTime(time)} taken. Tap to undo` : `Mark ${title} at ${formatTime(time)} as taken`}
                          onClick={() => {
                            if (status === 'taken') {
                              resetDoseStatus(key);
                              return;
                            }
                            setDoseStatus(key, 'taken');
                            if (form === 'injection') setAskSiteFor(key);
                          }}
                        >
                          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M5 12.5l4.5 4.5L19 7.5" />
                          </svg>
                        </button>
                      )}
                    </li>
                    {missedHelp === key && !status && (
                      <li className="med-tl__help">
                        <p><strong>Running late or missed it?</strong> Don't take a double dose to catch up. Check the leaflet that came with it, or ring your clinic. They'll tell you whether to take it now or wait for the next one.</p>
                        <div className="med-tl__help-actions">
                          {clinicPhone && <a href={`tel:${clinicPhone.phone.replace(/[^\d+]/g, '')}`}><Icon name="phone" size={15} /> Call {clinicPhone.label || 'clinic'}</a>}
                          <button type="button" onClick={() => { setDoseStatus(key, 'taken'); setMissedHelp(null); if (form === 'injection') setAskSiteFor(key); }}>I've taken it now</button>
                          <button type="button" onClick={() => setMissedHelp(null)}>Close</button>
                        </div>
                        {!clinicPhone && <p className="med-tl__help-tip">Tip: add your clinic's number in About me and it'll appear here.</p>}
                      </li>
                    )}
                    {helperFor === key &&
                      createPortal(
                        <InjectionHelper
                          name={entry.name}
                          dose={entry.dose}
                          time={time}
                          intoMuscle={/muscle/i.test(entry.route) || /gestone|progesterone in oil/i.test(entry.name)}
                          forName={isPartnerMode(sync) ? sync.joined?.name || undefined : undefined}
                          onGiven={(site) => {
                            setDoseStatus(key, 'taken');
                            if (site) logInjectionSite(site, entry.name);
                          }}
                          onClose={() => setHelperFor(null)}
                          onOpenTips={onOpenInjectionTips ? () => { setHelperFor(null); onOpenInjectionTips(); } : undefined}
                        />,
                        document.body,
                      )}
                    {askSiteFor === key && !viewOnlyPlan && (
                      <li className="med-tl__site">
                        <InjectionSitePicker medication={entry.name} intoMuscle={/muscle/i.test(entry.route) || /gestone|progesterone in oil/i.test(entry.name)} onDone={() => setAskSiteFor(null)} onOpenTips={onOpenInjectionTips} />
                      </li>
                    )}
                  </Fragment>
                );
              })}
            </ol>
          )}
          {((onLogSideEffects && todayDoses.length > 0 && !viewOnlyPlan) || remindersSlot) && <div className="med-today__foot">
            {onLogSideEffects && todayDoses.length > 0 && !viewOnlyPlan && (
              <button type="button" className="med-today__se" onClick={onLogSideEffects}>
                + Log side effects
              </button>
            )}
            {remindersSlot}
          </div>}
        </section>
      ) : null}

      {triggerSlot && <div className="med-trigger-slot">{triggerSlot}</div>}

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

            {form.times.map((time, index) => (
              <div key={index} className="tracker__picker-field">
                <span>{form.times.length > 1 ? `Time ${index + 1}` : 'Time'}</span>
                <TimeField
                  value={time}
                  label={form.times.length > 1 ? `Dose ${index + 1} time` : 'Dose time'}
                  quick={['07:00', '08:00', '09:00', '12:00', '18:00', '20:00', '21:00', '22:00']}
                  onChange={(v) => handleTimeChange(index, v)}
                />
              </div>
            ))}

            <div className="tracker__picker-field">
              <span>Start date</span>
              <DateField value={form.startDate} onChange={(v) => handleField('startDate', v)} label="Start date" required />
            </div>

            <div className="tracker__picker-field">
              <span>End date (optional)</span>
              <DateField
                value={form.endDate}
                min={form.startDate}
                onChange={(v) => handleField('endDate', v)}
                label="End date"
                placeholder="No end date"
                quick={['nextWeek']}
              />
            </div>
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

  <div className="stock-toggle" style={{ marginBottom: form.stockTrackingEnabled ? '18px' : '0' }}>
    <span className="stock-toggle__text">
      <strong>Track stock</strong>
      <span>Count down what's left and get a heads-up when you're running low.</span>
    </span>
    <button
      type="button"
      role="switch"
      aria-checked={form.stockTrackingEnabled}
      aria-label="Track stock for this medication"
      className="stock-toggle__switch"
      onClick={() =>
        setForm((current) => ({
          ...current,
          stockTrackingEnabled: !current.stockTrackingEnabled,
        }))
      }
    />
  </div>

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
              {editingId ? 'Save changes' : 'Add medication'}
            </button>
            {editingId && (
              <button type="button" onClick={handleCancelEdit}>
                Cancel
              </button>
            )}
          </div>
          {editingId && (
            <div className="med-remove">
              {confirmRemoveId === editingId ? (
                <>
                  <p>Remove this medication? Its dose history will be kept.</p>
                  <div>
                    <button type="button" onClick={() => setConfirmRemoveId(null)}>
                      Keep it
                    </button>
                    <button
                      type="button"
                      className="med-remove__yes"
                      onClick={() => {
                        const id = editingId;
                        setConfirmRemoveId(null);
                        removeEntry(id);
                      }}
                    >
                      Yes, remove
                    </button>
                  </div>
                </>
              ) : (
                <button type="button" className="med-remove__open" onClick={() => setConfirmRemoveId(editingId)}>
                  Remove this medication
                </button>
              )}
            </div>
          )}
        </form>
      </div>

      {entries.length > 0 && (() => {
        const isEnded = (e: MedicationEntry) => Boolean(e.endDate) && e.endDate < todayDateString;
        const current = entries.filter((e) => !isEnded(e));
        const past = entries.filter(isEnded).sort((a, b) => b.endDate.localeCompare(a.endDate));
        const renderRow = (entry: MedicationEntry, isPast = false) => {
                    const stockQuantity =
                      entry.stockTrackingEnabled && typeof entry.stockQuantity === 'number' && Number.isFinite(entry.stockQuantity)
                        ? Math.max(0, entry.stockQuantity)
                        : null;
                    const stockLevel = stockQuantity === null ? null : stockQuantity === 0 ? 'out' : stockQuantity <= 10 ? 'low' : 'available';
                    const stockUnitLabel = entry.stockUnit === 'Other' ? entry.customStockUnit?.trim() || 'items' : entry.stockUnit || 'items';
                    const { title, subtitle } = splitMedicationName(entry.name);
                    const form = medicationForm(entry);
                    const look = FORM_STYLE[form];
                    const times = entry.times.map(formatTime);
                    const timeText = times.length > 1 ? `${times.slice(0, -1).join(', ')} & ${times[times.length - 1]}` : times[0] ?? '';
                    const today = todayDateString;
                    const dateText = isPast ? `ended ${formatDate(entry.endDate)}` : entry.startDate > today ? `starts ${formatDate(entry.startDate)}` : entry.endDate ? `until ${formatDate(entry.endDate)}` : 'ongoing';
                    const lastSite = !isPast && form === 'injection' && siteLog.length ? siteLog[siteLog.length - 1] : null;
                    return (
                      <li key={entry.id} data-focus-id={entry.id} style={{ borderRadius: 20 }}>
                        <button type="button" className="med-shelf__row" onClick={() => handleEdit(entry)} aria-label={`Edit ${title}`}>
                          <span className="med-shelf__tile" style={{ background: look.bg, color: look.fg }} aria-hidden="true">
                            <MedicationIcon form={form} />
                          </span>
                          <span className="med-shelf__what">
                            <strong>{title}</strong>
                            <span className="med-shelf__meta">{[entry.dose, subtitle || entry.route].filter(Boolean).join(' · ')}</span>
                            <span className="med-shelf__meta">{[timeText, dateText].filter(Boolean).join(' · ')}</span>
                            {!isPast && (() => {
                              const out = runOutDate(entry, todayDateString, doseHistory);
                              if (!out) return null;
                              const orderBy = shiftDate(out, -5) < todayDateString ? todayDateString : shiftDate(out, -5);
                              return (
                                <span className="med-order">
                                  Runs out {out === todayDateString ? 'today' : formatDate(out)}{entry.endDate ? ', before your end date' : ''}. {orderBy === todayDateString ? 'Order more today.' : `Order by ${formatDate(orderBy)}.`}
                                </span>
                              );
                            })()}
                            {!isPast && (stockLevel || needsFridge(entry.name) || lastSite) && (
                              <span className="med-shelf__tags">
                                {stockLevel && stockQuantity !== null && (
                                  <span className={`med-tag med-tag--${stockLevel}`}>
                                    {stockLevel === 'out' ? `Out of ${stockUnitLabel.toLowerCase()}` : `${stockQuantity} ${stockUnitLabel.toLowerCase()} left`}
                                  </span>
                                )}
                                {needsFridge(entry.name) && <span className="med-tag med-tag--fridge"><Icon name="snow" size={12} /> Fridge</span>}
                                {lastSite && <span className="med-tag">Last site: {quickName(lastSite.siteId).toLowerCase()}</span>}
                              </span>
                            )}
                            {entry.notes && <span className="med-shelf__note">{entry.notes}</span>}
                          </span>
                          <span className="med-shelf__chev" aria-hidden="true">›</span>
                        </button>
                      </li>
                    );
        };
        return (
        <section className="med-shelf" aria-labelledby="med-shelf-title">
          <div className="med-shelf__head">
            <h2 id="med-shelf-title" className="med-shelf__title">Your medicines</h2>
            <span className="med-shelf__count">{current.length}</span>
          </div>
          {current.length === 0 && <p className="med-shelf__empty">Nothing to take at the moment. Tap + Add when your clinic gives you something new.</p>}
          {MEDICATION_STAGE_ORDER.map((stage) => {
            const stageEntries = current.filter((entry) => getMedicationStage(entry.name) === stage);
            if (stageEntries.length === 0) return null;
            return (
              <div key={stage} className="med-shelf__group">
                <h3 className="med-shelf__stage">{stage}</h3>
                <ul className="med-shelf__list">
                  {stageEntries.map((entry) => renderRow(entry))}
                </ul>
              </div>
            );
          })}
          {past.length > 0 && (
            <div className="med-shelf__past">
              <button type="button" className="med-shelf__past-toggle" aria-expanded={showPast} onClick={() => setShowPast(!showPast)}>
                <span>Past medications</span>
                <span className="med-shelf__count">{past.length}</span>
                <span aria-hidden="true" className="med-shelf__past-chev" style={{ transform: showPast ? 'rotate(180deg)' : 'none' }}>⌄</span>
              </button>
              {showPast && <ul className="med-shelf__list is-past">{past.map((entry) => renderRow(entry, true))}</ul>}
            </div>
          )}
        </section>
        );
      })()}

      {!viewOnlyPlan && (
        <section className="med-more" aria-label="More">
          {extrasSlot}
          <MedPhotos bare />
        </section>
      )}

      <style>{`
  .tracker {
    max-width: 640px;
    margin: 0 auto;
    padding: 24px 0 0;
    font-family: "DM Sans", sans-serif;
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
    font-family: "DM Serif Text", serif;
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

  .tracker__title-row { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; }
  .tracker__title-row h1 { margin-bottom: 4px; }
  .tracker__header .tracker__add-button {
    flex: 0 0 auto;
    min-height: 44px;
    padding: 0 18px;
    margin-bottom: 8px;
    border: none;
    border-radius: 999px;
    background: #33291f;
    color: #fbf8f2;
    font: inherit;
    font-weight: 700;
    font-size: 0.95rem;
    cursor: pointer;
    box-shadow: 0 10px 22px -14px rgba(51, 41, 31, 0.6);
  }

  .med-today {
    margin-bottom: 16px;
    border-radius: 28px;
    background: linear-gradient(155deg, #5f6a3f 0%, #7d815d 60%, #8f9472 100%);
    color: #fbf8f2;
    padding: 20px 18px 10px;
    box-shadow: 0 18px 36px -24px rgba(51, 41, 31, 0.7);
  }
  .med-today__top { display: flex; align-items: center; gap: 14px; padding: 0 4px 14px; }
  .med-today .tracker__today-label { color: rgba(251, 248, 242, 0.75); }
  .med-today .tracker__today-main { color: #fbf8f2; font-size: 1.45rem; }
  .med-today .tracker__today-sub { color: rgba(251, 248, 242, 0.8); }
  .med-today .tracker__ring { flex: 0 0 60px; width: 60px; height: 60px; }
  .med-today__list { list-style: none; margin: 0; padding: 4px 12px; border-radius: 20px; background: #fffdf9; color: #33291f; }
  .med-today__row { display: flex; align-items: center; gap: 10px; min-height: 60px; padding: 8px 0; border-bottom: 1px solid rgba(125, 129, 93, 0.13); }
  .med-today__row:last-child { border-bottom: none; }
  .med-today__row.is-done .med-today__what, .med-today__row.is-done .med-today__time { opacity: 0.55; }
  .med-today__row.is-late .med-today__time { color: #a4583f; }
  .med-today__time { flex: 0 0 46px; font-size: 0.88rem; font-weight: 700; color: #5f6447; }
  .med-today__dot { flex: 0 0 34px; width: 34px; height: 34px; border-radius: 12px; display: grid; place-items: center; }
  .med-today__dot svg { width: 18px; height: 18px; }
  .med-today__what { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .med-today__what strong { font-size: 0.98rem; font-weight: 700; line-height: 1.25; overflow-wrap: anywhere; }
  .med-today__what span { font-size: 0.8rem; color: #766858; }
  .med-today__actions, .med-today__status { flex: 0 0 auto; display: inline-flex; align-items: center; gap: 6px; }
  .med-today__skip { min-height: 40px; padding: 0 6px; border: none; background: none; font: inherit; font-size: 0.82rem; font-weight: 600; color: #8a7a68; cursor: pointer; }
  .med-today__site { padding: 4px 0 10px; border-bottom: 1px solid rgba(125, 129, 93, 0.13); }
  .med-today__se { display: block; min-height: 44px; margin: 4px auto 0; border: none; background: none; font: inherit; font-size: 0.9rem; font-weight: 700; color: #fbf8f2; cursor: pointer; }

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
    font-family: "DM Serif Text", serif;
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
    font-family: "DM Serif Text", serif;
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
    color: #776a5a;
  }

  .tracker__form {
    background: #ffffff;
    border: 1px solid #dfe1d2;
    border-radius: 16px;
    padding: 20px;
    margin-bottom: 28px;
  }

  .tracker__picker-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 14px;
    font-size: 0.9rem;
    font-weight: 600;
    color: #443725;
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
    font-family: "DM Serif Text", serif;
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
    margin-top: 26px;
  }
  .stock-toggle {
    display: flex; align-items: center; gap: 14px; padding: 14px 16px; border-radius: 18px;
    background: #fffdf9; border: 1px solid rgba(125, 129, 93, 0.18);
  }
  .stock-toggle__text { flex: 1; min-width: 0; }
  .stock-toggle__text strong { display: block; font-size: 0.95rem; color: #33291f; }
  .stock-toggle__text span { display: block; margin-top: 2px; font-size: 0.82rem; line-height: 1.4; color: #776a5a; }
  .stock-toggle__switch {
    position: relative; flex: 0 0 auto; width: 50px; height: 30px; border-radius: 999px; border: none;
    background: #ddd6c9; cursor: pointer; transition: background 0.2s; padding: 0;
  }
  .stock-toggle__switch::after {
    content: ""; position: absolute; top: 3px; left: 3px; width: 24px; height: 24px; border-radius: 50%;
    background: #fffdf9; box-shadow: 0 2px 6px rgba(51, 41, 31, 0.25); transition: transform 0.2s;
  }
  .stock-toggle__switch[aria-checked="true"] { background: #6c7150; }
  .stock-toggle__switch[aria-checked="true"]::after { transform: translateX(20px); }

  .tracker__form-actions button[type="submit"] {
    background: #6c7150;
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
  .tracker__section-title { margin: 26px 4px 12px; font-family: "DM Serif Text", serif; font-weight: 400; font-size: 1.4rem; color: #33291f; }
  .tracker__stage-group {
    margin-bottom: 20px;
  }

  .tracker__stage-group:last-child {
    margin-bottom: 0;
  }

  .tracker__stage-heading {
    font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif;
    font-weight: 800;
    font-size: 0.72rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #9f6d47;
    margin: 0 4px 10px;
  }
  .med-card {
    padding: 16px 16px 14px; border-radius: 22px; background: #fffdf9; border: 1px solid rgba(125, 129, 93, 0.12);
    box-shadow: 0 16px 34px -28px rgba(51, 41, 31, 0.5);
    font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif;
  }
  .med-card__head { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
  .med-card__titles { flex: 1; min-width: 0; }
  .med-card__tile { flex: 0 0 auto; width: 46px; height: 46px; border-radius: 15px; display: grid; place-items: center; }
  .med-card__tile svg { width: 22px; height: 22px; }
  .med-card__eyebrow { flex: 1; min-width: 0; font-size: 0.78rem; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: #8a5a37; }
  .med-card__edit { flex: 0 0 auto; min-height: 44px; padding: 0 4px; border: none; background: none; font: inherit; font-size: 0.95rem; font-weight: 700; color: #5f6447; cursor: pointer; }
  .med-card__name { margin: 0 0 2px; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.3rem; line-height: 1.2; color: #33291f; overflow-wrap: anywhere; }
  .med-card__sub { margin: 0; font-size: 0.88rem; color: #766858; }
  .med-card__chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 4px; }
  .med-chip { display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px; border-radius: 999px; background: #f4efe6; font-size: 0.82rem; font-weight: 600; color: #4a3f33; }
  .med-chip svg { color: #7d815d; flex: 0 0 auto; }
  /* ---------- premium today + shelf ---------- */
  .med-today {
    position: relative;
    overflow: hidden;
    margin-bottom: 18px;
    border-radius: 30px;
    background:
      radial-gradient(120% 80% at 100% 0%, rgba(241, 217, 168, 0.28) 0%, rgba(241, 217, 168, 0) 55%),
      linear-gradient(160deg, #3c4529 0%, #556036 55%, #6c7150 100%);
    color: #fbf8f2;
    padding: 22px 16px 10px;
    box-shadow: 0 24px 44px -28px rgba(40, 46, 24, 0.85);
  }
  .med-hero { display: flex; align-items: center; gap: 14px; padding: 0 6px 18px; }
  .med-hero__text { flex: 1; min-width: 0; }
  .med-hero__eyebrow { margin: 0 0 10px; font-size: 0.7rem; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: rgba(251, 248, 242, 0.7); }
  .med-hero__label { margin: 0; font-size: 0.78rem; font-weight: 700; color: #f1d9a8; }
  .med-hero__big { margin: 2px 0 0; font-family: "DM Serif Text", Georgia, serif; font-size: 1.75rem; line-height: 1.12; color: #fffdf9; overflow-wrap: anywhere; }
  .med-hero__sub { margin: 6px 0 0; font-size: 0.92rem; color: rgba(251, 248, 242, 0.82); }
  .med-hero__late { color: #ffc9b3; font-weight: 700; }
  .med-hero__ring { flex: 0 0 84px; width: 84px; height: 84px; }
  .med-tl { list-style: none; margin: 0; padding: 6px 14px 6px; border-radius: 24px; background: #fffdf9; color: #33291f; box-shadow: 0 10px 24px -20px rgba(0,0,0,0.5); }
  .med-tl__part { padding: 12px 2px 4px; font-size: 0.68rem; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: #a08a6e; }
  .med-tl__row { position: relative; display: flex; align-items: center; gap: 12px; min-height: 64px; padding: 8px 0; border-top: 1px solid rgba(125, 129, 93, 0.1); }
  .med-tl__part + .med-tl__row { border-top: none; }
  .med-tl__row.is-next { margin: 0 -8px; padding: 8px 8px; border-radius: 18px; background: #f7f1e3; border-top-color: transparent; }
  .med-tl__row.is-next + .med-tl__row { border-top-color: transparent; }
  .med-tl__time { flex: 0 0 44px; display: grid; font-size: 0.86rem; font-weight: 700; color: #5f6447; font-variant-numeric: tabular-nums; }
  .med-tl__time small { font-size: 0.66rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #a4583f; }
  .med-tl__row.is-late .med-tl__time { color: #a4583f; }
  .med-tl__tile { flex: 0 0 38px; width: 38px; height: 38px; border-radius: 13px; display: grid; place-items: center; }
  .med-tl__tile svg { width: 19px; height: 19px; }
  .med-tl__what { flex: 1; min-width: 0; display: grid; gap: 1px; }
  .med-tl__what strong { font-size: 1rem; font-weight: 700; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .med-tl__what > span { font-size: 0.8rem; color: #766858; }
  .med-tl__skip { padding: 0; border: none; background: none; font: inherit; font-weight: 700; color: #8a7a68; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
  .med-tl__skip.med-tl__helper { color: #9a5560; }
  .med-tl__row.is-taken .med-tl__what, .med-tl__row.is-taken .med-tl__time, .med-tl__row.is-taken .med-tl__tile,
  .med-tl__row.is-skipped .med-tl__what strong, .med-tl__row.is-skipped .med-tl__time, .med-tl__row.is-skipped .med-tl__tile { opacity: 0.5; }
  .med-tl__row.is-taken .med-tl__what strong { text-decoration: line-through; text-decoration-color: rgba(51, 41, 31, 0.35); }
  .med-tl__check { flex: 0 0 46px; width: 46px; height: 46px; border-radius: 999px; border: 2px solid #b9bd9c; background: #fffdf9; color: #b9bd9c; display: grid; place-items: center; cursor: pointer; transition: background 0.15s ease, transform 0.1s ease; }
  .med-tl__row.is-next .med-tl__check { border-color: #556036; color: #556036; }
  .med-tl__check:active { transform: scale(0.94); }
  .med-tl__check.is-on { border-color: #6c7150; background: #6c7150; color: #fffdf9; }
  .med-tl__site { padding: 4px 0 12px; }
  /* ---------- clean and light ---------- */
  .med-tl__by { display: block; margin-top: 1px; font-size: 0.76rem; font-weight: 600; color: #6c7150; }
  .med-week { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 0 6px 12px; padding: 10px 12px; border-radius: 16px; background: #f8f5ec; }
  .med-week__label { font-size: 0.72rem; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #a08a6e; }
  .med-week__dots { display: flex; gap: 8px; }
  .med-week__day { display: grid; justify-items: center; gap: 3px; }
  .med-week__dot { width: 12px; height: 12px; border-radius: 999px; box-sizing: border-box; }
  .med-week__dot.is-all { background: #6c7150; }
  .med-week__dot.is-some { background: linear-gradient(90deg, #6c7150 50%, #e3dcc9 50%); }
  .med-week__dot.is-missed { border: 1.5px solid #c9a27a; }
  .med-week__dot.is-none { background: #ebe6da; transform: scale(0.6); }
  .med-week__wd { font-size: 0.62rem; font-weight: 700; color: #9a8b78; }
  .med-tl__all { padding: 6px 0 2px; }
  .med-tl__all button { min-height: 34px; padding: 0 12px; border: 1px solid rgba(125,129,93,0.3); border-radius: 999px; background: #fffdf9; font: inherit; font-size: 0.82rem; font-weight: 700; color: #5f6447; cursor: pointer; }
  .med-tl__late { padding: 0; border: none; background: none; font: inherit; font-size: 0.66rem; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; color: #a86a2c; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; text-align: left; }
  .med-tl__help { margin: 2px 0 10px; padding: 12px 14px; border-radius: 16px; background: #fbf4ea; border: 1px solid rgba(168,106,44,0.18); }
  .med-tl__help p { margin: 0; font-size: 0.86rem; line-height: 1.5; color: #4a3f33; }
  .med-tl__help-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
  .med-tl__help-actions a, .med-tl__help-actions button { display: inline-flex; align-items: center; min-height: 38px; padding: 0 12px; border-radius: 999px; border: 1px solid rgba(125,129,93,0.3); background: #fffdf9; font: inherit; font-size: 0.84rem; font-weight: 700; color: #4a3f33; text-decoration: none; cursor: pointer; }
  .med-tl__help-actions a { background: #33291f; color: #fbf8f2; border-color: #33291f; }
  .med-tl__help-tip { margin-top: 8px !important; font-size: 0.78rem !important; color: #776a5a !important; }
  .med-order { display: block; margin-top: 4px; padding: 6px 10px; border-radius: 12px; background: #fbf1e4; font-size: 0.8rem; font-weight: 600; line-height: 1.4; color: #8a5a2b; }
  .med-shelf__empty { margin: 8px 2px 10px; font-size: 0.9rem; color: #6f6457; }
  .med-shelf__past { margin-top: 8px; border-top: 1px solid rgba(125,129,93,0.14); }
  .med-shelf__past-toggle { width: 100%; display: flex; align-items: center; gap: 10px; min-height: 52px; padding: 6px 2px; border: none; background: none; font: inherit; font-size: 0.95rem; font-weight: 700; color: #4a3f33; text-align: left; cursor: pointer; }
  .med-shelf__past-chev { margin-left: auto; color: #6c7150; font-size: 18px; transition: transform 0.2s ease; }
  .med-shelf__list.is-past .med-shelf__row { opacity: 0.62; }
  .med-today__foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-top: 4px; padding: 4px 4px 6px; border-top: 1px solid rgba(125,129,93,0.12); }
  .med-today__foot .med-today__se { margin: 0; padding: 0; }
  .med-remind { display: inline-flex; align-items: center; gap: 7px; min-height: 44px; margin-left: auto; padding: 0; border: none; background: none; font: inherit; font-size: 0.86rem; color: #6f6457; cursor: pointer; }
  .med-remind__dot { width: 8px; height: 8px; border-radius: 999px; background: #c9b9a4; }
  .med-remind.is-on .med-remind__dot { background: #7d9a5a; }
  .med-remind__link { font-weight: 700; color: #6c7150; }
  .med-trigger-slot:not(:empty) { margin-bottom: 18px; }
  .med-more { margin: 18px 0 0; padding: 0 16px; border-radius: 24px; background: #fffdf9; border: 1px solid rgba(125,129,93,0.14); }
  .med-more > * + * { border-top: 1px solid rgba(125,129,93,0.12); }
  .med-more__row { width: 100%; display: flex; align-items: center; gap: 12px; padding: 0; border: none; background: none; font: inherit; font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif; text-align: left; color: #33291f; cursor: pointer; }
  .med-more__row:disabled { cursor: default; }
  .med-more__icon { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 12px; background: #f3f0e4; font-size: 18px; flex: none; }
  .med-more__text { flex: 1; min-width: 0; display: grid; gap: 1px; }
  .med-more__text strong { font-size: 0.98rem; font-weight: 700; color: #33291f; }
  .med-more__text > span { font-size: 0.84rem; color: #6f6457; }
  .med-more__go { color: #776a5a; font-size: 20px; transition: transform 0.2s ease; }
  .med-more__link { font-size: 0.88rem; font-weight: 700; color: #6c7150; white-space: nowrap; }
  .med-today { background: #fffdf9; color: #33291f; border: 1px solid rgba(125, 129, 93, 0.14); box-shadow: 0 18px 36px -30px rgba(51, 41, 31, 0.45); padding: 22px 14px 8px; }
  .med-hero { padding: 0 6px 14px; }
  .med-hero__eyebrow { color: #a08a6e; }
  .med-hero__label { color: #6c7150; }
  .med-hero__big { color: #33291f; }
  .med-hero__sub { color: #6f6457; }
  .med-hero__late { color: #a86a2c; }
  .med-tl { padding: 0 4px; border-radius: 0; background: transparent; box-shadow: none; border-top: 1px solid rgba(125, 129, 93, 0.12); }
  .med-tl__time small { color: #a86a2c; letter-spacing: 0.04em; }
  .med-tl__row.is-late .med-tl__time { color: #5f6447; }
  .med-tl__row.is-next { background: #f6f3e8; }
  .med-tl__check { border-color: #d3d5bf; color: #c4c7a8; }
  .med-tl__tile { flex: 0 0 30px; width: 30px; height: 30px; border-radius: 10px; }
  .med-tl__tile svg { width: 15px; height: 15px; }
  .med-tl__row { gap: 10px; min-height: 56px; }
  .med-tl__check { position: relative; flex: 0 0 34px; width: 34px; height: 34px; margin-right: 4px; border-width: 1.5px; }
  .med-tl__check::after { content: ""; position: absolute; inset: -6px; }
  .med-tl__check svg { width: 16px; height: 16px; }
  .med-tl__row.is-next .med-tl__check { border-color: #6c7150; color: #6c7150; }
  .med-today__se { display: block; min-height: 44px; margin: 6px auto 0; border: none; background: none; font: inherit; font-size: 0.9rem; font-weight: 700; color: #6c7150; cursor: pointer; }

  .med-shelf { margin: 22px 0 18px; padding: 18px 16px 8px; border-radius: 28px; background: #fffdf9; border: 1px solid rgba(125, 129, 93, 0.12); box-shadow: 0 16px 34px -28px rgba(51, 41, 31, 0.5); font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif; }
  .med-shelf__head { display: flex; align-items: center; gap: 10px; padding: 0 2px 4px; }
  .med-shelf__title { margin: 0; font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.45rem; color: #33291f; }
  .med-shelf__count { min-width: 26px; height: 26px; padding: 0 8px; box-sizing: border-box; border-radius: 999px; background: #eef0e3; color: #5f6447; font-size: 0.8rem; font-weight: 800; display: grid; place-items: center; }
  .med-shelf__group + .med-shelf__group { margin-top: 6px; }
  .med-shelf__stage { font-family: "DM Sans", ui-sans-serif, system-ui, sans-serif; margin: 12px 2px 2px; font-size: 0.68rem; font-weight: 800; letter-spacing: 0.15em; text-transform: uppercase; color: #a08a6e; }
  .med-shelf__list { list-style: none; margin: 0; padding: 0; }
  .med-shelf__list li + li .med-shelf__row { border-top: 1px solid rgba(125, 129, 93, 0.1); }
  .med-shelf__row { width: 100%; display: flex; align-items: flex-start; gap: 12px; padding: 12px 2px; border: none; background: none; font: inherit; text-align: left; color: inherit; cursor: pointer; }
  .med-shelf__tile { flex: 0 0 42px; width: 42px; height: 42px; border-radius: 14px; display: grid; place-items: center; }
  .med-shelf__tile svg { width: 21px; height: 21px; }
  .med-shelf__what { flex: 1; min-width: 0; display: grid; gap: 2px; }
  .med-shelf__what strong { font-family: "DM Serif Text", Georgia, serif; font-weight: 400; font-size: 1.15rem; line-height: 1.2; color: #33291f; }
  .med-shelf__meta { font-size: 0.84rem; color: #766858; }
  .med-shelf__tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
  .med-tag { display: inline-flex; align-items: center; padding: 3px 9px; border-radius: 999px; background: #f4efe6; font-size: 0.75rem; font-weight: 700; color: #5a4c3c; }
  .med-tag--available { background: #eef0e3; color: #5f6447; }
  .med-tag--low { background: #fbf0dc; color: #8a5a2e; }
  .med-tag--out { background: #fbe8e4; color: #8a3b2e; }
  .med-tag--fridge { background: #e6eef0; color: #4f6f7c; }
  .med-shelf__note { margin-top: 4px; font-size: 0.82rem; font-style: italic; color: #8a7e70; }
  .med-shelf__chev { flex: 0 0 auto; align-self: center; font-size: 1.5rem; line-height: 1; color: #b5ab9c; }
  .med-chip--fridge { background: #e6eef0; color: #4f6f7c; }
  .med-doses { list-style: none; margin: 0; padding: 0; border-top: 1px solid rgba(125, 129, 93, 0.14); }
  .med-dose { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 52px; border-bottom: 1px solid rgba(125, 129, 93, 0.14); }
  .med-dose__time { font-size: 1rem; font-weight: 700; color: #33291f; }
  .med-dose__right { display: inline-flex; align-items: center; gap: 14px; }
  .med-dose__done { font-size: 0.92rem; font-weight: 700; color: #5f6447; }
  .med-dose__skipped { font-size: 0.92rem; font-weight: 600; color: #776a5a; }
  .med-dose__undo { min-height: 40px; padding: 0 2px; border: none; background: none; font: inherit; font-size: 0.85rem; font-weight: 600; color: #776a5a; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
  .med-dose__take { min-height: 40px; padding: 0 20px; border: none; border-radius: 999px; background: #6c7150; color: #fbf8f2; font: inherit; font-size: 0.9rem; font-weight: 700; cursor: pointer; }
  .med-card__quiet { margin: 12px 0 0; font-size: 0.9rem; line-height: 1.5; color: #776a5a; font-weight: 600; }
  .med-card__quiet-group { margin-top: 12px; display: grid; gap: 2px; }
  .med-card__quiet-group .med-card__quiet { margin: 0; }
  .med-card__quiet--italic { font-style: italic; font-weight: 400; }
  .med-card__foot { display: flex; justify-content: space-between; align-items: center; margin-top: 6px; }
  .med-card__se, .med-card__skip { min-height: 44px; padding: 0; border: none; background: none; font: inherit; font-size: 0.9rem; cursor: pointer; }
  .med-card__se { font-weight: 700; color: #5f6447; }
  .med-card__skip { font-weight: 600; color: #776a5a; padding-left: 16px; }
  .med-remove { margin-top: 18px; padding-top: 16px; border-top: 1px solid rgba(125, 129, 93, 0.16); }
  .med-remove p { margin: 0 0 10px; font-size: 0.92rem; font-weight: 600; color: #33291f; }
  .med-remove div { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .med-remove button { min-height: 48px; border-radius: 999px; border: 1px solid rgba(125, 129, 93, 0.3); background: #fffdf9; font: inherit; font-size: 0.95rem; font-weight: 700; color: #33291f; cursor: pointer; }
  .med-remove .med-remove__open { width: 100%; border-color: rgba(166, 93, 104, 0.35); color: #a65d68; }
  .med-remove .med-remove__yes { background: #33291f; border-color: #33291f; color: #fbf8f2; }
  .med-site { margin-top: 8px; padding: 14px; border-radius: 18px; background: #fbf6ee; border: 1px solid rgba(125,129,93,0.14); }
  .med-site__q { margin: 0; font-size: 0.95rem; font-weight: 700; color: #33291f; }
  .med-site__last { margin: 2px 0 0; font-size: 0.82rem; color: #776a5a; }
  .med-site__options { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px; }
  .med-site__option { min-height: 54px; padding: 8px 10px; border-radius: 16px; border: 1px solid rgba(125,129,93,0.24); background: #fffdf9; font: inherit; font-size: 0.95rem; font-weight: 700; color: #33291f; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
  .med-site__option.is-suggested { border: 2px solid #7d815d; background: #f3f0e4; }
  .med-site__option span { font-weight: 600; color: #5f6544; font-size: 0.75rem; }
  .med-sites-line { display: flex; align-items: center; gap: 12px; margin: 18px 0; padding: 14px 16px; border-radius: 20px; background: #fffdf9; border: 1px solid rgba(125,129,93,0.16); }
  .med-sites-line__icon { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 12px; background: #f3f0e4; font-size: 18px; flex: none; }
  .med-sites-line p { flex: 1; margin: 0; font-size: 0.9rem; line-height: 1.45; color: #6f6457; }
  .med-sites-line strong { color: #33291f; }
  .med-sites-line button { border: none; background: none; font: inherit; font-size: 0.88rem; font-weight: 700; color: #6c7150; cursor: pointer; white-space: nowrap; }
  .med-site__foot { display: flex; justify-content: space-between; margin-top: 8px; }
  .med-site__foot button { border: none; background: none; padding: 4px; font: inherit; font-size: 0.84rem; font-weight: 700; color: #776a5a; cursor: pointer; }
  .med-site__foot button:last-child { color: #a65d68; }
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
    font-family: "DM Serif Text", serif;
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
    background: #6c7150;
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
    </div>
  );
}

export default MedicationTracker;
