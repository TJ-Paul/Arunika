/** Data model for the Mother & Newborn module. */
import type { ID } from '../types';
import type { ISODate } from '@/lib/dates';

export interface Pregnancy {
  id: ID;
  /** First day of the last menstrual period — the standard starting point for dating a pregnancy. */
  lmp: ISODate;
  /** Due date; defaults to LMP + 280 days, but a doctor may correct it after an ultrasound. */
  edd: ISODate;
  /** Risk factors recorded by a doctor (e.g. "previous C-section"). Free text. */
  riskNotes?: string;
  /** Set when the pregnancy has ended (baby born). */
  endedOn?: ISODate;
}

/** One antenatal (ANC) or postnatal (PNC) checkup. */
export interface CareVisit {
  id: ID;
  pregnancyId: ID;
  kind: 'anc' | 'pnc';
  date: ISODate;
  bpSystolic?: number;
  bpDiastolic?: number;
  weightKg?: number;
  /** Haemoglobin, g/dL. */
  hb?: number;
  notes?: string;
}

export type Sex = 'female' | 'male';

export interface Child {
  id: ID;
  name: string;
  dob: ISODate;
  sex: Sex;
  birthWeightKg?: number;
  /** Links the child to the mother's pregnancy record (mother-to-child history). */
  pregnancyId?: ID;
}

export interface GrowthEntry {
  id: ID;
  childId: ID;
  date: ISODate;
  weightKg: number;
  heightCm?: number;
}

export interface VaccineDose {
  childId: ID;
  doseId: string;
  givenOn: ISODate;
}

/** Everything the module stores for one patient (mother). */
export interface MaternalRecord {
  pregnancies: Pregnancy[];
  visits: CareVisit[];
  children: Child[];
  growth: GrowthEntry[];
  doses: VaccineDose[];
}

export const EMPTY_MATERNAL_RECORD: MaternalRecord = {
  pregnancies: [],
  visits: [],
  children: [],
  growth: [],
  doses: [],
};
