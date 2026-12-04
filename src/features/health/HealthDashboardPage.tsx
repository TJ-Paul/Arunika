import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/ui';
import { sortByDue } from '@/domain/health/checkups';
import { tipOfTheDay } from '@/domain/health/content';
import { dosesFor } from '@/domain/health/meds';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';
import { formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';
import { useDueLabel } from './CheckupsPage';
import { byDateDesc, NeedProfile } from './components';
import { BodySummary, exerciseGoal } from './LifestylePage';
import { DoseList } from './MedsPage';
import { MoodPicker } from './MindPage';
import { TipCard } from './TipsPage';
import { useHealthRecord } from './useHealthRecord';

const SECTIONS: { to: string; key: string }[] = [
  { to: '/health/records', key: 'records' },
  { to: '/health/checkups', key: 'checkups' },
  { to: '/health/meds', key: 'meds' },
  { to: '/health/lifestyle', key: 'lifestyle' },
  { to: '/health/mind', key: 'mind' },
  { to: '/health/tips', key: 'tips' },
];

/**
 * The patient's health at a glance: allergies, today's medicines, next
 * check-up, BMI and plan, today's activity, mood, tip of the day, and links
 * into every part of the record.
 */
export function HealthDashboardPage() {
  const { t } = useLanguage();
  const dueLabel = useDueLabel();
  const { profile, record, error, run } = useHealthRecord();
  const [tipOffset, setTipOffset] = useState(0);

  if (!profile) return <NeedProfile />;
  if (!record) return <p className="muted">{t('common.loading')}</p>;

  const day = today();
  const doses = dosesFor(day, record.medications, record.dosesTaken);
  const taken = doses.filter((d) => d.taken).length;
  const next = sortByDue(record.checkups)[0];
  const nextDue = next && dueLabel(next);
  const lastVisit = byDateDesc(record.visits)[0];
  const tip = tipOfTheDay(day, tipOffset);
  const minToday = record.exercise.filter((e) => e.date === day).reduce((s, e) => s + e.minutes, 0);
  const water = record.water[day] ?? 0;

  return (
    <>
      <PageHeader
        title={t('health.dash.title')}
        subtitle={t('health.dash.subtitle')}
        actions={
          <>
            <Link to="/health-card">{t('health.dash.card')}</Link>
            <Link to="/health/share">{t('health.dash.share')}</Link>
          </>
        }
      />
      {error && <p className="error">{error}</p>}

      {record.allergies.length > 0 && (
        <Link to="/health/records" className="alert alert-bad allergy-banner">
          ⚠ {t('health.dash.allergyAlert', { list: record.allergies.map((a) => a.substance).join(', ') })}
        </Link>
      )}

      <div className="dash-grid">
        <section className="card dash-meds">
          <div className="card-head">
            <h2>{t('health.dash.medsToday')}</h2>
            <Link to="/health/meds">{t('health.seeAll')}</Link>
          </div>
          {doses.length === 0 ? (
            <p className="muted">{t('health.dash.medsNone')}</p>
          ) : (
            <>
              <p className="muted">{t('health.dash.medsDone', { done: taken, total: doses.length })}</p>
              <progress max={doses.length} value={taken} />
              <DoseList
                doses={doses}
                onToggle={(d) => run((id) => services.health.toggleDose(id, d.medication.id, day, d.time))}
              />
            </>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2>{t('health.dash.nextCheckup')}</h2>
            <Link to="/health/checkups">{t('health.seeAll')}</Link>
          </div>
          {next && nextDue ? (
            <>
              <h3>{next.title}</h3>
              <p>
                {formatDate(nextDue.due)}{' '}
                <span
                  className={`badge ${nextDue.status === 'overdue' ? 'badge-bad' : nextDue.status === 'due-soon' ? 'badge-warn' : 'badge-neutral'}`}
                >
                  {nextDue.label}
                </span>
              </p>
            </>
          ) : (
            <p className="muted">{t('health.dash.noCheckups')}</p>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h2>{t('health.dash.body')}</h2>
            <Link to="/health/lifestyle">{t('health.seeAll')}</Link>
          </div>
          <BodySummary record={record} showPlan={false} />
        </section>

        <section className="card">
          <div className="card-head">
            <h2>{t('health.dash.todayActivity')}</h2>
            <Link to="/health/lifestyle">{t('health.seeAll')}</Link>
          </div>
          <p>{t('health.life.minToday', { n: minToday, goal: exerciseGoal(record) })}</p>
          <progress max={exerciseGoal(record)} value={Math.min(minToday, exerciseGoal(record))} />
          <p>{t('health.life.glasses', { n: water, goal: 8 })}</p>
          <progress max={8} value={Math.min(water, 8)} />
        </section>

        <section className="card dash-mood">
          <h2>{t('health.dash.mood')}</h2>
          <MoodPicker record={record} onPick={(m) => run((id) => services.health.setMood(id, day, m))} />
          <Link to="/health/mind">{t('health.sec.mind')} →</Link>
        </section>

        <section className="dash-tip">
          <div className="card-head">
            <h2>{t('health.dash.tip')}</h2>
            <button type="button" className="link" onClick={() => setTipOffset((o) => o + 1)}>
              {t('health.dash.anotherTip')} ↻
            </button>
          </div>
          <TipCard
            tip={tip}
            saved={record.savedTips.includes(tip.id)}
            onToggle={() => run((id) => services.health.toggleSavedTip(id, tip.id))}
          />
        </section>

        <section className="card">
          <div className="card-head">
            <h2>{t('health.dash.lastVisit')}</h2>
            <Link to="/health/records">{t('health.seeAll')}</Link>
          </div>
          {lastVisit ? (
            <>
              <h3>{lastVisit.reason}</h3>
              <p className="muted">
                {formatDate(lastVisit.date)} · {lastVisit.doctorName}
              </p>
              {lastVisit.diagnosis && <p>{lastVisit.diagnosis}</p>}
            </>
          ) : (
            <p className="muted">{t('health.dash.noVisits')}</p>
          )}
        </section>
      </div>

      <h2 className="section-title">{t('health.dash.sections')}</h2>
      <div className="grid-3">
        {SECTIONS.map((s) => (
          <Link key={s.to} to={s.to} className="card card-link">
            <h3>{t(`health.sec.${s.key}` as MessageKey)}</h3>
            <p className="muted detail">{t(`health.sec.${s.key}Text` as MessageKey)}</p>
          </Link>
        ))}
        <Link to="/health-card" className="card card-link">
          <h3>{t('health.dash.card')}</h3>
          <p className="muted detail">{t('health.dash.cardText')}</p>
        </Link>
        <Link to="/health/share" className="card card-link">
          <h3>{t('health.dash.share')}</h3>
          <p className="muted detail">{t('health.dash.shareText')}</p>
        </Link>
      </div>
      <p className="muted detail">{t('health.deviceOnly')}</p>
    </>
  );
}
