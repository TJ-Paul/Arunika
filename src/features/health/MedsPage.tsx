import { useState, type FormEvent } from 'react';
import { EmptyState, PageHeader } from '@/components/ui';
import { checkMedicine } from '@/domain/health/allergyCheck';
import { adherence, dosesFor, isActiveOn, timesFromNotation, type ScheduledDose } from '@/domain/health/meds';
import { useLanguage } from '@/i18n/LanguageContext';
import { formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';
import { AllergyWarnings, NeedProfile, Section } from './components';
import { useHealthRecord } from './useHealthRecord';

/** "08:00, 21:00" or "1+0+1" → sorted times. */
const parseTimes = (s: string) =>
  timesFromNotation(s) ??
  s
    .split(/[,\s]+/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => (/^\d:\d\d$/.test(x) ? `0${x}` : x));

/** A tick-box list of doses. Used on this page and the dashboard. */
export function DoseList({ doses, onToggle }: { doses: ScheduledDose[]; onToggle: (d: ScheduledDose) => void }) {
  const { t } = useLanguage();
  return (
    <ul className="dose-list">
      {doses.map((d) => (
        <li key={`${d.medication.id}-${d.time}`} className={d.taken ? 'taken' : ''}>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={d.taken}
              aria-label={t('health.med.markTaken', { name: d.medication.name, time: d.time })}
              onChange={() => onToggle(d)}
            />
            <span className="dose-time">{d.time}</span>
            <span>
              <strong>{d.medication.name}</strong>
              {d.medication.dose && ` · ${d.medication.dose}`}
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}

/** Daily medicine list, today's doses with ticks, and 7-day adherence. */
export function MedsPage() {
  const { t } = useLanguage();
  const { profile, record, error, run } = useHealthRecord();
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [times, setTimes] = useState('');
  const [startOn, setStartOn] = useState(today());
  const [endOn, setEndOn] = useState('');

  if (!profile) return <NeedProfile />;
  if (!record) return <p className="muted">{t('common.loading')}</p>;

  const day = today();
  const doses = dosesFor(day, record.medications, record.dosesTaken);
  const rate = adherence(day, 7, record.medications, record.dosesTaken);
  const toggle = (d: ScheduledDose) => run((id) => services.health.toggleDose(id, d.medication.id, day, d.time));
  const conflicts = name.trim() ? checkMedicine(name, record.allergies) : [];

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await run((id) =>
      services.health.addMedication(id, {
        name,
        dose: dose.trim() || undefined,
        times: parseTimes(times),
        startOn,
        endOn: endOn || undefined,
      }),
    );
    if (ok) {
      setName('');
      setDose('');
      setTimes('');
      setEndOn('');
    }
  };

  const current = record.medications.filter((m) => !m.endOn || m.endOn >= day);
  const past = record.medications.filter((m) => m.endOn && m.endOn < day);

  return (
    <>
      <PageHeader title={t('health.med.title')} subtitle={t('health.med.subtitle')} />
      {error && <p className="error">{error}</p>}

      <Section
        title={t('health.med.today')}
        action={rate !== undefined && <span className="badge badge-neutral">{t('health.med.adherence', { pct: Math.round(rate * 100) })}</span>}
      >
        {doses.length === 0 ? <EmptyState message={t('health.med.noneToday')} /> : <DoseList doses={doses} onToggle={toggle} />}
      </Section>

      <Section title={t('health.med.list')}>
        {current.length === 0 ? (
          <EmptyState message={t('health.med.noMeds')} />
        ) : (
          <div className="list">
            {current.map((m) => (
              <article key={m.id} className="card med">
                <div className="card-head">
                  <div>
                    <h3>
                      {m.name}
                      {m.dose && <span className="muted"> · {m.dose}</span>}
                    </h3>
                    <p className="muted">
                      {m.times.join(', ')}
                      {m.endOn && ` · ${t('health.med.until', { date: formatDate(m.endOn) })}`}
                      {!isActiveOn(m, day) && ` · ${t('health.med.start')} ${formatDate(m.startOn)}`}
                    </p>
                  </div>
                  <div className="row">
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => run((id) => services.health.stopMedication(id, m.id, day))}
                    >
                      {t('health.med.stop')}
                    </button>
                    <button
                      type="button"
                      className="link"
                      onClick={() => run((id) => services.health.removeMedication(id, m.id))}
                    >
                      {t('health.remove')}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        {past.length > 0 && (
          <ul className="muted past-codes">
            {past.map((m) => (
              <li key={m.id}>
                {m.name} · {t('health.med.stopped', { date: formatDate(m.endOn!) })}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t('health.med.add')}>
        <form className="form card" onSubmit={add}>
          <div className="grid-2">
            <label className="field">
              <span>{t('health.med.name')}</span>
              <input value={name} placeholder={t('health.visit.medicineHint')} onChange={(e) => setName(e.target.value)} required />
            </label>
            <label className="field">
              <span>{t('health.med.dose')}</span>
              <input value={dose} placeholder={t('health.visit.doseHint')} onChange={(e) => setDose(e.target.value)} />
            </label>
            <label className="field">
              <span>{t('health.med.times')}</span>
              <input value={times} placeholder={t('health.med.timesHint')} onChange={(e) => setTimes(e.target.value)} required />
            </label>
            <label className="field">
              <span>{t('health.med.start')}</span>
              <input type="date" value={startOn} onChange={(e) => setStartOn(e.target.value)} required />
            </label>
            <label className="field">
              <span>
                {t('health.med.end')} <small className="muted">{t('health.optional')}</small>
              </span>
              <input type="date" value={endOn} min={startOn} onChange={(e) => setEndOn(e.target.value)} />
            </label>
          </div>
          <AllergyWarnings conflicts={conflicts} />
          <button type="submit">{t('health.add')}</button>
        </form>
      </Section>
    </>
  );
}
