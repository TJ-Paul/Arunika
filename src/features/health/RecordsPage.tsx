import { ConfirmButton } from '@/components/Undo';
import { useState, type FormEvent } from 'react';
import { EmptyState } from '@/components/ui';
import { timesFromNotation } from '@/domain/health/meds';
import type { Severity } from '@/domain/health/types';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';
import { addDays, formatDate } from '@/lib/dates';
import { services } from '@/services/container';
import { byDateDesc, NeedProfile, Section, VisitCard, VisitForm, type VisitInput } from './components';
import { useHealthRecord } from './useHealthRecord';

const SEVERITIES: Severity[] = ['mild', 'moderate', 'severe'];

/** Medical history: allergies, long-term conditions and past visits with prescriptions. */
export function RecordsPage() {
  const { t } = useLanguage();
  const { profile, record, error, run, remove } = useHealthRecord();
  const [adding, setAdding] = useState(false);
  const [substance, setSubstance] = useState('');
  const [reaction, setReaction] = useState('');
  const [severity, setSeverity] = useState<Severity>('moderate');
  const [condition, setCondition] = useState('');
  const [since, setSince] = useState('');
  const [addingAllergy, setAddingAllergy] = useState(false);
  const [addingCondition, setAddingCondition] = useState(false);

  if (!profile) return <NeedProfile />;
  if (!record) return <p className="muted">{t('common.loading')}</p>;

  const addAllergy = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await run((id) =>
      services.health.addAllergy(id, { substance, reaction: reaction.trim() || undefined, severity }),
    );
    if (ok) {
      setSubstance('');
      setReaction('');
      setAddingAllergy(false);
    }
  };
  const addCondition = async (e: FormEvent) => {
    e.preventDefault();
    if (await run((id) => services.health.addCondition(id, { name: condition, since: since || undefined }))) {
      setCondition('');
      setSince('');
      setAddingCondition(false);
    }
  };

  /** Saves the visit and, if asked, puts its medicines on the daily list. */
  const saveVisit = (visit: VisitInput, addToDaily: boolean) =>
    run(async (id) => {
      let next = await services.health.addVisit(id, { ...visit, recordedBy: 'patient' });
      if (addToDaily) {
        for (const p of visit.prescription.filter((x) => x.medicine.trim())) {
          next = await services.health.addMedication(id, {
            name: p.medicine,
            dose: p.dose,
            times: timesFromNotation(p.frequency ?? '') ?? ['08:00'],
            startOn: visit.date,
            endOn: p.durationDays ? addDays(visit.date, p.durationDays - 1) : undefined,
          });
        }
      }
      setAdding(false);
      return next;
    });

  return (
    <>
      {error && <p className="error">{error}</p>}

      <div className="grid-2">
        <Section title={t('health.rec.allergies')}>
          {record.allergies.length === 0 ? (
            <EmptyState message={t('health.rec.noAllergies')} />
          ) : (
            <ul className="chip-list">
              {record.allergies.map((a) => (
                <li key={a.id} className={`chip chip-${a.severity}`}>
                  <span>
                    <strong>{a.substance}</strong> · {t(`health.sev.${a.severity}` as MessageKey)}
                    {a.reaction && ` · ${a.reaction}`}
                  </span>
                  <ConfirmButton
                    className="link"
                    ariaLabel={`${t('health.remove')} ${a.substance}`}
                    onConfirm={() => remove((id) => services.health.removeAllergy(id, a.id))}
                  >
                    ✕
                  </ConfirmButton>
                </li>
              ))}
            </ul>
          )}
          {!addingAllergy ? (
            <button type="button" className="add-toggle" onClick={() => setAddingAllergy(true)}>
              + {t('health.rec.addAllergy')}
            </button>
          ) : (
            <form className="form inline-form" onSubmit={addAllergy}>
              <label className="field">
                <span>{t('health.rec.substance')}</span>
                <input
                  value={substance}
                  placeholder={t('health.rec.substanceHint')}
                  onChange={(e) => setSubstance(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>{t('health.rec.reaction')}</span>
                <input
                  value={reaction}
                  placeholder={t('health.rec.reactionHint')}
                  onChange={(e) => setReaction(e.target.value)}
                />
              </label>
              <label className="field">
                <span>{t('health.rec.severity')}</span>
                <select value={severity} onChange={(e) => setSeverity(e.target.value as Severity)}>
                  {SEVERITIES.map((s) => (
                    <option key={s} value={s}>
                      {t(`health.sev.${s}` as MessageKey)}
                    </option>
                  ))}
                </select>
              </label>
              <div className="row">
                <button type="submit">{t('health.add')}</button>
                <button type="button" className="secondary" onClick={() => setAddingAllergy(false)}>
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          )}
        </Section>

        <Section title={t('health.rec.conditions')}>
          {record.conditions.length === 0 ? (
            <EmptyState message={t('health.rec.noConditions')} />
          ) : (
            <ul className="chip-list">
              {record.conditions.map((c) => (
                <li key={c.id} className="chip">
                  <span>
                    <strong>{c.name}</strong>
                    {c.since && ` · ${t('health.rec.since')} ${formatDate(c.since)}`}
                  </span>
                  <ConfirmButton
                    className="link"
                    ariaLabel={`${t('health.remove')} ${c.name}`}
                    onConfirm={() => remove((id) => services.health.removeCondition(id, c.id))}
                  >
                    ✕
                  </ConfirmButton>
                </li>
              ))}
            </ul>
          )}
          {!addingCondition ? (
            <button type="button" className="add-toggle" onClick={() => setAddingCondition(true)}>
              + {t('health.rec.addCondition')}
            </button>
          ) : (
            <form className="form inline-form" onSubmit={addCondition}>
              <label className="field">
                <span>{t('health.rec.condition')}</span>
                <input
                  value={condition}
                  placeholder={t('health.rec.conditionHint')}
                  onChange={(e) => setCondition(e.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>{t('health.rec.since')}</span>
                <input type="date" value={since} onChange={(e) => setSince(e.target.value)} />
              </label>
              <div className="row">
                <button type="submit">{t('health.add')}</button>
                <button type="button" className="secondary" onClick={() => setAddingCondition(false)}>
                  {t('common.cancel')}
                </button>
              </div>
            </form>
          )}
        </Section>
      </div>

      <Section
        title={t('health.rec.visits')}
        action={
          !adding && (
            <button type="button" onClick={() => setAdding(true)}>
              {t('health.rec.addVisit')}
            </button>
          )
        }
      >
        {adding && (
          <VisitForm
            allergies={record.allergies}
            offerDailyList
            onSubmit={saveVisit}
            onCancel={() => setAdding(false)}
          />
        )}
        {record.visits.length === 0 && !adding ? (
          <EmptyState message={t('health.rec.noVisits')} />
        ) : (
          <div className="list">
            {byDateDesc(record.visits).map((v) => (
              <VisitCard
                key={v.id}
                visit={v}
                actions={
                  <ConfirmButton
                    className="link"
                    onConfirm={() => remove((id) => services.health.removeVisit(id, v.id))}
                  >
                    {t('health.remove')}
                  </ConfirmButton>
                }
              />
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
