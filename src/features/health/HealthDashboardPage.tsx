import { Link } from 'react-router-dom';

import { sortByDue } from '@/domain/health/checkups';
import { dosesFor } from '@/domain/health/meds';
import { useLanguage } from '@/i18n/LanguageContext';
import { formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';
import { useDueLabel } from './CheckupsPage';
import { NeedProfile } from './components';
import { DoseList } from './MedsPage';
import { useHealthRecord } from './useHealthRecord';

/**
 * "Today" tab of My Health: only what needs attention today (allergy alert,
 * medicines, next check-up). Everything else has its own tab.
 */
export function HealthDashboardPage() {
  const { t } = useLanguage();
  const dueLabel = useDueLabel();
  const { profile, record, error, run } = useHealthRecord();

  if (!profile) return <NeedProfile />;
  if (!record) return <p className="muted">{t('common.loading')}</p>;

  const day = today();
  const doses = dosesFor(day, record.medications, record.dosesTaken);
  const taken = doses.filter((d) => d.taken).length;
  const next = sortByDue(record.checkups)[0];
  const nextDue = next && dueLabel(next);

  return (
    <>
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
      </div>

      <p className="muted detail">{t('health.deviceOnly')}</p>
    </>
  );
}
