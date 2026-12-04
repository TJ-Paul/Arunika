import { ConfirmButton } from '@/components/Undo';
import { useState, type FormEvent } from 'react';
import { TextField } from '@/components/ui';
import { dosesFor } from '@/domain/health/meds';
import type { Child, MaternalRecord } from '@/domain/maternal/types';
import { useLanguage } from '@/i18n/LanguageContext';
import { addDays, formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';
import { DoseList } from '../health/MedsPage';

/** A child's medicines: today's doses to tick, the full list, and a form to add one. */
export function ChildMeds({
  child,
  record,
  run,
  remove,
}: {
  child: Child;
  record: MaternalRecord;
  run: (write: (patientId: string) => Promise<MaternalRecord>) => Promise<boolean>;
  remove: (write: (patientId: string) => Promise<MaternalRecord>) => Promise<boolean>;
}) {
  const { t } = useLanguage();
  const day = today();
  const meds = record.childMeds.filter((m) => m.childId === child.id);
  const doses = dosesFor(day, meds, record.childDosesTaken);
  const left = doses.filter((d) => !d.taken).length;

  return (
    <>
      <section className="card">
        <div className="card-head">
          <h2>{t('baby.medsToday')}</h2>
          {doses.length > 0 && (
            <span className={`badge ${left === 0 ? 'badge-ok' : 'badge-warn'}`}>
              {left === 0 ? t('baby.allGiven') : t('baby.medsLeft', { n: left })}
            </span>
          )}
        </div>
        {doses.length === 0 ? (
          <p className="muted">{t('baby.medsNone', { name: child.name })}</p>
        ) : (
          <DoseList
            doses={doses}
            onToggle={(d) => run((pid) => services.maternal.toggleChildDose(pid, d.medication.id, day, d.time))}
          />
        )}
      </section>

      {meds.length > 0 && (
        <section className="card">
          <h2>{t('baby.medList')}</h2>
          <ul className="plain-list">
            {meds.map((m) => (
              <li key={m.id} className="row">
                <span>
                  <strong>{m.name}</strong> {m.dose && `· ${m.dose}`} · {m.times.join(', ')} ·{' '}
                  <span className="muted">
                    {m.endOn ? t('baby.until', { date: formatDate(m.endOn) }) : t('baby.ongoing')}
                  </span>
                </span>
                <ConfirmButton
                  className="link"
                  onConfirm={() => remove((pid) => services.maternal.removeChildMed(pid, m.id))}
                >
                  {t('maternal.remove')}
                </ConfirmButton>
              </li>
            ))}
          </ul>
        </section>
      )}

      <AddChildMed
        onAdd={(med) => run((pid) => services.maternal.addChildMed(pid, { ...med, childId: child.id, startOn: day }))}
      />
    </>
  );
}

function AddChildMed({
  onAdd,
}: {
  onAdd: (m: { name: string; dose?: string; times: string[]; endOn?: string }) => Promise<boolean>;
}) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [times, setTimes] = useState('08:00');
  const [days, setDays] = useState('');

  if (!open)
    return (
      <button type="button" className="secondary" onClick={() => setOpen(true)}>
        {t('baby.addMed')}
      </button>
    );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = Number(days);
    const ok = await onAdd({
      name,
      dose: dose.trim() || undefined,
      times: times.split(/[,\s]+/),
      endOn: days && n > 0 ? addDays(today(), n - 1) : undefined,
    });
    if (ok) {
      setOpen(false);
      setName('');
      setDose('');
      setDays('');
    }
  };

  return (
    <form className="card form" onSubmit={submit}>
      <h3>{t('baby.addMed')}</h3>
      <TextField label={t('baby.medName')} value={name} onChange={setName} required />
      <TextField label={t('baby.medDose')} value={dose} onChange={setDose} />
      <TextField label={t('baby.medTimes')} value={times} onChange={setTimes} required />
      <TextField label={t('baby.medDays')} type="number" value={days} onChange={setDays} />
      <div className="row">
        <button type="submit">{t('common.save')}</button>
        <button type="button" className="secondary" onClick={() => setOpen(false)}>
          {t('common.cancel')}
        </button>
      </div>
    </form>
  );
}
