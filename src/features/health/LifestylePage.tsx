import { ConfirmButton } from '@/components/Undo';
import { useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/ui';
import {
  bmi,
  bmiCategory,
  bpLevel,
  healthyWeightRange,
  latestMeasurements,
  PLAN,
  WATER_GOAL_GLASSES,
} from '@/domain/health/body';
import type { HealthRecord, Meal } from '@/domain/health/types';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';
import { formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';
import { byDateDesc, NeedProfile, Section } from './components';
import { optNumber, useHealthRecord } from './useHealthRecord';

const MEALS: Meal[] = ['breakfast', 'lunch', 'dinner', 'snack'];

/** BMI with category, healthy range and the plan for that category. Shared with the dashboard. */
export function BodySummary({ record, showPlan = true }: { record: HealthRecord; showPlan?: boolean }) {
  const { t } = useLanguage();
  const latest = latestMeasurements(record.measurements);
  const bp = bpLevel(latest.bpSystolic, latest.bpDiastolic);
  if (!latest.weightKg || !latest.heightCm) {
    return (
      <>
        <EmptyState message={t('health.dash.noBody')} />
        {bp && <BpLine s={latest.bpSystolic!} d={latest.bpDiastolic!} level={bp} />}
      </>
    );
  }
  const value = bmi(latest.weightKg, latest.heightCm);
  const cat = bmiCategory(value);
  const [min, max] = healthyWeightRange(latest.heightCm);
  const plan = PLAN[cat];
  // Position on a 15–35 scale for the little bar.
  const pos = Math.min(100, Math.max(0, ((value - 15) / 20) * 100));

  return (
    <div className="body-summary">
      <div className="bmi-head">
        <strong className="bmi-value">{t('health.life.bmiOf', { value })}</strong>
        <span className={`badge bmi-${cat}`}>{t(`health.bmi.${cat}` as MessageKey)}</span>
      </div>
      <div className="bmi-bar" aria-hidden="true">
        <i style={{ left: `${pos}%` }} />
      </div>
      <p className="muted">
        {latest.weightKg} kg · {latest.heightCm} cm · {t('health.life.healthyRange', { min, max })}
      </p>
      {bp && <BpLine s={latest.bpSystolic!} d={latest.bpDiastolic!} level={bp} />}
      {showPlan && (
        <div className="plan">
          <h3>{t('health.life.plan')}</h3>
          <p>
            <strong>{t('health.life.planGoal', { n: plan.exerciseMinutes })}</strong>
          </p>
          <ul>
            {plan.steps.map((s) => (
              <li key={s}>{t(`health.plan.${s}` as MessageKey)}</li>
            ))}
          </ul>
          <p className="muted detail">{t('health.life.bmiNote')}</p>
        </div>
      )}
    </div>
  );
}

function BpLine({ s, d, level }: { s: number; d: number; level: 'normal' | 'high' | 'severe' }) {
  const { t } = useLanguage();
  return (
    <p className={level === 'normal' ? 'muted' : 'error'}>
      {t('health.life.bp')}: {s}/{d} · {t(`health.bp.${level}` as MessageKey)}
    </p>
  );
}

/** Today's exercise minutes against the plan's goal. */
export function exerciseGoal(record: HealthRecord) {
  const latest = latestMeasurements(record.measurements);
  const cat = latest.weightKg && latest.heightCm ? bmiCategory(bmi(latest.weightKg, latest.heightCm)) : 'healthy';
  return PLAN[cat].exerciseMinutes;
}

/** Measurements, BMI-based plan, and daily food / exercise / water logs. */
export function LifestylePage() {
  const { t } = useLanguage();
  const { profile, record, error, run, remove } = useHealthRecord();
  const day = today();
  const [m, setM] = useState({ weight: '', height: '', sys: '', dia: '', sugar: '' });
  const [meal, setMeal] = useState<Meal>('lunch');
  const [item, setItem] = useState('');
  const [kcal, setKcal] = useState('');
  const [kind, setKind] = useState('');
  const [minutes, setMinutes] = useState('');

  if (!profile) return <NeedProfile />;
  if (!record) return <p className="muted">{t('common.loading')}</p>;

  const latest = latestMeasurements(record.measurements);
  const food = record.food.filter((f) => f.date === day);
  const exercise = record.exercise.filter((e) => e.date === day);
  const kcalToday = food.reduce((sum, f) => sum + (f.kcal ?? 0), 0);
  const minToday = exercise.reduce((sum, e) => sum + e.minutes, 0);
  const goal = exerciseGoal(record);
  const water = record.water[day] ?? 0;

  const addMeasurement = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await run((id) =>
      services.health.addMeasurement(id, {
        date: day,
        weightKg: optNumber(m.weight),
        // Height rarely changes: keep the last one if left empty.
        heightCm: optNumber(m.height),
        bpSystolic: optNumber(m.sys),
        bpDiastolic: optNumber(m.dia),
        sugar: optNumber(m.sugar),
      }),
    );
    if (ok) setM({ weight: '', height: '', sys: '', dia: '', sugar: '' });
  };
  const addFood = async (e: FormEvent) => {
    e.preventDefault();
    if (await run((id) => services.health.addFood(id, { date: day, meal, item, kcal: optNumber(kcal) }))) {
      setItem('');
      setKcal('');
    }
  };
  const addExercise = async (e: FormEvent) => {
    e.preventDefault();
    if (await run((id) => services.health.addExercise(id, { date: day, kind, minutes: Number(minutes) }))) {
      setKind('');
      setMinutes('');
    }
  };
  const field = (key: keyof typeof m, label: MessageKey, placeholder?: string) => (
    <label className="field">
      <span>{t(label)}</span>
      <input
        type="number"
        step="any"
        inputMode="decimal"
        value={m[key]}
        placeholder={placeholder}
        onChange={(e) => setM((s) => ({ ...s, [key]: e.target.value }))}
      />
    </label>
  );

  return (
    <>
      {error && <p className="error">{error}</p>}

      <div className="grid-2">
        <Section title={t('health.life.bmi')}>
          <div className="card">
            <BodySummary record={record} />
          </div>
        </Section>

        <Section title={t('health.life.measure')}>
          <form className="form card" onSubmit={addMeasurement}>
            <div className="grid-2">
              {field('weight', 'health.life.weight', latest.weightKg?.toString())}
              {field('height', 'health.life.height', latest.heightCm?.toString())}
              {field('sys', 'health.life.bpSys', '120')}
              {field('dia', 'health.life.bpDia', '80')}
              {field('sugar', 'health.life.sugar')}
            </div>
            <button type="submit">{t('health.save')}</button>
          </form>
        </Section>
      </div>

      <div className="grid-3">
        <Section title={t('health.life.exercise')}>
          <div className="card">
            <p>
              <strong>{t('health.life.minToday', { n: minToday, goal })}</strong>
            </p>
            <progress max={goal} value={Math.min(goal, minToday)} />
            <ul className="mini-list">
              {exercise.map((e) => (
                <li key={e.id}>
                  {e.kind} · {e.minutes} {t('health.life.minutes')}
                  <ConfirmButton
                    className="link"
                    ariaLabel={t('health.remove')}
                    onConfirm={() => remove((id) => services.health.removeExercise(id, e.id))}
                  >
                    ✕
                  </ConfirmButton>
                </li>
              ))}
            </ul>
            <form className="form" onSubmit={addExercise}>
              <label className="field">
                <span>{t('health.life.activity')}</span>
                <input
                  value={kind}
                  placeholder={t('health.life.activityHint')}
                  onChange={(e) => setKind(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>{t('health.life.minutes')}</span>
                <input type="number" min={1} value={minutes} onChange={(e) => setMinutes(e.target.value)} required />
              </label>
              <button type="submit">{t('health.add')}</button>
            </form>
          </div>
        </Section>

        <Section title={t('health.life.food')}>
          <div className="card">
            <p>
              <strong>{t('health.life.kcalToday', { n: kcalToday })}</strong>
            </p>
            {food.length === 0 ? (
              <p className="muted">{t('health.life.noEntries')}</p>
            ) : (
              <ul className="mini-list">
                {food.map((f) => (
                  <li key={f.id}>
                    {t(`health.meal.${f.meal}` as MessageKey)}: {f.item}
                    {f.kcal !== undefined && ` · ${f.kcal} kcal`}
                    <ConfirmButton
                      className="link"
                      ariaLabel={t('health.remove')}
                      onConfirm={() => remove((id) => services.health.removeFood(id, f.id))}
                    >
                      ✕
                    </ConfirmButton>
                  </li>
                ))}
              </ul>
            )}
            <form className="form" onSubmit={addFood}>
              <label className="field">
                <span>{t('health.life.meal')}</span>
                <select value={meal} onChange={(e) => setMeal(e.target.value as Meal)}>
                  {MEALS.map((x) => (
                    <option key={x} value={x}>
                      {t(`health.meal.${x}` as MessageKey)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>{t('health.life.item')}</span>
                <input
                  value={item}
                  placeholder={t('health.life.itemHint')}
                  onChange={(e) => setItem(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>
                  {t('health.life.kcal')} <small className="muted">{t('health.optional')}</small>
                </span>
                <input type="number" min={0} value={kcal} onChange={(e) => setKcal(e.target.value)} />
              </label>
              <button type="submit">{t('health.add')}</button>
            </form>
          </div>
        </Section>

        <Section title={t('health.life.water')}>
          <div className="card water">
            <p>
              <strong>{t('health.life.glasses', { n: water, goal: WATER_GOAL_GLASSES })}</strong>
            </p>
            <div className="glasses" aria-hidden="true">
              {Array.from({ length: WATER_GOAL_GLASSES }, (_, i) => (
                <i key={i} className={i < water ? 'full' : ''} />
              ))}
            </div>
            <div className="row">
              <button type="button" onClick={() => run((id) => services.health.setWater(id, day, water + 1))}>
                {t('health.life.addGlass')}
              </button>
              <button
                type="button"
                className="secondary"
                disabled={water === 0}
                onClick={() => run((id) => services.health.setWater(id, day, water - 1))}
              >
                {t('health.life.removeGlass')}
              </button>
            </div>
          </div>
        </Section>
      </div>

      {record.measurements.length > 0 && (
        <Section title={t('health.life.history')}>
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('health.date')}</th>
                  <th>{t('health.life.weight')}</th>
                  <th>{t('health.life.height')}</th>
                  <th>{t('health.life.bp')}</th>
                  <th>{t('health.life.sugar')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {byDateDesc(record.measurements).map((x) => (
                  <tr key={x.id}>
                    <td>{formatDate(x.date)}</td>
                    <td>{x.weightKg ?? '—'}</td>
                    <td>{x.heightCm ?? '—'}</td>
                    <td>{x.bpSystolic ? `${x.bpSystolic}/${x.bpDiastolic}` : '—'}</td>
                    <td>{x.sugar ?? '—'}</td>
                    <td>
                      <ConfirmButton
                        className="link"
                        ariaLabel={t('health.remove')}
                        onConfirm={() => remove((id) => services.health.removeMeasurement(id, x.id))}
                      >
                        ✕
                      </ConfirmButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </>
  );
}
