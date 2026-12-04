import { Link } from 'react-router-dom';
import { Card, EmptyState, PageHeader } from '@/components/ui';
import { dosesFor } from '@/domain/health/meds';
import { ageInMonths } from '@/domain/maternal/growth';
import { vaccineSchedule } from '@/domain/maternal/vaccines';
import { useLanguage } from '@/i18n/LanguageContext';
import { formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';
import { AddChildForm } from './MaternalHomePage';
import { useMaternalRecord } from './useMaternalRecord';

/** Baby care: every child with vaccines due and today's medicines; for mothers and fathers alike. */
export function BabyHubPage() {
  const { t } = useLanguage();
  const { profile, record, error, run } = useMaternalRecord();

  if (!profile) {
    return (
      <p>
        <Link to="/profile">{t('maternal.setupProfileLink')}</Link>
        {t('maternal.setupProfileRest')}
      </p>
    );
  }
  if (!record) return <p className="muted">{t('common.loading')}</p>;

  return (
    <>
      <PageHeader title={t('baby.title')} subtitle={t('baby.subtitle')} />
      {record.children.length === 0 ? (
        <EmptyState message={t('maternal.noChildren')} />
      ) : (
        <div className="grid-2">
          {record.children.map((c) => {
            const months = ageInMonths(c.dob, today());
            const due = vaccineSchedule(
              c.dob,
              today(),
              record.doses.filter((d) => d.childId === c.id),
            ).filter((d) => d.status === 'due' || d.status === 'overdue');
            const meds = dosesFor(
              today(),
              record.childMeds.filter((m) => m.childId === c.id),
              record.childDosesTaken,
            ).filter((d) => !d.taken).length;
            return (
              <Link key={c.id} to={`/baby/${c.id}`} className="card-link">
                <Card>
                  <h3>{c.name}</h3>
                  <p className="muted">
                    {t('maternal.childAgeBorn', {
                      age:
                        months < 1
                          ? t('maternal.weeksOld', { n: Math.floor(months * 4.35) })
                          : t('maternal.monthsOld', { n: Math.floor(months) }),
                      date: formatDate(c.dob),
                    })}
                  </p>
                  <p>
                    {due.length > 0 ? (
                      <span className="badge badge-warn">{t('maternal.vaccinesDue', { n: due.length })}</span>
                    ) : (
                      <span className="badge badge-ok">{t('maternal.vaccinesUpToDate')}</span>
                    )}
                    {meds > 0 && <span className="badge badge-neutral"> {t('baby.medsLeft', { n: meds })}</span>}
                  </p>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
      <AddChildForm onSubmit={(child) => run((id) => services.maternal.addChild(id, child))} />

      {error && <p className="error">{error}</p>}
      <p className="muted detail">
        {t('maternal.childDisclaimer')} <Link to="/mother/danger-signs">{t('maternal.newbornSignsLink')}</Link>
      </p>
    </>
  );
}
