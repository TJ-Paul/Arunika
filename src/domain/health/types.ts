/**
 * Data model for the personal health record: past visits and prescriptions,
 * allergies, conditions, recurring check-ups, daily medicines, body
 * measurements, food / exercise / mood logs, saved tips, and the codes a
 * patient uses to let a doctor see the record.
 */
import type { ISODate } from '@/lib/dates';
import type { ID } from '../types';

export type Severity = 'mild' | 'moderate' | 'severe';

export interface Allergy {
  id: ID;
  /** What the patient reacts to, e.g. "penicillin", "sulfa", "peanuts". */
  substance: string;
  reaction?: string;
  severity: Severity;
}

export interface Condition {
  id: ID;
  name: string;
  since?: ISODate;
  notes?: string;
}

/** One medicine on a prescription. */
export interface PrescriptionItem {
  medicine: string;
  /** e.g. "500 mg" */
  dose?: string;
  /** e.g. "1+0+1" (the Bangladeshi morning+noon+night notation) or "twice daily". */
  frequency?: string;
  durationDays?: number;
  instructions?: string;
}

/** A past doctor visit, as the patient (or a doctor with access) recorded it. */
export interface MedicalVisit {
  id: ID;
  date: ISODate;
  doctorName: string;
  /** Links to a directory doctor when picked from the list. */
  doctorId?: ID;
  facility?: string;
  reason: string;
  diagnosis?: string;
  prescription: PrescriptionItem[];
  /** Tests ordered or done, free text. */
  tests?: string;
  notes?: string;
  followUp?: ISODate;
  /** Who wrote it: the patient, or a doctor through an access code. */
  recordedBy: 'patient' | 'doctor';
}

/** A repeating check-up, e.g. an eye exam every 6 months. */
export interface RecurringCheckup {
  id: ID;
  title: string;
  intervalMonths: number;
  /** Doctor search hint: a specialty id from the directory, or free text. */
  specialtyId?: string;
  searchHint?: string;
  lastDone?: ISODate;
  /** First due date when it has never been done. */
  startOn: ISODate;
}

/** A medicine the patient takes every day at fixed times. */
export interface Medication {
  id: ID;
  name: string;
  dose?: string;
  /** "HH:MM", sorted. */
  times: string[];
  startOn: ISODate;
  endOn?: ISODate;
  notes?: string;
}

/** One taken dose: medicine + day + scheduled time. */
export interface DoseTaken {
  medicationId: ID;
  date: ISODate;
  time: string;
}

export interface Measurement {
  id: ID;
  date: ISODate;
  weightKg?: number;
  heightCm?: number;
  bpSystolic?: number;
  bpDiastolic?: number;
  /** Blood sugar, mmol/L. */
  sugar?: number;
}

export type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface FoodEntry {
  id: ID;
  date: ISODate;
  meal: Meal;
  item: string;
  kcal?: number;
}

export interface ExerciseEntry {
  id: ID;
  date: ISODate;
  kind: string;
  minutes: number;
}

/** 1 = very low … 5 = very good. */
export type Mood = 1 | 2 | 3 | 4 | 5;

export interface MoodEntry {
  date: ISODate;
  mood: Mood;
  note?: string;
}

/**
 * A short-lived code the patient gives a doctor so the doctor can open the
 * record. Prototype only: everything stays on this device. With a backend the
 * server issues and checks the code, and only verified doctors can use it.
 */
export interface AccessGrant {
  code: string;
  createdAt: string;
  expiresAt: string;
  /** Lets the doctor add a visit with diagnosis and prescription. */
  canAddVisit: boolean;
  revoked?: boolean;
}

export interface AccessEvent {
  at: string;
  code: string;
  doctorName: string;
  action: 'viewed' | 'added-visit';
}

export type FitnessGoal = 'lose' | 'gain' | 'fit';
export type ActivityLevel = 'low' | 'medium' | 'high';

/** A personal fitness plan: goal, target weight and how many days a week to train. */
export interface FitnessPlan {
  goal: FitnessGoal;
  targetWeightKg?: number;
  activity: ActivityLevel;
  /** Training days per week, 3–6. */
  daysPerWeek: number;
  startedOn: ISODate;
  /** The person's own meal plan (e.g. from a nutritionist), per meal. A note, not tracking. */
  mealNotes?: Partial<Record<MealSlot, string>>;
  mealSource?: 'nutritionist' | 'own';
  /** The person's own repeating exercises. */
  routine?: RoutineItem[];
  /** Show the app's suggested workout too (default true). */
  suggested?: boolean;
}

export interface RoutineItem {
  id: string;
  name: string;
  /** "20 min", "3 × 10", "15 reps". */
  amount: string;
  /** JS weekdays (0 = Sunday); empty = every day. */
  days: number[];
  startOn: ISODate;
  /** Last day (inclusive); none = until stopped. */
  endOn?: ISODate;
}

export type MealSlot = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export interface WorkoutEdit {
  added: { id: string; name: string; amount: string }[];
  removed: string[];
}

/** One ticked item of the day's workout. */
export interface WorkoutDone {
  date: ISODate;
  itemId: string;
}

export interface HealthRecord {
  allergies: Allergy[];
  conditions: Condition[];
  visits: MedicalVisit[];
  checkups: RecurringCheckup[];
  medications: Medication[];
  dosesTaken: DoseTaken[];
  measurements: Measurement[];
  food: FoodEntry[];
  exercise: ExerciseEntry[];
  /** Glasses of water per day. */
  water: Record<ISODate, number>;
  moods: MoodEntry[];
  savedTips: string[];
  fitness?: FitnessPlan;
  workoutsDone: WorkoutDone[];
  /** Per-day changes to the planned workout: exercises added or taken out. */
  workoutEdits?: Record<ISODate, WorkoutEdit>;
  grants: AccessGrant[];
  accessLog: AccessEvent[];
  /** True once the free-text profile fields were copied in. */
  importedFromProfile?: boolean;
}

export const EMPTY_HEALTH_RECORD: HealthRecord = {
  allergies: [],
  conditions: [],
  visits: [],
  checkups: [],
  medications: [],
  dosesTaken: [],
  measurements: [],
  food: [],
  exercise: [],
  water: {},
  moods: [],
  savedTips: [],
  workoutsDone: [],
  grants: [],
  accessLog: [],
};
