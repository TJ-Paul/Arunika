import { describe, expect, it } from 'vitest';
import { createGrant, findLiveGrant, minutesLeft } from './access';
import { checkMedicine, checkPrescription } from './allergyCheck';
import { bmi, bmiCategory, healthyWeightRange, latestMeasurements } from './body';
import { addMonths, checkupStatus } from './checkups';
import { tipOfTheDay, TIPS } from './content';
import { adherence, dosesFor, timesFromNotation } from './meds';
import type { Allergy, Medication, RecurringCheckup } from './types';

const allergy = (substance: string): Allergy => ({ id: substance, substance, severity: 'severe' });

describe('allergy check', () => {
  it('flags every drug in a group the patient is allergic to', () => {
    const [c] = checkMedicine('Amoxicillin 500 mg', [allergy('Penicillin')]);
    expect(c.level).toBe('avoid');
    expect(c.groupId).toBe('penicillin');
  });

  it('works when the allergy names one drug of the group', () => {
    expect(checkMedicine('Ampicillin', [allergy('amoxicillin')])[0].level).toBe('avoid');
  });

  it('gives a caution for cross-reacting groups', () => {
    expect(checkMedicine('Cefixime 200 mg', [allergy('penicillin')])[0].level).toBe('caution');
  });

  it('matches a direct name that is in no group', () => {
    expect(checkMedicine('Paracetamol 500mg', [allergy('paracetamol')])[0].level).toBe('avoid');
  });

  it('stays quiet for unrelated medicines and food allergies', () => {
    expect(checkPrescription(['Paracetamol', 'Omeprazole'], [allergy('penicillin'), allergy('peanuts')])).toEqual([]);
  });
});

describe('BMI', () => {
  it('computes and categorises with Asian cut-offs', () => {
    expect(bmi(70, 170)).toBe(24.2);
    expect(bmiCategory(24.2)).toBe('over');
    expect(bmiCategory(22.9)).toBe('healthy');
    expect(bmiCategory(27.5)).toBe('obese');
    expect(bmiCategory(18.4)).toBe('under');
  });

  it('gives a healthy weight range', () => {
    expect(healthyWeightRange(170)).toEqual([53, 66]);
  });

  it('takes the latest value of each field', () => {
    const latest = latestMeasurements([
      { id: '1', date: '2026-11-01', weightKg: 80, heightCm: 170 },
      { id: '2', date: '2026-12-01', weightKg: 78 },
    ]);
    expect(latest).toMatchObject({ weightKg: 78, heightCm: 170, date: '2026-12-01' });
  });
});

describe('check-ups', () => {
  it('adds months without overflowing short months', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2026-06-15', 6)).toBe('2026-12-15');
  });

  it('is due 6 months after the last one', () => {
    const eye: RecurringCheckup = {
      id: 'e',
      title: 'Eye',
      intervalMonths: 6,
      startOn: '2026-01-01',
      lastDone: '2026-06-10',
    };
    expect(checkupStatus(eye, '2026-12-01')).toMatchObject({ due: '2026-12-10', status: 'due-soon' });
    expect(checkupStatus(eye, '2026-12-20').status).toBe('overdue');
    expect(checkupStatus(eye, '2026-10-01').status).toBe('upcoming');
  });
});

describe('daily medicines', () => {
  const med: Medication = { id: 'm', name: 'Metformin', times: ['08:00', '21:00'], startOn: '2026-12-01' };

  it('lists the day’s doses and which are taken', () => {
    const doses = dosesFor('2026-12-02', [med], [{ medicationId: 'm', date: '2026-12-02', time: '08:00' }]);
    expect(doses.map((d) => [d.time, d.taken])).toEqual([
      ['08:00', true],
      ['21:00', false],
    ]);
    expect(dosesFor('2026-11-30', [med], [])).toEqual([]);
  });

  it('computes adherence over recent days', () => {
    const taken = [
      { medicationId: 'm', date: '2026-12-01', time: '08:00' },
      { medicationId: 'm', date: '2026-12-01', time: '21:00' },
      { medicationId: 'm', date: '2026-12-02', time: '08:00' },
    ];
    expect(adherence('2026-12-02', 7, [med], taken)).toBe(0.75);
  });

  it('reads the 1+0+1 notation', () => {
    expect(timesFromNotation('1+0+1')).toEqual(['08:00', '21:00']);
    expect(timesFromNotation('twice daily')).toBeUndefined();
  });
});

describe('doctor access codes', () => {
  it('works for 30 minutes and not after revoking', () => {
    const now = new Date('2026-12-04T10:00:00Z');
    const grant = createGrant(now, false, '123456');
    expect(findLiveGrant([grant], '123456', new Date('2026-12-04T10:29:00Z'))).toBe(grant);
    expect(findLiveGrant([grant], '123456', new Date('2026-12-04T10:31:00Z'))).toBeUndefined();
    expect(findLiveGrant([{ ...grant, revoked: true }], '123456', now)).toBeUndefined();
    expect(findLiveGrant([grant], '654321', now)).toBeUndefined();
    expect(minutesLeft(grant, now)).toBe(30);
  });
});

describe('tip of the day', () => {
  it('is stable within a day and changes the next', () => {
    expect(tipOfTheDay('2026-12-04')).toBe(tipOfTheDay('2026-12-04'));
    expect(tipOfTheDay('2026-12-05')).not.toBe(tipOfTheDay('2026-12-04'));
    expect(TIPS).toContain(tipOfTheDay('2026-12-04', 3));
  });
});
