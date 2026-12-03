/**
 * Bangladesh EPI (Expanded Programme on Immunization) routine schedule for
 * children under 2. Ages in days from birth.
 *
 * BCG at birth; Pentavalent, OPV and PCV at 6, 10, 14/18 weeks; fractional
 * IPV at 6 and 14 weeks; MR at 9 and 15 months.
 * Verify against the current DGHS EPI schedule before launch.
 */
import { addDays, daysBetween, type ISODate } from '@/lib/dates';
import type { VaccineDose } from './types';

export interface ScheduledDose {
  id: string;
  vaccine: string;
  /** Disease(s) it protects against, in plain words. */
  protectsAgainst: string;
  ageDays: number;
  ageLabel: string;
  /** Bangla versions of the three text fields above, as written on EPI cards. */
  vaccineBn: string;
  protectsAgainstBn: string;
  ageLabelBn: string;
}

const W = 7;
const M = 30.44; // average month length in days

export const EPI_SCHEDULE: ScheduledDose[] = [
  {
    id: 'bcg',
    vaccine: 'BCG',
    protectsAgainst: 'Tuberculosis',
    ageDays: 0,
    ageLabel: 'At birth',
    vaccineBn: 'বিসিজি',
    protectsAgainstBn: 'যক্ষ্মা',
    ageLabelBn: 'জন্মের পরপরই',
  },
  {
    id: 'penta-1',
    vaccine: 'Pentavalent 1',
    protectsAgainst: 'Diphtheria, tetanus, whooping cough, Hep B, Hib',
    ageDays: 6 * W,
    ageLabel: '6 weeks',
    vaccineBn: 'পেন্টাভ্যালেন্ট ১',
    protectsAgainstBn: 'ডিফথেরিয়া, ধনুষ্টংকার, হুপিং কাশি, হেপাটাইটিস-বি, হিব',
    ageLabelBn: '৬ সপ্তাহ',
  },
  {
    id: 'opv-1',
    vaccine: 'OPV 1',
    protectsAgainst: 'Polio',
    ageDays: 6 * W,
    ageLabel: '6 weeks',
    vaccineBn: 'ওপিভি ১',
    protectsAgainstBn: 'পোলিও',
    ageLabelBn: '৬ সপ্তাহ',
  },
  {
    id: 'pcv-1',
    vaccine: 'PCV 1',
    protectsAgainst: 'Pneumonia',
    ageDays: 6 * W,
    ageLabel: '6 weeks',
    vaccineBn: 'পিসিভি ১',
    protectsAgainstBn: 'নিউমোনিয়া',
    ageLabelBn: '৬ সপ্তাহ',
  },
  {
    id: 'fipv-1',
    vaccine: 'fIPV 1',
    protectsAgainst: 'Polio',
    ageDays: 6 * W,
    ageLabel: '6 weeks',
    vaccineBn: 'এফআইপিভি ১',
    protectsAgainstBn: 'পোলিও',
    ageLabelBn: '৬ সপ্তাহ',
  },
  {
    id: 'penta-2',
    vaccine: 'Pentavalent 2',
    protectsAgainst: 'Diphtheria, tetanus, whooping cough, Hep B, Hib',
    ageDays: 10 * W,
    ageLabel: '10 weeks',
    vaccineBn: 'পেন্টাভ্যালেন্ট ২',
    protectsAgainstBn: 'ডিফথেরিয়া, ধনুষ্টংকার, হুপিং কাশি, হেপাটাইটিস-বি, হিব',
    ageLabelBn: '১০ সপ্তাহ',
  },
  {
    id: 'opv-2',
    vaccine: 'OPV 2',
    protectsAgainst: 'Polio',
    ageDays: 10 * W,
    ageLabel: '10 weeks',
    vaccineBn: 'ওপিভি ২',
    protectsAgainstBn: 'পোলিও',
    ageLabelBn: '১০ সপ্তাহ',
  },
  {
    id: 'pcv-2',
    vaccine: 'PCV 2',
    protectsAgainst: 'Pneumonia',
    ageDays: 10 * W,
    ageLabel: '10 weeks',
    vaccineBn: 'পিসিভি ২',
    protectsAgainstBn: 'নিউমোনিয়া',
    ageLabelBn: '১০ সপ্তাহ',
  },
  {
    id: 'penta-3',
    vaccine: 'Pentavalent 3',
    protectsAgainst: 'Diphtheria, tetanus, whooping cough, Hep B, Hib',
    ageDays: 14 * W,
    ageLabel: '14 weeks',
    vaccineBn: 'পেন্টাভ্যালেন্ট ৩',
    protectsAgainstBn: 'ডিফথেরিয়া, ধনুষ্টংকার, হুপিং কাশি, হেপাটাইটিস-বি, হিব',
    ageLabelBn: '১৪ সপ্তাহ',
  },
  {
    id: 'opv-3',
    vaccine: 'OPV 3',
    protectsAgainst: 'Polio',
    ageDays: 14 * W,
    ageLabel: '14 weeks',
    vaccineBn: 'ওপিভি ৩',
    protectsAgainstBn: 'পোলিও',
    ageLabelBn: '১৪ সপ্তাহ',
  },
  {
    id: 'fipv-2',
    vaccine: 'fIPV 2',
    protectsAgainst: 'Polio',
    ageDays: 14 * W,
    ageLabel: '14 weeks',
    vaccineBn: 'এফআইপিভি ২',
    protectsAgainstBn: 'পোলিও',
    ageLabelBn: '১৪ সপ্তাহ',
  },
  {
    id: 'pcv-3',
    vaccine: 'PCV 3',
    protectsAgainst: 'Pneumonia',
    ageDays: 18 * W,
    ageLabel: '18 weeks',
    vaccineBn: 'পিসিভি ৩',
    protectsAgainstBn: 'নিউমোনিয়া',
    ageLabelBn: '১৮ সপ্তাহ',
  },
  {
    id: 'mr-1',
    vaccine: 'MR 1',
    protectsAgainst: 'Measles, rubella',
    ageDays: Math.round(9 * M),
    ageLabel: '9 months',
    vaccineBn: 'এমআর ১',
    protectsAgainstBn: 'হাম, রুবেলা',
    ageLabelBn: '৯ মাস',
  },
  {
    id: 'mr-2',
    vaccine: 'MR 2',
    protectsAgainst: 'Measles, rubella',
    ageDays: Math.round(15 * M),
    ageLabel: '15 months',
    vaccineBn: 'এমআর ২',
    protectsAgainstBn: 'হাম, রুবেলা',
    ageLabelBn: '১৫ মাস',
  },
];

export type DoseStatus = 'given' | 'due' | 'overdue' | 'upcoming';

/** A dose stays "due" for 4 weeks after its date, then becomes "overdue". */
const GRACE_DAYS = 28;

export function vaccineSchedule(dob: ISODate, on: ISODate, given: VaccineDose[]) {
  const ageDays = daysBetween(dob, on);
  return EPI_SCHEDULE.map((dose) => {
    const record = given.find((g) => g.doseId === dose.id);
    const status: DoseStatus = record
      ? 'given'
      : ageDays > dose.ageDays + GRACE_DAYS
        ? 'overdue'
        : ageDays >= dose.ageDays
          ? 'due'
          : 'upcoming';
    return { ...dose, dueDate: addDays(dob, dose.ageDays), status, givenOn: record?.givenOn };
  });
}
