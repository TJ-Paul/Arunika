import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Card, EmptyState, PageHeader, SelectField, TextField } from '@/components/ui';
import { ageInMonths } from '@/domain/maternal/growth';
import { ancSchedule, gestationalAge } from '@/domain/maternal/pregnancy';
import type { Sex } from '@/domain/maternal/types';
import { vaccineSchedule } from '@/domain/maternal/vaccines';
import { useLanguage } from '@/i18n/LanguageContext';
import { formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';
import { useMaternalRecord } from './useMaternalRecord';

/** Hub for the Mother & Newborn module: current pregnancy + children. */
export function MaternalHomePage() {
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

  const pregnancy = services.maternal.activePregnancy(record);

  return (
    <>
      <PageHeader title={t('maternal.title')} subtitle={t('maternal.subtitle')} />

      <Link to="/mother/danger-signs" className="danger-banner">
        {t('maternal.dangerBanner')}
      </Link>

      <h2>{t('maternal.pregnancy')}</h2>
      {pregnancy ? (
        <PregnancySummary
          edd={pregnancy.edd}
          visitDates={record.visits.filter((v) => v.pregnancyId === pregnancy.id).map((v) => v.date)}
        />
      ) : (
        <StartPregnancyForm onSubmit={(lmp, edd) => run((id) => services.maternal.startPregnancy(id, { lmp, edd }))} />
      )}

      <h2>{t('maternal.children')}</h2>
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
            return (
              <Link key={c.id} to={`/mother/child/${c.id}`} className="card-link">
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
                  </p>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
      <AddChildForm onSubmit={(child) => run((id) => services.maternal.addChild(id, child))} />

      {error && <p className="error">{error}</p>}
      <p className="muted">{t('maternal.hubDisclaimer')}</p>
    </>
  );
}

function PregnancySummary({ edd, visitDates }: { edd: string; visitDates: string[] }) {
  const { t } = useLanguage();
  const age = gestationalAge(edd, today());
  const next = ancSchedule(edd, today(), visitDates).find((c) => c.status === 'due' || c.status === 'upcoming');
  return (
    <Link to="/mother/pregnancy" className="card-link">
      <Card>
        <div className="card-head">
          <h3>{t('maternal.weekAndDays', { weeks: age.weeks, days: age.days })}</h3>
          <span className="badge badge-neutral">{t('maternal.trimesterN', { n: age.trimester })}</span>
        </div>
        <p>
          {t('maternal.dueDateLabel')} <strong>{formatDate(edd)}</strong>{' '}
          {age.daysToDue >= 0
            ? t('maternal.daysToGo', { n: age.daysToDue })
            : t('maternal.daysPastDueContact', { n: -age.daysToDue })}
        </p>
        {next && (
          <p>
            {t('maternal.nextCheckupLabel')} <strong>{t('maternal.ancN', { n: next.number })}</strong>{' '}
            {t('maternal.around', { date: formatDate(next.date) })}
            {next.status === 'due' && <span className="badge badge-warn"> {t('maternal.dueNowBadge')}</span>}
          </p>
        )}
        <p className="muted">{t('maternal.openTracker')}</p>
      </Card>
    </Link>
  );
}

function StartPregnancyForm({ onSubmit }: { onSubmit: (lmp: string, edd?: string) => void }) {
  const { t } = useLanguage();
  const [lmp, setLmp] = useState('');
  const [edd, setEdd] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (lmp) onSubmit(lmp, edd || undefined);
  };
  return (
    <form className="card form" onSubmit={submit}>
      <p>{t('maternal.startPrompt')}</p>
      <TextField label={t('maternal.lmpLabel')} type="date" value={lmp} onChange={setLmp} required />
      <TextField label={t('maternal.eddLabel')} type="date" value={edd} onChange={setEdd} />
      <button type="submit">{t('maternal.startTracking')}</button>
    </form>
  );
}

function AddChildForm({
  onSubmit,
}: {
  onSubmit: (child: { name: string; dob: string; sex: Sex; birthWeightKg?: number }) => Promise<boolean>;
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [dob, setDob] = useState('');
  const [sex, setSex] = useState('');
  const [weight, setWeight] = useState('');

  if (!open) {
    return (
      <button type="button" className="secondary" onClick={() => setOpen(true)}>
        {t('maternal.addChild')}
      </button>
    );
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onSubmit({ name, dob, sex: sex as Sex, birthWeightKg: weight ? Number(weight) : undefined });
    if (ok) setOpen(false);
  };
  return (
    <form className="card form" onSubmit={submit}>
      <TextField label={t('maternal.childName')} value={name} onChange={setName} required />
      <TextField label={t('maternal.dateOfBirth')} type="date" value={dob} onChange={setDob} required />
      <SelectField
        label={t('maternal.sex')}
        value={sex}
        placeholder={t('maternal.choose')}
        options={[
          { value: 'female', label: t('maternal.girl') },
          { value: 'male', label: t('maternal.boy') },
        ]}
        onChange={setSex}
      />
      <TextField label={t('maternal.birthWeightOptional')} type="number" value={weight} onChange={setWeight} />
      <div className="row">
        <button type="submit" disabled={!sex}>
          {t('common.save')}
        </button>
        <button type="button" className="secondary" onClick={() => setOpen(false)}>
          {t('common.cancel')}
        </button>
      </div>
    </form>
  );
}
