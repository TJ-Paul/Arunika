import { ConfirmButton } from '@/components/Undo';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/ui';
import { CHECKUP_PRESETS, checkupStatus, sortByDue } from '@/domain/health/checkups';
import type { RecurringCheckup } from '@/domain/health/types';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';
import { formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';
import { NeedProfile, Section } from './components';
import { useHealthRecord } from './useHealthRecord';

/** Doctor list link for a check-up: by specialty when known, else by search words. */
export const doctorLink = (c: Pick<RecurringCheckup, 'specialtyId' | 'searchHint'>) =>
  c.specialtyId
    ? `/doctors?specialty=${c.specialtyId}`
    : c.searchHint
      ? `/doctors?q=${encodeURIComponent(c.searchHint)}`
      : '/doctors';

/** "Overdue by 3 days" / "Due in 5 days" / "In 40 days", in the UI language. */
export function useDueLabel() {
  const { t } = useLanguage();
  return (c: RecurringCheckup) => {
    const s = checkupStatus(c, today());
    if (s.status === 'overdue') return { ...s, label: t('health.chk.overdue', { n: -s.days }) };
    if (s.days === 0) return { ...s, label: t('health.chk.dueToday') };
    if (s.status === 'due-soon') return { ...s, label: t('health.chk.dueSoon', { n: s.days }) };
    return { ...s, label: t('health.chk.upcoming', { n: s.days }) };
  };
}

/** Repeating check-ups (eye every 6 months, BP every 3 …) with due dates and one-tap "done". */
export function CheckupsPage() {
  const { t } = useLanguage();
  const dueLabel = useDueLabel();
  const { profile, record, error, run, remove } = useHealthRecord();
  const [title, setTitle] = useState('');
  const [every, setEvery] = useState('6');
  const [lastDone, setLastDone] = useState('');
  const [doneDates, setDoneDates] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState(false);
  const [showPresets, setShowPresets] = useState(false);

  if (!profile) return <NeedProfile />;
  if (!record) return <p className="muted">{t('common.loading')}</p>;

  const taken = new Set(record.checkups.map((c) => c.title));
  const presetTitle = (key: string) => t(`health.chk.preset.${key}` as MessageKey);

  const addCustom = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await run((id) =>
      services.health.addCheckup(id, {
        title: title.trim(),
        intervalMonths: Number(every),
        lastDone: lastDone || undefined,
        startOn: today(),
        searchHint: title.trim(),
      }),
    );
    if (ok) {
      setTitle('');
      setAdding(false);
      setLastDone('');
    }
  };

  return (
    <>
      {
        <div className="add-actions">
          <button
            type="button"
            className={`add-chip ${showPresets ? 'on' : ''}`}
            aria-expanded={showPresets}
            onClick={() => {
              setShowPresets((o) => !o);
              setAdding(false);
            }}
          >
            + {t('health.chk.presets')}
          </button>
          <button
            type="button"
            className={`add-chip ${adding ? 'on' : ''}`}
            aria-expanded={adding}
            onClick={() => {
              setAdding((o) => !o);
              setShowPresets(false);
            }}
          >
            + {t('health.chk.custom')}
          </button>
        </div>
      }
      {error && <p className="error">{error}</p>}

      {showPresets && (
        <Section title={t('health.chk.presets')}>
          <div className="preset-row">
            {CHECKUP_PRESETS.filter((p) => !taken.has(presetTitle(p.key))).map((p) => (
              <button
                key={p.key}
                type="button"
                className="secondary"
                onClick={() =>
                  run((id) =>
                    services.health.addCheckup(id, {
                      title: presetTitle(p.key),
                      intervalMonths: p.intervalMonths,
                      specialtyId: p.specialtyId,
                      searchHint: p.searchHint,
                      startOn: today(),
                    }),
                  )
                }
              >
                + {presetTitle(p.key)} · {t('health.chk.everyN', { n: p.intervalMonths })}
              </button>
            ))}
          </div>
          <button type="button" className="link" onClick={() => setShowPresets(false)}>
            {t('common.cancel')}
          </button>
        </Section>
      )}

      {adding && (
        <Section title={t('health.chk.custom')}>
          <form className="form card inline-form" onSubmit={addCustom}>
            <label className="field">
              <span>{t('health.chk.name')}</span>
              <input value={title} onChange={(e) => setTitle(e.target.value)} required />
            </label>
            <label className="field">
              <span>{t('health.chk.every')}</span>
              <input type="number" min={1} max={60} value={every} onChange={(e) => setEvery(e.target.value)} required />
            </label>
            <label className="field">
              <span>
                {t('health.chk.lastDone')} <small className="muted">{t('health.optional')}</small>
              </span>
              <input type="date" value={lastDone} max={today()} onChange={(e) => setLastDone(e.target.value)} />
            </label>
            <div className="row">
              <button type="submit">{t('health.add')}</button>
              <button type="button" className="secondary" onClick={() => setAdding(false)}>
                {t('common.cancel')}
              </button>
            </div>
          </form>
        </Section>
      )}

      <section className="checkup-list">
        {record.checkups.length === 0 ? (
          <EmptyState message={t('health.chk.none')} />
        ) : (
          <div className="list">
            {sortByDue(record.checkups).map((c) => {
              const s = dueLabel(c);
              const doneOn = doneDates[c.id] ?? today();
              return (
                <article key={c.id} className={`card checkup checkup-${s.status}`}>
                  <div className="card-head">
                    <div>
                      <h3>{c.title}</h3>
                      <p className="muted">
                        {t('health.chk.everyN', { n: c.intervalMonths })}
                        {c.lastDone && ` · ${t('health.chk.lastDone')}: ${formatDate(c.lastDone)}`}
                      </p>
                    </div>
                    <span
                      className={`badge ${s.status === 'overdue' ? 'badge-bad' : s.status === 'due-soon' ? 'badge-warn' : 'badge-neutral'}`}
                    >
                      {s.label}
                    </span>
                  </div>
                  <p>{t('health.chk.dueOn', { date: formatDate(s.due) })}</p>
                  <div className="row">
                    <label className="field compact">
                      <span className="sr-only">{t('health.chk.doneOn')}</span>
                      <input
                        type="date"
                        value={doneOn}
                        max={today()}
                        onChange={(e) => setDoneDates((d) => ({ ...d, [c.id]: e.target.value }))}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => run((id) => services.health.markCheckupDone(id, c.id, doneOn))}
                    >
                      ✓ {t('health.chk.done')}
                    </button>
                    <span className="row-end">
                      <Link to={doctorLink(c)}>{t('health.chk.findDoctor')}</Link>
                      <ConfirmButton
                        className="link quiet"
                        onConfirm={() => remove((id) => services.health.removeCheckup(id, c.id))}
                      >
                        {t('health.remove')}
                      </ConfirmButton>
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
