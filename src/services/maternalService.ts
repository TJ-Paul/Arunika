/**
 * Mother & Newborn module: pregnancy, ANC/PNC visits, children, growth and
 * vaccines for the current patient. All rules live in domain/maternal; this
 * service only loads, validates and saves.
 */
import { dueDateFromLmp } from '@/domain/maternal/pregnancy';
import { isTime } from '@/domain/health/meds';
import type {
  CareVisit,
  Child,
  ChildMedication,
  GrowthEntry,
  MaternalRecord,
  Pregnancy,
} from '@/domain/maternal/types';
import type { ID } from '@/domain/types';
import { daysBetween, today, type ISODate } from '@/lib/dates';
import { newId } from '@/lib/id';
import type { MaternalRepository } from './repositories/contracts';

export class MaternalValidationError extends Error {}

const fail = (message: string): never => {
  throw new MaternalValidationError(message);
};

export function createMaternalService(repo: MaternalRepository) {
  /** Load → change → save, so every write starts from the latest data. */
  async function update(patientId: ID, change: (r: MaternalRecord) => MaternalRecord) {
    const next = change(await repo.load(patientId));
    await repo.save(patientId, next);
    return next;
  }

  return {
    load: (patientId: ID) => repo.load(patientId),
    /** Puts back an earlier copy of the record (used by Undo). */
    async restore(patientId: ID, record: MaternalRecord) {
      await repo.save(patientId, record);
      return record;
    },

    /** The pregnancy currently being tracked (not yet ended), if any. */
    activePregnancy: (r: MaternalRecord) => r.pregnancies.find((p) => !p.endedOn),

    startPregnancy(patientId: ID, input: { lmp: ISODate; edd?: ISODate; riskNotes?: string }) {
      const daysSinceLmp = daysBetween(input.lmp, today());
      if (daysSinceLmp < 0) fail('The last period date can’t be in the future.');
      if (daysSinceLmp > 300) fail('That date is more than 43 weeks ago. Please check it.');
      const pregnancy: Pregnancy = {
        id: newId('preg'),
        lmp: input.lmp,
        edd: input.edd || dueDateFromLmp(input.lmp),
        riskNotes: input.riskNotes?.trim() || undefined,
      };
      return update(patientId, (r) => {
        if (r.pregnancies.some((p) => !p.endedOn)) fail('A pregnancy is already being tracked.');
        return { ...r, pregnancies: [...r.pregnancies, pregnancy] };
      });
    },

    updatePregnancy(patientId: ID, id: ID, changes: Partial<Pick<Pregnancy, 'edd' | 'riskNotes'>>) {
      return update(patientId, (r) => ({
        ...r,
        pregnancies: r.pregnancies.map((p) => (p.id === id ? { ...p, ...changes } : p)),
      }));
    },

    /** Ends the pregnancy and, optionally, registers the baby linked to it. */
    endPregnancy(patientId: ID, id: ID, input: { date: ISODate; baby?: Omit<Child, 'id' | 'pregnancyId' | 'dob'> }) {
      return update(patientId, (r) => ({
        ...r,
        pregnancies: r.pregnancies.map((p) => (p.id === id ? { ...p, endedOn: input.date } : p)),
        children: input.baby
          ? [...r.children, { ...input.baby, id: newId('child'), dob: input.date, pregnancyId: id }]
          : r.children,
      }));
    },

    addVisit(patientId: ID, visit: Omit<CareVisit, 'id'>) {
      if (daysBetween(visit.date, today()) < 0) fail('The visit date can’t be in the future.');
      return update(patientId, (r) => ({ ...r, visits: [...r.visits, { ...visit, id: newId('visit') }] }));
    },

    removeVisit: (patientId: ID, id: ID) =>
      update(patientId, (r) => ({ ...r, visits: r.visits.filter((v) => v.id !== id) })),

    addChild(patientId: ID, child: Omit<Child, 'id'>) {
      if (!child.name.trim()) fail('Please enter the child’s name.');
      if (daysBetween(child.dob, today()) < 0) fail('Date of birth can’t be in the future.');
      return update(patientId, (r) => ({
        ...r,
        children: [...r.children, { ...child, name: child.name.trim(), id: newId('child') }],
      }));
    },

    addGrowth(patientId: ID, entry: Omit<GrowthEntry, 'id'>) {
      if (!(entry.weightKg > 0 && entry.weightKg < 40)) fail('Please enter a weight in kg (e.g. 6.5).');
      return update(patientId, (r) => ({ ...r, growth: [...r.growth, { ...entry, id: newId('growth') }] }));
    },

    removeGrowth: (patientId: ID, id: ID) =>
      update(patientId, (r) => ({ ...r, growth: r.growth.filter((g) => g.id !== id) })),

    markDose(patientId: ID, childId: ID, doseId: string, givenOn: ISODate) {
      if (daysBetween(givenOn, today()) < 0) fail('The vaccination date can’t be in the future.');
      return update(patientId, (r) => {
        const child = r.children.find((c) => c.id === childId);
        if (child && daysBetween(child.dob, givenOn) < 0)
          fail('The vaccination date can’t be before the date of birth.');
        return {
          ...r,
          doses: [
            ...r.doses.filter((d) => !(d.childId === childId && d.doseId === doseId)),
            { childId, doseId, givenOn },
          ],
        };
      });
    },

    // ---------- Baby's medicines ----------

    addChildMed(patientId: ID, med: Omit<ChildMedication, 'id' | 'times'> & { times: string[] }) {
      if (!med.name.trim()) fail('Please enter the medicine name.');
      const times = [...new Set(med.times.map((x) => x.trim()).filter(isTime))].sort();
      if (times.length === 0) fail('Add at least one time, like 08:00.');
      if (med.endOn && med.endOn < med.startOn) fail('The end date can’t be before the start date.');
      return update(patientId, (r) => ({
        ...r,
        childMeds: [...r.childMeds, { ...med, name: med.name.trim(), times, id: newId('cmed') }],
      }));
    },

    removeChildMed: (patientId: ID, id: ID) =>
      update(patientId, (r) => ({
        ...r,
        childMeds: r.childMeds.filter((m) => m.id !== id),
        childDosesTaken: r.childDosesTaken.filter((d) => d.medicationId !== id),
      })),

    toggleChildDose: (patientId: ID, medicationId: ID, date: ISODate, time: string) =>
      update(patientId, (r) => {
        const match = (d: { medicationId: ID; date: ISODate; time: string }) =>
          d.medicationId === medicationId && d.date === date && d.time === time;
        return {
          ...r,
          childDosesTaken: r.childDosesTaken.some(match)
            ? r.childDosesTaken.filter((d) => !match(d))
            : [...r.childDosesTaken, { medicationId, date, time }],
        };
      }),

    unmarkDose: (patientId: ID, childId: ID, doseId: string) =>
      update(patientId, (r) => ({
        ...r,
        doses: r.doses.filter((d) => !(d.childId === childId && d.doseId === doseId)),
      })),
  };
}

export type MaternalService = ReturnType<typeof createMaternalService>;
