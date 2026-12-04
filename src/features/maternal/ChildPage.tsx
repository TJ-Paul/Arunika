import { ConfirmButton } from '@/components/Undo';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState, PageHeader, TextField } from '@/components/ui';
import { ageInMonths, weightBand, type WeightBand } from '@/domain/maternal/growth';
import { vaccineSchedule, type DoseStatus } from '@/domain/maternal/vaccines';
import { localDigits } from '@/i18n/digits';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';
import { formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';
import { ChildMeds } from './ChildMeds';
import { GrowthChart } from './GrowthChart';
import { useMaternalRecord } from './useMaternalRecord';

/** Badge style and translation key for each dose status. */
const DOSE_BADGE: Record<DoseStatus, { cls: string; label: MessageKey }> = {
  given: { cls: 'badge-ok', label: 'maternal.dose.given' },
  due: { cls: 'badge-warn', label: 'maternal.status.dueNow' },
  overdue: { cls: 'badge-bad', label: 'maternal.dose.overdue' },
  upcoming: { cls: 'badge-neutral', label: 'maternal.status.upcoming' },
};

/** Badge style and translation key for each weight-for-age band. */
const BAND_TEXT: Record<WeightBand, { cls: string; label: MessageKey }> = {
  normal: { cls: 'badge-ok', label: 'maternal.band.normal' },
  underweight: { cls: 'badge-warn', label: 'maternal.band.underweight' },
  'severely-underweight': { cls: 'badge-bad', label: 'maternal.band.severe' },
};

/** One child's vaccines and growth. */
export function ChildPage() {
  const { t, language } = useLanguage();
  const { id = '' } = useParams();
  const { record, error, run, remove } = useMaternalRecord();
  // Date used by the "Mark given" buttons — lets parents record past doses correctly.
  const [givenOn, setGivenOn] = useState(today());
  const [tab, setTab] = useState<'vaccines' | 'meds' | 'growth'>('vaccines');
  if (!record) return <p className="muted">{t('common.loading')}</p>;

  const child = record.children.find((c) => c.id === id);
  if (!child) return <EmptyState message={t('maternal.childNotFound')} />;

  const now = today();
  const months = ageInMonths(child.dob, now);
  const doses = vaccineSchedule(
    child.dob,
    now,
    record.doses.filter((d) => d.childId === child.id),
  );
  const growth = record.growth.filter((g) => g.childId === child.id).sort((a, b) => b.date.localeCompare(a.date));
  const points = [
    ...(child.birthWeightKg ? [{ months: 0, weightKg: child.birthWeightKg }] : []),
    ...growth.map((g) => ({ months: ageInMonths(child.dob, g.date), weightKg: g.weightKg })),
  ];
  const latest = growth[0];
  const latestBand = latest && weightBand(child.sex, ageInMonths(child.dob, latest.date), latest.weightKg);
  const overdue = doses.filter((d) => d.status === 'overdue').length;

  return (
    <>
      <PageHeader
        title={child.name}
        subtitle={t('maternal.childSubtitle', {
          sex: t(child.sex === 'female' ? 'maternal.girl' : 'maternal.boy'),
          date: formatDate(child.dob),
          age:
            months < 1
              ? t('maternal.weeksOld', { n: Math.floor(months * 4.35) })
              : t('maternal.monthsOld', { n: Math.floor(months) }),
        })}
        actions={<Link to="/baby">← {t('baby.title')}</Link>}
      />

      {overdue > 0 && <p className="alert alert-warn">{t('maternal.overdueAlert', { n: overdue })}</p>}

      <div className="tabs" role="tablist">
        {(['vaccines', 'meds', 'growth'] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            className={tab === k ? 'active' : ''}
            onClick={() => setTab(k)}
          >
            {t(`baby.tab.${k}`)}
          </button>
        ))}
      </div>

      {tab === 'meds' && <ChildMeds child={child} record={record} run={run} remove={remove} />}

      {tab === 'vaccines' && (
        <>
          <h2>{t('maternal.vaccinesTitle')}</h2>
          <div className="filter-bar">
            <TextField label={t('maternal.givenOnLabel')} type="date" value={givenOn} onChange={setGivenOn} />
            <span className="muted">{t('maternal.givenOnHint')}</span>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>{t('maternal.th.vaccine')}</th>
                <th>{t('maternal.th.protects')}</th>
                <th>{t('maternal.th.due')}</th>
                <th>{t('maternal.th.status')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {doses.map((d) => (
                <tr key={d.id}>
                  <td>
                    <strong>{language === 'bn' ? d.vaccineBn : d.vaccine}</strong>
                    <div className="muted">{language === 'bn' ? d.ageLabelBn : d.ageLabel}</div>
                  </td>
                  <td>{language === 'bn' ? d.protectsAgainstBn : d.protectsAgainst}</td>
                  <td>{formatDate(d.dueDate)}</td>
                  <td>
                    <span className={`badge ${DOSE_BADGE[d.status].cls}`}>{t(DOSE_BADGE[d.status].label)}</span>
                    {d.givenOn && <div className="muted">{t('maternal.onDate', { date: formatDate(d.givenOn) })}</div>}
                  </td>
                  <td>
                    {d.status === 'given' ? (
                      <button
                        type="button"
                        className="link"
                        onClick={() => run((pid) => services.maternal.unmarkDose(pid, child.id, d.id))}
                      >
                        {t('maternal.undo')}
                      </button>
                    ) : (
                      d.status !== 'upcoming' && (
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => run((pid) => services.maternal.markDose(pid, child.id, d.id, givenOn))}
                        >
                          {givenOn === now
                            ? t('maternal.markGivenToday')
                            : t('maternal.markGivenOn', { date: formatDate(givenOn) })}
                        </button>
                      )
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {tab === 'growth' && (
        <>
          <h2>{t('maternal.growthTitle')}</h2>
          {latestBand && (
            <p>
              {t('maternal.latestLabel')} <strong>{t('maternal.kgValue', { n: latest.weightKg })}</strong>{' '}
              {t('maternal.onDate', { date: formatDate(latest.date) })}{' '}
              <span className={`badge ${BAND_TEXT[latestBand].cls}`}>{t(BAND_TEXT[latestBand].label)}</span>
            </p>
          )}
          <GrowthChart sex={child.sex} points={points} />
          <p className="legend muted">
            <span style={{ color: '#15803d' }}>━</span> {t('maternal.legend.median')} ·{' '}
            <span style={{ color: '#b45309' }}>╍</span> {t('maternal.legend.minus2')} ·{' '}
            <span style={{ color: '#b91c1c' }}>┅</span> {t('maternal.legend.minus3')} · {t('maternal.legend.points')}{' '}
            <span style={{ color: '#15803d' }}>●</span> {t('maternal.legend.healthy')}{' '}
            <span style={{ color: '#b45309' }}>●</span> {t('maternal.legend.underweight')}{' '}
            <span style={{ color: '#b91c1c' }}>●</span> {t('maternal.legend.severe')}
          </p>

          <AddGrowthForm
            onSubmit={(date, weightKg, heightCm) =>
              run((pid) => services.maternal.addGrowth(pid, { childId: child.id, date, weightKg, heightCm }))
            }
          />

          {growth.length > 0 && (
            <table className="table">
              <thead>
                <tr>
                  <th>{t('maternal.date')}</th>
                  <th>{t('maternal.th.age')}</th>
                  <th>{t('maternal.weight')}</th>
                  <th>{t('maternal.th.height')}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {growth.map((g) => (
                  <tr key={g.id}>
                    <td>{formatDate(g.date)}</td>
                    <td>
                      {t('maternal.monthsValue', {
                        n: localDigits(ageInMonths(child.dob, g.date).toFixed(1), language),
                      })}
                    </td>
                    <td>{t('maternal.kgValue', { n: g.weightKg })}</td>
                    <td>{g.heightCm ? t('maternal.cmValue', { n: g.heightCm }) : '—'}</td>
                    <td>
                      <ConfirmButton
                        className="link"
                        onConfirm={() => remove((pid) => services.maternal.removeGrowth(pid, g.id))}
                      >
                        {t('maternal.remove')}
                      </ConfirmButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}

      {error && <p className="error">{error}</p>}
      <p className="muted">
        {t('maternal.childDisclaimer')} <Link to="/mother/danger-signs">{t('maternal.newbornSignsLink')}</Link>
      </p>
    </>
  );
}

function AddGrowthForm({
  onSubmit,
}: {
  onSubmit: (date: string, weightKg: number, heightCm?: number) => Promise<boolean>;
}) {
  const { t } = useLanguage();
  const [date, setDate] = useState(today());
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (await onSubmit(date, Number(weight), height ? Number(height) : undefined)) {
      setWeight('');
      setHeight('');
    }
  };
  return (
    <form className="filter-bar" onSubmit={submit}>
      <TextField label={t('maternal.date')} type="date" value={date} onChange={setDate} required />
      <TextField label={t('maternal.weightKgLabel')} type="number" value={weight} onChange={setWeight} required />
      <TextField label={t('maternal.heightOptional')} type="number" value={height} onChange={setHeight} />
      <button type="submit">{t('maternal.addMeasurement')}</button>
    </form>
  );
}
