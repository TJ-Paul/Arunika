import { describe, expect, it } from 'vitest';
import { bmr, nutritionTargets, sessionFor, weeklyPlan, weeksToTarget, ageOn } from './fitness';
import { canView, entriesFor, inverseRelation, type FamilyLink } from '../family/family';

describe('fitness plan', () => {
  const plan = {
    goal: 'lose' as const,
    activity: 'medium' as const,
    daysPerWeek: 4,
    startedOn: '2026-01-01',
    targetWeightKg: 75,
  };

  it('uses Mifflin–St Jeor for resting energy', () => {
    expect(bmr('male', 80, 175, 30)).toBeCloseTo(1748.75);
    expect(bmr('female', 60, 160, 30)).toBeCloseTo(1289);
  });

  it('sets a calorie deficit for weight loss, never below the floor, and splits it into meals', () => {
    const n = nutritionTargets(plan, { gender: 'male', weightKg: 85.5, heightCm: 172, age: 24 });
    expect(n.kcal).toBe(2300);
    expect(n.meals.breakfast + n.meals.lunch + n.meals.snack + n.meals.dinner).toBe(n.kcal);
    expect(n.proteinG).toBe(137);
    const tiny = nutritionTargets(
      { ...plan, activity: 'low' },
      { gender: 'female', weightKg: 40, heightCm: 145, age: 60 },
    );
    expect(tiny.kcal).toBe(1200);
  });

  it('never trains on Friday and gives the chosen number of days', () => {
    for (const n of [3, 4, 5, 6]) {
      const week = weeklyPlan({ ...plan, daysPerWeek: n });
      expect(week[5]).toBeUndefined();
      expect(Object.values(week).filter(Boolean)).toHaveLength(n);
    }
    expect(sessionFor(plan, '2026-12-04').items).toHaveLength(0); // a Friday
  });

  it('estimates weeks to the target weight', () => {
    expect(weeksToTarget(plan, 85.5)).toBe(21);
    expect(weeksToTarget({ ...plan, goal: 'fit' }, 85.5)).toBeUndefined();
  });

  it('works out age from date of birth', () => {
    expect(ageOn('2002-07-14', '2026-12-05')).toBe(24);
    expect(ageOn('2002-12-06', '2026-12-05')).toBe(23);
  });
});

describe('family links', () => {
  const links: FamilyLink[] = [
    { id: 'l1', fromId: 'husband', toId: 'wife', relation: 'spouse', status: 'accepted', createdAt: '' },
    { id: 'l2', fromId: 'daughter', toId: 'dad', relation: 'parent', status: 'pending', createdAt: '' },
  ];

  it('shows each link from the viewer’s side', () => {
    expect(inverseRelation('parent')).toBe('child');
    const dad = entriesFor(links, 'dad');
    expect(dad).toEqual([expect.objectContaining({ otherId: 'daughter', relation: 'child', incoming: true })]);
  });

  it('only lets accepted family see each other', () => {
    expect(canView(links, 'wife', 'husband')).toBe(true);
    expect(canView(links, 'daughter', 'dad')).toBe(false);
  });
});
