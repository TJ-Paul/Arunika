/**
 * Pregnancy dating and the antenatal care (ANC) schedule.
 *
 * ANC schedule: the WHO 2016 recommendation of at least 8 contacts — one
 * before 12 weeks, then at 20, 26, 30, 34, 36, 38 and 40 weeks.
 * General guidance only; the doctor's plan always takes priority.
 */
import { addDays, daysBetween, type ISODate } from '@/lib/dates';

export const PREGNANCY_DAYS = 280;

export const dueDateFromLmp = (lmp: ISODate): ISODate => addDays(lmp, PREGNANCY_DAYS);

export interface GestationalAge {
  weeks: number;
  days: number;
  trimester: 1 | 2 | 3;
  daysToDue: number;
}

/** Gestational age on `on`, counted from the due date (so a corrected EDD is respected). */
export function gestationalAge(edd: ISODate, on: ISODate): GestationalAge {
  const totalDays = PREGNANCY_DAYS - daysBetween(on, edd);
  const weeks = Math.floor(totalDays / 7);
  return {
    weeks,
    days: totalDays % 7,
    trimester: weeks < 13 ? 1 : weeks < 28 ? 2 : 3,
    daysToDue: daysBetween(on, edd),
  };
}

export interface AncContact {
  number: number;
  week: number;
  /** What usually happens at this visit (plain language). */
  focus: string;
  /** The same in simple Bangla. */
  focusBn: string;
}

export const ANC_CONTACTS: AncContact[] = [
  {
    number: 1,
    week: 12,
    focus: 'Confirm pregnancy, blood group, haemoglobin, urine, blood pressure, start iron-folic acid, Td vaccine',
    focusBn:
      'গর্ভ নিশ্চিত করা; রক্তের গ্রুপ, হিমোগ্লোবিন, প্রস্রাব ও রক্তচাপ পরীক্ষা; আয়রন-ফলিক অ্যাসিড শুরু, টিডি টিকা',
  },
  {
    number: 2,
    week: 20,
    focus: 'Blood pressure, weight, anomaly ultrasound (18–22 weeks)',
    focusBn: 'রক্তচাপ, ওজন, আলট্রাসনোগ্রাম (১৮–২২ সপ্তাহ)',
  },
  {
    number: 3,
    week: 26,
    focus: 'Blood pressure, blood sugar screening (24–28 weeks), haemoglobin',
    focusBn: 'রক্তচাপ, ডায়াবেটিস পরীক্ষা (২৪–২৮ সপ্তাহ), হিমোগ্লোবিন',
  },
  {
    number: 4,
    week: 30,
    focus: 'Blood pressure, baby’s growth and movements',
    focusBn: 'রক্তচাপ, গর্ভের শিশুর বৃদ্ধি ও নড়াচড়া',
  },
  {
    number: 5,
    week: 34,
    focus: 'Blood pressure, haemoglobin, plan where to give birth',
    focusBn: 'রক্তচাপ, হিমোগ্লোবিন, কোথায় প্রসব হবে তার পরিকল্পনা',
  },
  {
    number: 6,
    week: 36,
    focus: 'Baby’s position, birth plan and transport ready',
    focusBn: 'গর্ভে শিশুর অবস্থান, প্রসবের পরিকল্পনা ও যানবাহন ঠিক করে রাখা',
  },
  { number: 7, week: 38, focus: 'Blood pressure, signs of labour', focusBn: 'রক্তচাপ, প্রসব ব্যথার লক্ষণ' },
  {
    number: 8,
    week: 40,
    focus: 'Check if past due date; plan with doctor',
    focusBn: 'প্রসবের তারিখ পার হয়েছে কি না দেখা; ডাক্তারের সাথে পরিকল্পনা',
  },
];

export type ContactStatus = 'done' | 'due' | 'upcoming' | 'missed';

/** A contact shows as "due" from this many weeks before its target week. */
const DUE_SOON_WEEKS = 2;

/**
 * Status of each ANC contact given the visits already logged.
 * A contact is "done" if any visit happened in its window (from the previous
 * contact's week up to two weeks after this one); "due" from two weeks before
 * its target week; "missed" once its window has passed with no visit.
 */
export function ancSchedule(edd: ISODate, on: ISODate, visitDates: ISODate[]) {
  const lmp = addDays(edd, -PREGNANCY_DAYS);
  const ageWeeks = gestationalAge(edd, on).weeks;

  return ANC_CONTACTS.map((c, i) => {
    const windowStartWeek = i === 0 ? 0 : ANC_CONTACTS[i - 1].week + 1;
    const windowEndWeek = c.week + 2;
    const date = addDays(lmp, c.week * 7);
    const done = visitDates.some((v) => {
      const w = Math.floor(daysBetween(lmp, v) / 7);
      return w >= windowStartWeek && w <= windowEndWeek;
    });
    const status: ContactStatus = done
      ? 'done'
      : ageWeeks > windowEndWeek
        ? 'missed'
        : ageWeeks >= (i === 0 ? 0 : c.week - DUE_SOON_WEEKS) // first visit: as early as possible
          ? 'due'
          : 'upcoming';
    return { ...c, date, status };
  });
}

/**
 * Blood-pressure check using the standard threshold for hypertension in
 * pregnancy (≥140/90), and the severe range (≥160/110). Rule-based, not a
 * diagnosis: it only prompts the mother to contact her doctor.
 */
export type BpLevel = 'normal' | 'high' | 'severe';

export function bloodPressureLevel(systolic?: number, diastolic?: number): BpLevel | undefined {
  if (systolic === undefined || diastolic === undefined) return undefined;
  if (systolic >= 160 || diastolic >= 110) return 'severe';
  if (systolic >= 140 || diastolic >= 90) return 'high';
  return 'normal';
}

/** Haemoglobin below 11 g/dL in pregnancy is anaemia by the WHO definition. */
export const isAnaemic = (hb?: number) => hb !== undefined && hb < 11;
