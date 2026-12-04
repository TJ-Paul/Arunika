import { ConfirmButton } from '@/components/Undo';
import { useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/ui';
import { checkMedicine } from '@/domain/health/allergyCheck';
import { timesFromNotation, type ScheduledDose } from '@/domain/health/meds';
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
  const { profile, record, error, run, remove } = useHealthRecord();
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [times, setTimes] = useState('');
  const [startOn, setStartOn] = useState(today());
  const [endOn, setEndOn] = useState('');
  const [adding, setAdding] = useState(false);

  if (!profile) return <NeedProfile />;
  if (!record) return <p className="muted">{t('common.loading')}</p>;

  const day = today();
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
      setAdding(false);
    }
  };

  const current = record.medications.filter((m) => !m.endOn || m.endOn >= day);
  const past = record.medications.filter((m) => m.endOn && m.endOn < day);

  return (
    <>
      {error && <p className="error">{error}</p>}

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
                      {m.times.join(', ')} ·{' '}
                      {m.endOn
                        ? `${formatDate(m.startOn)} – ${formatDate(m.endOn)}`
                        : `${t('health.med.start')} ${formatDate(m.startOn)}`}
                    </p>
                  </div>
                  <div className="row">
                    <ConfirmButton
                      className="secondary"
                      onConfirm={() => remove((id) => services.health.stopMedication(id, m.id, day))}
                    >
                      {t('health.med.stop')}
                    </ConfirmButton>
                    <ConfirmButton
                      className="link"
                      onConfirm={() => remove((id) => services.health.removeMedication(id, m.id))}
                    >
                      {t('health.remove')}
                    </ConfirmButton>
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

      {!adding ? (
        <button type="button" className="add-toggle" onClick={() => setAdding(true)}>
          + {t('health.med.add')}
        </button>
      ) : (
        <Section title={t('health.med.add')}>
          <form className="form card" onSubmit={add}>
            <div className="grid-2">
              <label className="field">
                <span>{t('health.med.name')}</span>
                <input
                  value={name}
                  placeholder={t('health.visit.medicineHint')}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>{t('health.med.dose')}</span>
                <input
                  value={dose}
                  placeholder={t('health.visit.doseHint')}
                  onChange={(e) => setDose(e.target.value)}
                />
              </label>
              <label className="field">
                <span>{t('health.med.times')}</span>
                <input
                  value={times}
                  placeholder={t('health.med.timesHint')}
                  onChange={(e) => setTimes(e.target.value)}
                  required
                />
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
            <div className="row">
              <button type="submit">{t('health.add')}</button>
              <button type="button" className="secondary" onClick={() => setAdding(false)}>
                {t('common.cancel')}
              </button>
            </div>
          </form>
        </Section>
      )}
    </>
  );
}
