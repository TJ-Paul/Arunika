/**
 * Fitness plan: daily calorie and protein targets, a meal split, and a weekly
 * workout made only of home exercises (no gym needed).
 *
 * Calories use the Mifflin–St Jeor equation (Mifflin et al., 1990) times a
 * standard activity factor, then a gentle deficit or surplus for the goal.
 * General guidance for healthy adults, not a medical diet.
 */
import { parseDate, type ISODate } from '@/lib/dates';
import type { Gender } from '../types';
import type { ActivityLevel, FitnessGoal, FitnessPlan, RoutineItem, WorkoutDone, WorkoutEdit } from './types';

const ACTIVITY_FACTOR: Record<ActivityLevel, number> = { low: 1.375, medium: 1.55, high: 1.725 };
const GOAL_KCAL: Record<FitnessGoal, number> = { lose: -500, gain: 300, fit: 0 };
const PROTEIN_PER_KG: Record<FitnessGoal, number> = { lose: 1.6, gain: 1.8, fit: 1.2 };
/** Safe weekly change: about 0.5 kg down or 0.25 kg up. */
const KG_PER_WEEK: Record<FitnessGoal, number> = { lose: 0.5, gain: 0.25, fit: 0 };

const round50 = (n: number) => Math.round(n / 50) * 50;

export function ageOn(dob: ISODate | undefined, day: ISODate): number {
  if (!dob) return 30;
  const a = parseDate(dob);
  const b = parseDate(day);
  let age = b.getFullYear() - a.getFullYear();
  if (b.getMonth() < a.getMonth() || (b.getMonth() === a.getMonth() && b.getDate() < a.getDate())) age--;
  return Math.max(age, 0);
}

/** Resting energy (kcal/day), Mifflin–St Jeor. */
export function bmr(gender: Gender | undefined, weightKg: number, heightCm: number, age: number): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return base + (gender === 'male' ? 5 : gender === 'female' ? -161 : -78);
}

export interface NutritionTargets {
  kcal: number;
  proteinG: number;
  /** kcal per meal, adds up to `kcal`. */
  meals: { breakfast: number; lunch: number; snack: number; dinner: number };
  waterGlasses: number;
}

export function nutritionTargets(
  plan: FitnessPlan,
  person: { gender?: Gender; weightKg: number; heightCm: number; age: number },
): NutritionTargets {
  const maintain = bmr(person.gender, person.weightKg, person.heightCm, person.age) * ACTIVITY_FACTOR[plan.activity];
  const floor = person.gender === 'male' ? 1500 : 1200;
  const kcal = round50(Math.max(floor, maintain + GOAL_KCAL[plan.goal]));
  const breakfast = round50(kcal * 0.25);
  const lunch = round50(kcal * 0.35);
  const snack = round50(kcal * 0.1);
  return {
    kcal,
    proteinG: Math.round(PROTEIN_PER_KG[plan.goal] * person.weightKg),
    meals: { breakfast, lunch, snack, dinner: kcal - breakfast - lunch - snack },
    waterGlasses: plan.activity === 'high' ? 10 : 8,
  };
}

/** Weeks to reach the target weight at a safe pace; undefined when there is no target or goal is "fit". */
export function weeksToTarget(plan: FitnessPlan, weightKg: number): number | undefined {
  if (!plan.targetWeightKg || plan.goal === 'fit') return undefined;
  const diff = plan.goal === 'lose' ? weightKg - plan.targetWeightKg : plan.targetWeightKg - weightKg;
  return diff <= 0 ? 0 : Math.ceil(diff / KG_PER_WEEK[plan.goal]);
}

/** Exercise ids are i18n key suffixes (fitness.ex.<id>). */
export interface WorkoutItem {
  id: string;
  /** Sets × reps or minutes, language-neutral. */
  amount: string;
  minutes: number;
  /** Set for exercises the person added themself (shown as typed). */
  name?: string;
}

export type SessionKind = 'cardio' | 'lower' | 'upper' | 'hiit';

const SESSIONS: Record<SessionKind, WorkoutItem[]> = {
  cardio: [
    { id: 'walk', amount: '40 min', minutes: 40 },
    { id: 'skip', amount: '10 min', minutes: 10 },
    { id: 'stretch', amount: '10 min', minutes: 10 },
  ],
  lower: [
    { id: 'squat', amount: '4 × 12', minutes: 10 },
    { id: 'lunge', amount: '3 × 10', minutes: 8 },
    { id: 'plank', amount: '3 × 40s', minutes: 5 },
    { id: 'stretch', amount: '10 min', minutes: 10 },
  ],
  upper: [
    { id: 'pushup', amount: '4 × 10', minutes: 10 },
    { id: 'dip', amount: '3 × 10', minutes: 8 },
    { id: 'situp', amount: '3 × 15', minutes: 8 },
    { id: 'stretch', amount: '10 min', minutes: 10 },
  ],
  hiit: [
    { id: 'jog', amount: '20 min', minutes: 20 },
    { id: 'skip', amount: '10 min', minutes: 10 },
    { id: 'plank', amount: '3 × 30s', minutes: 5 },
  ],
};

const ROTATION: Record<FitnessGoal, SessionKind[]> = {
  lose: ['cardio', 'lower', 'hiit', 'upper', 'cardio', 'hiit'],
  gain: ['upper', 'lower', 'cardio', 'upper', 'lower', 'hiit'],
  fit: ['cardio', 'upper', 'lower', 'hiit', 'cardio', 'upper'],
};

/**
 * Training days, picked in this order so they spread across the week.
 * Friday (5) is the weekly rest day in Bangladesh, so it is never used.
 * Days are JS weekdays: 0 = Sunday … 6 = Saturday.
 */
const DAY_ORDER = [6, 1, 3, 0, 2, 4];
/** The week as Bangladesh counts it, Saturday first. */
export const WEEK = [6, 0, 1, 2, 3, 4, 5];

/** The session for each weekday (undefined = rest day). */
export function weeklyPlan(plan: FitnessPlan): Record<number, SessionKind | undefined> {
  const n = Math.min(6, Math.max(3, plan.daysPerWeek));
  const days = DAY_ORDER.slice(0, n).sort((a, b) => WEEK.indexOf(a) - WEEK.indexOf(b));
  const out: Record<number, SessionKind | undefined> = {};
  days.forEach((d, i) => (out[d] = ROTATION[plan.goal][i]));
  return out;
}

export function sessionFor(
  plan: FitnessPlan,
  day: ISODate,
  edits?: Record<ISODate, WorkoutEdit>,
): { kind?: SessionKind; items: WorkoutItem[] } {
  const weekday = parseDate(day).getDay();
  const kind = plan.suggested === false ? undefined : weeklyPlan(plan)[weekday];
  const edit = edits?.[day];
  const routine = (plan.routine ?? [])
    .filter((r) => routineOn(r, day))
    .map((r) => ({ id: r.id, name: r.name, amount: r.amount, minutes: 0 }));
  const planned = [...(kind ? SESSIONS[kind] : []), ...routine].filter((it) => !edit?.removed.includes(it.id));
  const added = (edit?.added ?? []).map((a) => ({ ...a, minutes: 0 }));
  return { kind, items: [...planned, ...added] };
}

/** Whether a repeating exercise falls on this day. */
export function routineOn(r: RoutineItem, day: ISODate): boolean {
  if (day < r.startOn || (r.endOn && day > r.endOn)) return false;
  return r.days.length === 0 || r.days.includes(parseDate(day).getDay());
}

/** Training days in a row (up to today) where every item was ticked; rest days don't break it. */
export function workoutStreak(
  plan: FitnessPlan,
  done: WorkoutDone[],
  today: ISODate,
  edits?: Record<ISODate, WorkoutEdit>,
): number {
  let streak = 0;
  const d = parseDate(today);
  for (let i = 0; i < 60; i++) {
    const iso = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i);
    const day = `${iso.getFullYear()}-${String(iso.getMonth() + 1).padStart(2, '0')}-${String(iso.getDate()).padStart(2, '0')}`;
    const { items } = sessionFor(plan, day, edits);
    if (items.length === 0) continue;
    const complete = items.every((it) => done.some((w) => w.date === day && w.itemId === it.id));
    if (complete) streak++;
    else if (i > 0) break; // today may still be in progress
  }
  return streak;
}
