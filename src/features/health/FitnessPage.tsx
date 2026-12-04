import { GlassTabs } from '@/components/glass/Glass';
import { ConfirmButton } from '@/components/Undo';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Choices } from '@/components/Choices';
import { PageHeader } from '@/components/ui';
import { latestMeasurements } from '@/domain/health/body';
import { ageOn, nutritionTargets, sessionFor, WEEK, workoutStreak } from '@/domain/health/fitness';
import type { FitnessPlan, HealthRecord, MealSlot, RoutineItem } from '@/domain/health/types';
import { localDigits } from '@/i18n/digits';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';
import { addDays, formatDate, parseDate, today } from '@/lib/dates';
import { services } from '@/services/container';
import { NeedProfile } from './components';
import { useHealthRecord } from './useHealthRecord';

const MEALS = ['breakfast', 'lunch', 'snack', 'dinner'] as const;

/**
 * Fitness tab: pick a goal once, then follow a daily home workout and a
 * calorie / protein / meal plan worked out from your weight, height and age.
 */
export function FitnessPage() {
  const { t } = useLanguage();
  const { profile, record, error, run, remove } = useHealthRecord();
  const [editing, setEditing] = useState(false);

  if (!profile) return <NeedProfile />;
  if (!record) return <p className="muted">{t('common.loading')}</p>;

  const body = latestMeasurements(record.measurements);
  const plan = record.fitness;

  return (
    <>
      <PageHeader
        title={t('fitness.title')}
        subtitle={t('fitness.subtitle')}
        actions={
          plan &&
          !editing && (
            <>
              <button type="button" className="link" onClick={() => setEditing(true)}>
                {t('fitness.edit')}
              </button>
              <ConfirmButton onConfirm={() => remove((id) => services.health.clearFitnessPlan(id))}>
                {t('fitness.stop')}
              </ConfirmButton>
            </>
          )
        }
      />
      {error && <p className="error">{error}</p>}

      {!body.weightKg || !body.heightCm ? (
        <section className="card">
          <p>{t('fitness.needBody')}</p>
          <Link to="/health/lifestyle" className="button">
            {t('fitness.addBody')}
          </Link>
        </section>
      ) : !plan || editing ? (
        <PlanForm
          plan={plan}
          onCancel={plan ? () => setEditing(false) : undefined}
          onSave={async (p) => {
            if (await run((id) => services.health.setFitnessPlan(id, p))) setEditing(false);
          }}
        />
      ) : (
        <PlanView
          plan={plan}
          record={record}
          person={{
            gender: profile.gender,
            weightKg: body.weightKg,
            heightCm: body.heightCm,
            age: ageOn(profile.dob, today()),
          }}
          onSaveMeals={(notes, source) => run((id) => services.health.setMealNotes(id, notes, source))}
          onToggle={(itemId, date) => run((id) => services.health.toggleWorkout(id, date, itemId))}
          onAddItem={(name, amount, date) => run((id) => services.health.addWorkoutItem(id, date, name, amount))}
          onRemoveItem={(itemId, date) => remove((id) => services.health.removeWorkoutItem(id, date, itemId))}
        />
      )}
      <p className="ai-note page-bottom">
        <span aria-hidden="true">✨</span> {t('fitness.aiSoon')}
      </p>
      <p className="muted detail">{t('fitness.disclaimer')}</p>
    </>
  );
}

function PlanForm({
  plan,
  onSave,
  onCancel,
}: {
  plan?: FitnessPlan;
  onSave: (p: Omit<FitnessPlan, 'startedOn'>) => void;
  onCancel?: () => void;
}) {
  const { t, language } = useLanguage();
  const [routine, setRoutine] = useState<RoutineItem[]>(plan?.routine ?? []);
  const now = today();
  const active = routine.filter((x) => !x.endOn || x.endOn >= now);
  const amountText = (v: string) =>
    localDigits(language === 'bn' ? v.replace(/\bmin\b/g, 'মিনিট').replace(/\breps\b/g, 'বার') : v, language);
  /** Stop from today: past days keep it; one started today just goes. */
  const stop = (id: string) =>
    setRoutine((list) =>
      list.flatMap((x) => (x.id !== id ? [x] : x.startOn >= now ? [] : [{ ...x, endOn: addDays(now, -1) }])),
    );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      goal: plan?.goal ?? 'fit',
      targetWeightKg: plan?.targetWeightKg,
      activity: plan?.activity ?? 'low',
      daysPerWeek: plan?.daysPerWeek ?? 4,
      suggested: plan?.suggested,
      routine,
    });
  };

  return (
    <form className="card form" onSubmit={submit}>
      <section className="routine-main">
        <h2>{t('fitness.myRoutine')}</h2>
        <RoutineList items={active} onStop={stop} amount={amountText} />
        <AddExercise
          recurring
          onAdd={async (name, amount, repeat) => {
            if (!name.trim()) return false;
            const start = now;
            setRoutine((list) => [
              ...list,
              {
                id: `rt_${Date.now().toString(36)}`,
                name: name.trim(),
                amount,
                days: repeat.days,
                startOn: start,
                endOn: repeat.forDays ? addDays(start, repeat.forDays - 1) : undefined,
              },
            ]);
            return true;
          }}
        />
      </section>
      <div className="row">
        <button type="submit">{t('fitness.save')}</button>
        {onCancel && (
          <button type="button" className="secondary" onClick={onCancel}>
            {t('common.cancel')}
          </button>
        )}
      </div>
    </form>
  );
}

function PlanView({
  plan,
  record,
  person,
  onToggle,
  onAddItem,
  onRemoveItem,
  onSaveMeals,
}: {
  plan: FitnessPlan;
  record: HealthRecord;
  person: Parameters<typeof nutritionTargets>[1];
  onToggle: (itemId: string, date: string) => void;
  onAddItem: (name: string, amount: string, date: string) => Promise<boolean>;
  onRemoveItem: (itemId: string, date: string) => void;
  onSaveMeals: (notes: Partial<Record<MealSlot, string>>, source: 'nutritionist' | 'own') => Promise<boolean>;
}) {
  const { t, language } = useLanguage();
  const n = (v: number | string) => localDigits(v, language);
  /** "40 min", "3 × 40s" → Bangla units when the UI is in Bangla. */
  const amount = (v: string) =>
    n(
      language === 'bn'
        ? v
            .replace(/\bmin\b/g, 'মিনিট')
            .replace(/(\d)s\b/g, '$1 সেকেন্ড')
            .replace(/\breps\b/g, 'বার')
        : v,
    );
  const now = today();
  const [day, setDay] = useState(now);
  const [foodOpen, setFoodOpen] = useState(false);
  const isToday = day === now;
  const edits = record.workoutEdits;
  const session = sessionFor(plan, day, edits);
  const done = record.workoutsDone ?? [];
  const isDone = (date: string, id: string) => done.some((w) => w.date === date && w.itemId === id);
  const doneToday = session.items.filter((it) => isDone(day, it.id)).length;
  const streak = workoutStreak(plan, done, now, edits);
  const food = nutritionTargets(plan, person);

  const longDate = parseDate(day).toLocaleDateString(language === 'bn' ? 'bn-BD' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });

  return (
    <div className="dash-grid fitness-grid">
      <section className="card">
        <div className="day-nav">
          <button
            type="button"
            className="secondary"
            onClick={() => setDay(addDays(day, -1))}
            aria-label={t('fitness.prevDay')}
          >
            ‹
          </button>
          <div className="day-title">
            <h2>{longDate}</h2>
            <span className="muted">
              {session.kind
                ? t(`fitness.session.${session.kind}` as MessageKey)
                : session.items.length === 0
                  ? t('fitness.restDay')
                  : t('fitness.workout')}
            </span>
            {isToday ? (
              streak > 0 && <span className="badge badge-ok">🔥 {t('fitness.streak', { n: streak })}</span>
            ) : (
              <button type="button" className="link" onClick={() => setDay(now)}>
                {t('fitness.backToToday')}
              </button>
            )}
          </div>
          <button
            type="button"
            className="secondary"
            disabled={isToday}
            onClick={() => setDay(addDays(day, 1))}
            aria-label={t('fitness.nextDay')}
          >
            ›
          </button>
        </div>
        {!session.kind && session.items.length === 0 ? (
          <p className="muted">{t('fitness.rest')}</p>
        ) : (
          <>
            <progress max={session.items.length} value={doneToday} />
            <ul className="check-list">
              {session.items.map((it) => (
                <li key={it.id}>
                  <label>
                    <input type="checkbox" checked={isDone(day, it.id)} onChange={() => onToggle(it.id, day)} />
                    <span>{it.name ?? t(`fitness.ex.${it.id}` as MessageKey)}</span>
                    <span className="muted">{amount(it.amount)}</span>
                  </label>
                  <button
                    type="button"
                    className="secondary step-btn"
                    aria-label={t('fitness.removeEx')}
                    onClick={() => onRemoveItem(it.id, day)}
                  >
                    −
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        <AddExercise onAdd={(name, amount) => onAddItem(name, amount, day)} />
      </section>

      <section className="card">
        <button type="button" className="collapse-head" aria-expanded={foodOpen} onClick={() => setFoodOpen((o) => !o)}>
          <h2>{t('fitness.nutrition')}</h2>
          <span className="muted">
            {t('fitness.kcal', { n: food.kcal })} · {t('fitness.protein', { n: food.proteinG })}
          </span>
          <span className="chev" aria-hidden="true">
            {foodOpen ? '▴' : '▾'}
          </span>
        </button>
        {foodOpen && (
          <>
            <MealPlan plan={plan} meals={food.meals} onSave={onSaveMeals} />
          </>
        )}
      </section>
    </div>
  );
}

/** The day's meals as a note: the person's own (or nutritionist's) plan, else our suggestions. */
function MealPlan({
  plan,
  meals,
  onSave,
}: {
  plan: FitnessPlan;
  meals: Record<MealSlot, number>;
  onSave: (notes: Partial<Record<MealSlot, string>>, source: 'nutritionist' | 'own') => Promise<boolean>;
}) {
  const { t, language } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [source, setSource] = useState<'nutritionist' | 'own'>(plan.mealSource ?? 'nutritionist');
  const [notes, setNotes] = useState<Partial<Record<MealSlot, string>>>(plan.mealNotes ?? {});
  const own = plan.mealNotes;

  if (editing) {
    return (
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await onSave(notes, source)) setEditing(false);
        }}
      >
        <Choices
          legend={t('fitness.mealSource')}
          value={source}
          options={[
            { value: 'nutritionist', label: t('fitness.mealSource.nutritionist') },
            { value: 'own', label: t('fitness.mealSource.own') },
          ]}
          onChange={setSource}
        />
        {MEALS.map((m) => (
          <label key={m} className="field">
            <span>{t(`fitness.meal.${m}` as MessageKey)}</span>
            <textarea
              rows={2}
              value={notes[m] ?? ''}
              placeholder={t(`fitness.idea.${plan.goal}.${m}` as MessageKey)}
              onChange={(e) => setNotes((n) => ({ ...n, [m]: e.target.value }))}
            />
          </label>
        ))}
        <div className="row">
          <button type="submit">{t('fitness.save')}</button>
          <button type="button" className="secondary" onClick={() => setEditing(false)}>
            {t('common.cancel')}
          </button>
        </div>
      </form>
    );
  }

  return (
    <>
      {own && <p className="muted">{t(`fitness.mealSource.${plan.mealSource ?? 'own'}` as MessageKey)}</p>}
      <ul className="meal-plan">
        {MEALS.map((m) => (
          <li key={m}>
            <span className="meal-head">
              <strong>{t(`fitness.meal.${m}` as MessageKey)}</strong>
              {!own && <span className="muted">{localDigits(meals[m], language)} kcal</span>}
            </span>
            <span className="muted">{own?.[m] ?? (own ? '—' : t(`fitness.idea.${plan.goal}.${m}` as MessageKey))}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="secondary" onClick={() => setEditing(true)}>
        {own ? t('fitness.editMeals') : t('fitness.writeMeals')}
      </button>
    </>
  );
}

/** "+" opens a one-line form to add an exercise to this day. */
/** Bangla digits typed on a phone keyboard → 0-9. */
const asciiDigits = (v: string) => v.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/\D/g, '');

export interface Repeat {
  days: number[];
  /** Number of days to run; undefined = until stopped. */
  forDays?: number;
}

function AddExercise({
  onAdd,
  recurring = false,
}: {
  onAdd: (name: string, amount: string, repeat: Repeat) => Promise<boolean>;
  recurring?: boolean;
}) {
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<'min' | 'reps'>('min');
  const [minutes, setMinutes] = useState('');
  const [sets, setSets] = useState('');
  const [reps, setReps] = useState('');
  const [days, setDays] = useState<number[]>([]);
  const [lasting, setLasting] = useState<'forever' | 'days'>('forever');
  const [forDays, setForDays] = useState('30');
  if (!open) {
    return (
      <button type="button" className="secondary add-ex" onClick={() => setOpen(true)}>
        + {t('fitness.addEx')}
      </button>
    );
  }
  const amount = () => {
    if (unit === 'min') return minutes ? `${minutes} min` : '';
    if (!reps) return '';
    return sets ? `${sets} × ${reps}` : `${reps} reps`;
  };
  const num = (value: string, set: (v: string) => void, label: string) => (
    <input
      inputMode="numeric"
      value={localDigits(value, language)}
      onChange={(e) => set(asciiDigits(e.target.value).slice(0, 4))}
      placeholder={label}
      aria-label={label}
    />
  );
  const submit = async () => {
    if (!name.trim()) return;
    if (
      await onAdd(name, amount(), {
        days,
        forDays: lasting === 'days' ? Math.max(1, Number(forDays) || 1) : undefined,
      })
    ) {
      setDays([]);
      setName('');
      setMinutes('');
      setSets('');
      setReps('');
      setOpen(false);
    }
  };
  const Wrap = recurring ? 'div' : 'form';
  return (
    <Wrap
      className="add-ex-form"
      onSubmit={
        recurring
          ? undefined
          : (e: FormEvent) => {
              e.preventDefault();
              void submit();
            }
      }
    >
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={t('fitness.exName')}
        aria-label={t('fitness.exName')}
        required={!recurring}
      />
      {unit === 'min' ? (
        <div className="add-ex-nums">{num(minutes, setMinutes, t('fitness.unit.minutesHint'))}</div>
      ) : (
        <div className="add-ex-nums">
          {num(sets, setSets, t('fitness.unit.setsHint'))}
          <span aria-hidden="true">×</span>
          {num(reps, setReps, t('fitness.unit.repsHint'))}
        </div>
      )}
      {recurring && (
        <>
          <div className="day-pick" role="group" aria-label={t('fitness.repeatOn')}>
            <button type="button" className={days.length === 0 ? 'on' : ''} onClick={() => setDays([])}>
              {t('fitness.everyDay')}
            </button>
            {WEEK.map((wd) => (
              <button
                key={wd}
                type="button"
                className={days.includes(wd) ? 'on' : ''}
                aria-pressed={days.includes(wd)}
                onClick={() => setDays((list) => (list.includes(wd) ? list.filter((x) => x !== wd) : [...list, wd]))}
              >
                {shortDay(wd, language)}
              </button>
            ))}
          </div>
          <GlassTabs className="seg seg-glass" label={t('fitness.howLong')} routeKey={lasting}>
            {(['forever', 'days'] as const).map((l) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={lasting === l}
                className={lasting === l ? 'active' : ''}
                onClick={() => setLasting(l)}
              >
                {t(`fitness.lasting.${l}` as MessageKey)}
              </button>
            ))}
          </GlassTabs>
          {lasting === 'days' && (
            <div className="add-ex-nums">
              {num(forDays, setForDays, t('fitness.lasting.daysHint'))}
              <span className="muted">{t('fitness.lasting.daysUnit')}</span>
            </div>
          )}
        </>
      )}
      <div className="add-ex-actions">
        <button type={recurring ? 'button' : 'submit'} onClick={recurring ? () => void submit() : undefined}>
          {t('fitness.addShort')}
        </button>
        <GlassTabs className="seg seg-glass" label={t('fitness.exUnit')} routeKey={unit}>
          {(['min', 'reps'] as const).map((u) => (
            <button
              key={u}
              type="button"
              role="radio"
              aria-checked={unit === u}
              className={unit === u ? 'active' : ''}
              onClick={() => setUnit(u)}
            >
              {t(`fitness.unit.${u}` as MessageKey)}
            </button>
          ))}
        </GlassTabs>
        <button type="button" className="link" onClick={() => setOpen(false)}>
          {t('common.cancel')}
        </button>
      </div>
    </Wrap>
  );
}

/** "শনি", "Sat"… for a JS weekday. */
function shortDay(wd: number, language: string) {
  // 2026-12-06 is a Sunday.
  return new Date(2026, 11, 6 + wd).toLocaleDateString(language === 'bn' ? 'bn-BD' : 'en-GB', { weekday: 'short' });
}

/** Saved repeating exercises, with a − to stop each. */
function RoutineList({
  items,
  onStop,
  amount,
}: {
  items: RoutineItem[];
  onStop: (id: string) => void;
  amount: (v: string) => string;
}) {
  const { t, language } = useLanguage();
  if (items.length === 0) return null;
  return (
    <ul className="check-list routine-list">
      {items.map((it) => (
        <li key={it.id}>
          <div className="routine-row">
            <strong>{it.name}</strong>
            <span className="muted">
              {[
                amount(it.amount),
                it.days.length === 0
                  ? t('fitness.everyDay')
                  : WEEK.filter((d) => it.days.includes(d))
                      .map((d) => shortDay(d, language))
                      .join(', '),
                it.endOn ? t('fitness.until', { date: formatDate(it.endOn) }) : t('fitness.lasting.forever'),
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
          <button
            type="button"
            className="secondary step-btn"
            aria-label={t('fitness.removeEx')}
            onClick={() => onStop(it.id)}
          >
            −
          </button>
        </li>
      ))}
    </ul>
  );
}
