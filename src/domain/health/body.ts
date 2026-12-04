/**
 * Body measurements: BMI and its category, and the daily-life plan suggested
 * for each category.
 *
 * Uses the WHO cut-offs for Asian populations (WHO Expert Consultation, 2004),
 * which flag risk at a lower BMI than the international ones: overweight from
 * 23, obese from 27.5.
 */
import type { Measurement } from './types';

export type BmiCategory = 'under' | 'healthy' | 'over' | 'obese';

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

export function bmiCategory(value: number): BmiCategory {
  if (value < 18.5) return 'under';
  if (value < 23) return 'healthy';
  if (value < 27.5) return 'over';
  return 'obese';
}

/** Weight range (kg) that gives a healthy BMI at this height. */
export function healthyWeightRange(heightCm: number): [number, number] {
  const m2 = (heightCm / 100) ** 2;
  return [Math.round(18.5 * m2), Math.round(22.9 * m2)];
}

export interface LatestMeasurements {
  date?: string;
  weightKg?: number;
  heightCm?: number;
  bpSystolic?: number;
  bpDiastolic?: number;
  sugar?: number;
}

/** The latest value of each field, even when entered on different days. */
export function latestMeasurements(entries: Measurement[]): LatestMeasurements {
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
  const latest = (k: 'weightKg' | 'heightCm' | 'bpSystolic' | 'bpDiastolic' | 'sugar') =>
    sorted.find((e) => e[k] !== undefined)?.[k];
  const bp = sorted.find((e) => e.bpSystolic !== undefined && e.bpDiastolic !== undefined);
  return {
    date: sorted[0]?.date,
    weightKg: latest('weightKg'),
    heightCm: latest('heightCm'),
    bpSystolic: bp?.bpSystolic,
    bpDiastolic: bp?.bpDiastolic,
    sugar: latest('sugar'),
  };
}

/** Daily targets that come with each BMI category. Step names are i18n key suffixes. */
export const PLAN: Record<BmiCategory, { exerciseMinutes: number; steps: string[] }> = {
  under: { exerciseMinutes: 20, steps: ['meals5', 'protein', 'strength', 'checkCause'] },
  healthy: { exerciseMinutes: 30, steps: ['walk30', 'veg', 'sleep', 'keepWeighing'] },
  over: { exerciseMinutes: 45, steps: ['walk45', 'cutRice', 'noSugarDrinks', 'weighWeekly'] },
  obese: { exerciseMinutes: 60, steps: ['startSlow', 'cutRice', 'noSugarDrinks', 'seeDoctor'] },
};

export const WATER_GOAL_GLASSES = 8;

/** Blood pressure flags, the same thresholds as the maternal module. */
export function bpLevel(systolic?: number, diastolic?: number): 'normal' | 'high' | 'severe' | undefined {
  if (systolic === undefined || diastolic === undefined) return undefined;
  if (systolic >= 160 || diastolic >= 110) return 'severe';
  if (systolic >= 140 || diastolic >= 90) return 'high';
  return 'normal';
}
