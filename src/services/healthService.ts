/**
 * Personal health record: visits and prescriptions, allergies, conditions,
 * check-ups, daily medicines, measurements, lifestyle logs and doctor access.
 * Rules live in domain/health; this service validates, loads and saves.
 */
import { createGrant, findLiveGrant } from '@/domain/health/access';
import {
  EMPTY_HEALTH_RECORD,
  type Allergy,
  type Condition,
  type ExerciseEntry,
  type FitnessPlan,
  type MealSlot,
  type FoodEntry,
  type HealthRecord,
  type MedicalVisit,
  type Measurement,
  type Medication,
  type Mood,
  type RecurringCheckup,
} from '@/domain/health/types';
import { isTime } from '@/domain/health/meds';
import type { ID, PatientProfile } from '@/domain/types';
import { daysBetween, today, type ISODate } from '@/lib/dates';
import { newId } from '@/lib/id';
import type { HealthRepository } from './repositories/contracts';

export class HealthValidationError extends Error {}

const fail = (message: string): never => {
  throw new HealthValidationError(message);
};
const notFuture = (d: ISODate, message: string) => daysBetween(d, today()) < 0 && fail(message);
const splitList = (s?: string) =>
  (s ?? '')
    .split(/[,;\n]/)
    .map((x) => x.trim())
    .filter(Boolean);
const samePhone = (a: string, b: string) => a.replace(/\D/g, '').slice(-10) === b.replace(/\D/g, '').slice(-10);

export function createHealthService(repo: HealthRepository) {
  async function update(patientId: ID, change: (r: HealthRecord) => HealthRecord) {
    const next = change(await repo.load(patientId));
    await repo.save(patientId, next);
    return next;
  }

  return {
    load: (patientId: ID) => repo.load(patientId),
    /** Puts back an earlier copy of the record (used by Undo). */
    async restore(patientId: ID, record: HealthRecord) {
      await repo.save(patientId, record);
      return record;
    },

    /** One-time copy of the profile's free-text allergies and conditions into the structured record. */
    importFromProfile(profile: PatientProfile) {
      return update(profile.id, (r) =>
        r.importedFromProfile
          ? r
          : {
              ...r,
              importedFromProfile: true,
              allergies: [
                ...r.allergies,
                ...splitList(profile.allergies).map((substance) => ({
                  id: newId('alg'),
                  substance,
                  severity: 'moderate' as const,
                })),
              ],
              conditions: [
                ...r.conditions,
                ...splitList(profile.conditions).map((name) => ({ id: newId('cond'), name })),
              ],
            },
      );
    },

    addAllergy(patientId: ID, a: Omit<Allergy, 'id'>) {
      if (!a.substance.trim()) fail('Please enter what you are allergic to.');
      return update(patientId, (r) => ({
        ...r,
        allergies: [...r.allergies, { ...a, substance: a.substance.trim(), id: newId('alg') }],
      }));
    },
    removeAllergy: (patientId: ID, id: ID) =>
      update(patientId, (r) => ({ ...r, allergies: r.allergies.filter((a) => a.id !== id) })),

    addCondition(patientId: ID, c: Omit<Condition, 'id'>) {
      if (!c.name.trim()) fail('Please enter the condition.');
      return update(patientId, (r) => ({
        ...r,
        conditions: [...r.conditions, { ...c, name: c.name.trim(), id: newId('cond') }],
      }));
    },
    removeCondition: (patientId: ID, id: ID) =>
      update(patientId, (r) => ({ ...r, conditions: r.conditions.filter((c) => c.id !== id) })),

    addVisit(patientId: ID, v: Omit<MedicalVisit, 'id'>) {
      if (!v.doctorName.trim()) fail('Please enter the doctor’s name.');
      if (!v.reason.trim()) fail('Please enter the reason for the visit.');
      notFuture(v.date, 'The visit date can’t be in the future.');
      const visit: MedicalVisit = {
        ...v,
        id: newId('mv'),
        prescription: v.prescription.filter((p) => p.medicine.trim()),
      };
      return update(patientId, (r) => ({ ...r, visits: [...r.visits, visit] }));
    },
    removeVisit: (patientId: ID, id: ID) =>
      update(patientId, (r) => ({ ...r, visits: r.visits.filter((v) => v.id !== id) })),

    addCheckup(patientId: ID, c: Omit<RecurringCheckup, 'id'>) {
      if (!c.title.trim()) fail('Please name the check-up.');
      if (!(c.intervalMonths >= 1 && c.intervalMonths <= 60)) fail('Repeat every 1 to 60 months.');
      if (c.lastDone) notFuture(c.lastDone, 'The last check-up date can’t be in the future.');
      return update(patientId, (r) => ({ ...r, checkups: [...r.checkups, { ...c, id: newId('chk') }] }));
    },
    markCheckupDone(patientId: ID, id: ID, date: ISODate) {
      notFuture(date, 'The last check-up date can’t be in the future.');
      return update(patientId, (r) => ({
        ...r,
        checkups: r.checkups.map((c) => (c.id === id ? { ...c, lastDone: date } : c)),
      }));
    },
    removeCheckup: (patientId: ID, id: ID) =>
      update(patientId, (r) => ({ ...r, checkups: r.checkups.filter((c) => c.id !== id) })),

    addMedication(patientId: ID, m: Omit<Medication, 'id'>) {
      if (!m.name.trim()) fail('Please enter the medicine name.');
      if (m.times.length === 0 || !m.times.every(isTime)) fail('Add at least one time, like 08:00.');
      if (m.endOn && m.endOn < m.startOn) fail('The end date can’t be before the start date.');
      const times = [...new Set(m.times)].sort();
      return update(patientId, (r) => ({
        ...r,
        medications: [...r.medications, { ...m, name: m.name.trim(), times, id: newId('med') }],
      }));
    },
    stopMedication: (patientId: ID, id: ID, on: ISODate) =>
      update(patientId, (r) => ({
        ...r,
        medications: r.medications.map((m) => (m.id === id ? { ...m, endOn: on } : m)),
      })),
    removeMedication: (patientId: ID, id: ID) =>
      update(patientId, (r) => ({
        ...r,
        medications: r.medications.filter((m) => m.id !== id),
        dosesTaken: r.dosesTaken.filter((d) => d.medicationId !== id),
      })),
    toggleDose: (patientId: ID, medicationId: ID, date: ISODate, time: string) =>
      update(patientId, (r) => {
        const match = (d: { medicationId: ID; date: ISODate; time: string }) =>
          d.medicationId === medicationId && d.date === date && d.time === time;
        return {
          ...r,
          dosesTaken: r.dosesTaken.some(match)
            ? r.dosesTaken.filter((d) => !match(d))
            : [...r.dosesTaken, { medicationId, date, time }],
        };
      }),

    addMeasurement(patientId: ID, m: Omit<Measurement, 'id'>) {
      const { weightKg: w, heightCm: h, bpSystolic: s, bpDiastolic: d, sugar } = m;
      if ([w, h, s, d, sugar].every((v) => v === undefined)) fail('Enter at least one measurement.');
      if (w !== undefined && !(w >= 2 && w <= 300)) fail('Please enter a weight in kg (e.g. 62.5).');
      if (h !== undefined && !(h >= 40 && h <= 250)) fail('Please enter a height in cm (e.g. 160).');
      if ((s === undefined) !== (d === undefined)) fail('Enter both blood pressure numbers, like 120 / 80.');
      if (s !== undefined && d !== undefined && !(s > d && s <= 300 && d >= 30))
        fail('That blood pressure doesn’t look right. Please check it.');
      if (sugar !== undefined && !(sugar >= 1 && sugar <= 40)) fail('Enter blood sugar in mmol/L (e.g. 6.1).');
      notFuture(m.date, 'The date can’t be in the future.');
      return update(patientId, (r) => ({ ...r, measurements: [...r.measurements, { ...m, id: newId('ms') }] }));
    },
    removeMeasurement: (patientId: ID, id: ID) =>
      update(patientId, (r) => ({ ...r, measurements: r.measurements.filter((m) => m.id !== id) })),

    addFood(patientId: ID, f: Omit<FoodEntry, 'id'>) {
      if (!f.item.trim()) fail('Please enter what you ate.');
      return update(patientId, (r) => ({ ...r, food: [...r.food, { ...f, item: f.item.trim(), id: newId('food') }] }));
    },
    removeFood: (patientId: ID, id: ID) =>
      update(patientId, (r) => ({ ...r, food: r.food.filter((f) => f.id !== id) })),

    addExercise(patientId: ID, e: Omit<ExerciseEntry, 'id'>) {
      if (!e.kind.trim()) fail('Please enter the activity.');
      if (!(e.minutes > 0 && e.minutes <= 600)) fail('Enter the minutes (1–600).');
      return update(patientId, (r) => ({ ...r, exercise: [...r.exercise, { ...e, id: newId('ex') }] }));
    },
    removeExercise: (patientId: ID, id: ID) =>
      update(patientId, (r) => ({ ...r, exercise: r.exercise.filter((e) => e.id !== id) })),

    setWater: (patientId: ID, date: ISODate, glasses: number) =>
      update(patientId, (r) => ({ ...r, water: { ...r.water, [date]: Math.max(0, Math.min(30, glasses)) } })),

    setMood: (patientId: ID, date: ISODate, mood: Mood) =>
      update(patientId, (r) => ({ ...r, moods: [...r.moods.filter((m) => m.date !== date), { date, mood }] })),

    toggleSavedTip: (patientId: ID, tipId: string) =>
      update(patientId, (r) => ({
        ...r,
        savedTips: r.savedTips.includes(tipId) ? r.savedTips.filter((t) => t !== tipId) : [...r.savedTips, tipId],
      })),

    // ---------- Fitness plan ----------

    setFitnessPlan(patientId: ID, plan: Omit<FitnessPlan, 'startedOn'>) {
      if (plan.daysPerWeek < 3 || plan.daysPerWeek > 6) fail('Choose 3 to 6 training days a week.');
      if (plan.targetWeightKg !== undefined && !(plan.targetWeightKg > 25 && plan.targetWeightKg < 250))
        fail('Please enter a weight in kg (e.g. 62.5).');
      if (plan.routine?.some((x) => !x.name.trim())) fail('Please enter an exercise.');
      if (plan.routine) {
        plan = {
          ...plan,
          routine: plan.routine.map((x) => ({ ...x, name: x.name.trim().slice(0, 60), amount: x.amount.slice(0, 30) })),
        };
      }
      return update(patientId, (r) => ({
        ...r,
        fitness: { ...r.fitness, ...plan, startedOn: r.fitness?.startedOn ?? today() },
      }));
    },

    /** Saves the person's own meal plan; empty notes go back to the suggestions. */
    setMealNotes(patientId: ID, notes: Partial<Record<MealSlot, string>>, source: 'nutritionist' | 'own') {
      const clean = Object.fromEntries(
        Object.entries(notes)
          .map(([k, v]) => [k, (v ?? '').trim().slice(0, 300)])
          .filter(([, v]) => v),
      ) as Partial<Record<MealSlot, string>>;
      return update(patientId, (r) => {
        if (!r.fitness) fail('Set up a fitness plan first.');
        const empty = Object.keys(clean).length === 0;
        return { ...r, fitness: { ...r.fitness!, mealNotes: empty ? undefined : clean, mealSource: empty ? undefined : source } };
      });
    },

    clearFitnessPlan: (patientId: ID) => update(patientId, (r) => ({ ...r, fitness: undefined })),

    toggleWorkout: (patientId: ID, date: ISODate, itemId: string) =>
      update(patientId, (r) => {
        const done = r.workoutsDone ?? [];
        const match = (w: { date: ISODate; itemId: string }) => w.date === date && w.itemId === itemId;
        return {
          ...r,
          workoutsDone: done.some(match) ? done.filter((w) => !match(w)) : [...done, { date, itemId }],
        };
      }),

    addWorkoutItem(patientId: ID, date: ISODate, name: string, amount: string) {
      const n = name.trim().slice(0, 60);
      if (!n) fail('Please enter an exercise.');
      return update(patientId, (r) => {
        const edits = r.workoutEdits ?? {};
        const e = edits[date] ?? { added: [], removed: [] };
        const item = { id: newId('wx'), name: n, amount: amount.trim().slice(0, 30) };
        return { ...r, workoutEdits: { ...edits, [date]: { ...e, added: [...e.added, item] } } };
      });
    },

    removeWorkoutItem: (patientId: ID, date: ISODate, itemId: string) =>
      update(patientId, (r) => {
        const edits = r.workoutEdits ?? {};
        const e = edits[date] ?? { added: [], removed: [] };
        const isAdded = e.added.some((a) => a.id === itemId);
        const next = isAdded
          ? { ...e, added: e.added.filter((a) => a.id !== itemId) }
          : { ...e, removed: [...e.removed, itemId] };
        return {
          ...r,
          workoutEdits: { ...edits, [date]: next },
          workoutsDone: (r.workoutsDone ?? []).filter((w) => !(w.date === date && w.itemId === itemId)),
        };
      }),

    // ---------- Doctor access ----------

    createAccessCode: (patientId: ID, canAddVisit: boolean) =>
      update(patientId, (r) => ({ ...r, grants: [createGrant(new Date(), canAddVisit), ...r.grants].slice(0, 20) })),

    revokeAccessCode: (patientId: ID, code: string) =>
      update(patientId, (r) => ({
        ...r,
        grants: r.grants.map((g) => (g.code === code ? { ...g, revoked: true } : g)),
      })),

    /**
     * What a doctor gets after entering the patient's mobile number and code.
     * Fails the same way for a wrong number or a wrong code, so neither can be
     * guessed separately. Every successful opening is logged.
     */
    async openAsDoctor(
      profile: PatientProfile | undefined,
      input: { phone: string; code: string; doctorName: string },
    ) {
      if (!input.doctorName.trim()) fail('Please enter your name.');
      const record = profile ? await repo.load(profile.id) : EMPTY_HEALTH_RECORD;
      const grant =
        profile && samePhone(profile.phone, input.phone)
          ? findLiveGrant(record.grants, input.code, new Date())
          : undefined;
      if (!profile || !grant) {
        return fail('That number and code don’t match an active code. Ask the patient for a new one.');
      }
      const next = await update(profile.id, (r) => ({
        ...r,
        accessLog: [
          {
            at: new Date().toISOString(),
            code: grant.code,
            doctorName: input.doctorName.trim(),
            action: 'viewed' as const,
          },
          ...r.accessLog,
        ].slice(0, 100),
      }));
      return { record: next, grant };
    },

    /** A doctor with a live code that allows it adds a visit; the code is re-checked. */
    async addVisitAsDoctor(
      patientId: ID,
      code: string,
      doctorName: string,
      v: Omit<MedicalVisit, 'id' | 'recordedBy'>,
    ) {
      const record = await repo.load(patientId);
      const grant = findLiveGrant(record.grants, code, new Date());
      if (!grant) fail('This code has expired or was cancelled. Ask the patient for a new one.');
      if (!grant!.canAddVisit) fail('This code only allows viewing.');
      if (!v.reason.trim()) fail('Please enter the reason for the visit.');
      const visit: MedicalVisit = {
        ...v,
        doctorName: doctorName.trim(),
        recordedBy: 'doctor',
        id: newId('mv'),
        prescription: v.prescription.filter((p) => p.medicine.trim()),
      };
      return update(patientId, (r) => ({
        ...r,
        visits: [...r.visits, visit],
        accessLog: [
          { at: new Date().toISOString(), code, doctorName: doctorName.trim(), action: 'added-visit' as const },
          ...r.accessLog,
        ].slice(0, 100),
      }));
    },
  };
}

export type HealthService = ReturnType<typeof createHealthService>;
