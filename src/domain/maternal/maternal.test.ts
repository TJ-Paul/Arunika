import { describe, expect, it } from 'vitest';
import { ageInMonths, referenceAt, weightBand } from './growth';
import { ancSchedule, bloodPressureLevel, dueDateFromLmp, gestationalAge, isAnaemic } from './pregnancy';
import { vaccineSchedule } from './vaccines';

describe('pregnancy dating', () => {
  it('puts the due date 280 days after the LMP', () => {
    expect(dueDateFromLmp('2026-03-01')).toBe('2026-12-06');
  });

  it('computes weeks, days and trimester', () => {
    const edd = dueDateFromLmp('2026-06-01');
    expect(gestationalAge(edd, '2026-06-01')).toMatchObject({ weeks: 0, days: 0, trimester: 1 });
    expect(gestationalAge(edd, '2026-09-10')).toMatchObject({ weeks: 14, days: 3, trimester: 2 });
  });
});

describe('ANC schedule', () => {
  const edd = dueDateFromLmp('2026-03-01'); // 2026-12-06
  it('marks a contact done when a visit falls in its window', () => {
    const s = ancSchedule(edd, '2026-06-01', ['2026-05-20']); // ~11 weeks
    expect(s[0].status).toBe('done');
    expect(s[1].status).toBe('upcoming');
  });

  it('marks past contacts without a visit as missed', () => {
    const s = ancSchedule(edd, '2026-10-01', []); // ~30 weeks
    expect(s[0].status).toBe('missed');
    expect(s[3].status).toBe('due');
  });
});

describe('blood pressure and haemoglobin rules', () => {
  it('flags high and severe readings', () => {
    expect(bloodPressureLevel(120, 80)).toBe('normal');
    expect(bloodPressureLevel(142, 85)).toBe('high');
    expect(bloodPressureLevel(150, 112)).toBe('severe');
    expect(bloodPressureLevel(undefined, 80)).toBeUndefined();
  });
  it('flags anaemia below 11 g/dL', () => {
    expect(isAnaemic(10.5)).toBe(true);
    expect(isAnaemic(11)).toBe(false);
  });
});

describe('vaccine schedule', () => {
  it('derives given / due / overdue / upcoming', () => {
    const s = vaccineSchedule('2026-09-01', '2026-10-20', [{ childId: 'c', doseId: 'bcg', givenOn: '2026-09-01' }]);
    const byId = Object.fromEntries(s.map((d) => [d.id, d.status]));
    expect(byId['bcg']).toBe('given');
    expect(byId['penta-1']).toBe('due'); // 6 weeks = 13 Oct
    expect(byId['mr-1']).toBe('upcoming');
    const later = vaccineSchedule('2026-01-01', '2026-12-01', []);
    expect(later.find((d) => d.id === 'penta-1')!.status).toBe('overdue');
  });
});

describe('growth reference', () => {
  it('interpolates between table months', () => {
    expect(referenceAt('male', 0).median).toBeCloseTo(3.3);
    expect(referenceAt('male', 7.5).median).toBeCloseTo(8.4, 1);
  });
  it('classifies weight for age', () => {
    expect(weightBand('female', 6, 7.2)).toBe('normal');
    expect(weightBand('female', 6, 5.5)).toBe('underweight');
    expect(weightBand('female', 6, 4.8)).toBe('severely-underweight');
  });
  it('computes age in months', () => {
    expect(ageInMonths('2026-01-01', '2026-07-02')).toBeCloseTo(5.95, 1);
  });
});
