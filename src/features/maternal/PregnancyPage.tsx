import { ConfirmButton } from '@/components/Undo';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, EmptyState, PageHeader, SelectField, TextField } from '@/components/ui';
import {
  ancSchedule,
  bloodPressureLevel,
  gestationalAge,
  isAnaemic,
  type BpLevel,
  type ContactStatus,
} from '@/domain/maternal/pregnancy';
import type { CareVisit, Pregnancy, Sex } from '@/domain/maternal/types';
import { localDigits } from '@/i18n/digits';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';
import type { Language } from '@/i18n/runtime';
import { formatDate, today } from '@/lib/dates';
import { formatNumber } from '@/lib/format';
import { services } from '@/services/container';
import { useMaternalRecord } from './useMaternalRecord';

/** Badge style and translation key for each checkup status. */
const CONTACT_BADGE: Record<ContactStatus, { cls: string; label: MessageKey }> = {
  done: { cls: 'badge-ok', label: 'maternal.contact.done' },
  due: { cls: 'badge-warn', label: 'maternal.status.dueNow' },
  missed: { cls: 'badge-bad', label: 'maternal.contact.missed' },
  upcoming: { cls: 'badge-neutral', label: 'maternal.status.upcoming' },
};

/** Translation key of the warning shown for the latest blood-pressure reading. */
const BP_NOTE: Record<BpLevel, MessageKey | undefined> = {
  normal: undefined,
  high: 'maternal.bpHigh',
  severe: 'maternal.bpSevere',
};

/** "120/80" in the current language's digits. */
const bpText = (sys: number | undefined, dia: number | undefined, language: Language) =>
  localDigits(`${sys}/${dia}`, language);

/** Week-by-week tracker: schedule, checkup log and warning flags. */
export function PregnancyPage() {
  const { t, language } = useLanguage();
  const { record, error, run, remove } = useMaternalRecord();
  if (!record) return <p className="muted">{t('common.loading')}</p>;

  const pregnancy = services.maternal.activePregnancy(record);
  if (!pregnancy) {
    return <EmptyState message={t('maternal.noPregnancy')} />;
  }

  const visits = record.visits
    .filter((v) => v.pregnancyId === pregnancy.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const age = gestationalAge(pregnancy.edd, today());
  const schedule = ancSchedule(
    pregnancy.edd,
    today(),
    visits.filter((v) => v.kind === 'anc').map((v) => v.date),
  );
  const latestBp = visits.find((v) => v.bpSystolic !== undefined);
  const bpLevel = latestBp && bloodPressureLevel(latestBp.bpSystolic, latestBp.bpDiastolic);

  return (
    <>
      <PageHeader
        title={t('maternal.weekAndDays', { weeks: age.weeks, days: age.days })}
        subtitle={t('maternal.pregSubtitle', {
          n: age.trimester,
          date: formatDate(pregnancy.edd),
          left:
            age.daysToDue >= 0
              ? t('maternal.daysToGoPlain', { n: age.daysToDue })
              : t('maternal.daysPastDuePlain', { n: -age.daysToDue }),
        })}
        actions={<Link to="/mother">← {t('home.pregnancy.title')}</Link>}
      />

      {bpLevel && BP_NOTE[bpLevel] && (
        <p className={bpLevel === 'severe' ? 'alert alert-bad' : 'alert alert-warn'}>
          {t(BP_NOTE[bpLevel]!)}{' '}
          {t('maternal.lastReading', {
            bp: bpText(latestBp!.bpSystolic, latestBp!.bpDiastolic, language),
            date: formatDate(latestBp!.date),
          })}
          {bpLevel === 'severe' && (
            <>
              {' '}
              <Link to="/nearby?emergency=1&specialty=gynae">{t('maternal.findHospital')}</Link>
            </>
          )}
        </p>
      )}
      {age.daysToDue < 0 && <p className="alert alert-warn">{t('maternal.pastDue')}</p>}

      <RiskNotes
        pregnancy={pregnancy}
        onSave={(riskNotes) => run((id) => services.maternal.updatePregnancy(id, pregnancy.id, { riskNotes }))}
      />

      <h2>{t('maternal.scheduleTitle')}</h2>
      <table className="table">
        <thead>
          <tr>
            <th>{t('maternal.th.visit')}</th>
            <th>{t('maternal.th.around')}</th>
            <th>{t('maternal.th.whatHappens')}</th>
            <th>{t('maternal.th.status')}</th>
          </tr>
        </thead>
        <tbody>
          {schedule.map((c) => (
            <tr key={c.number}>
              <td>
                {t('maternal.ancN', { n: c.number })}
                <div className="muted">{t('maternal.weekN', { n: c.week })}</div>
              </td>
              <td>{formatDate(c.date)}</td>
              <td>{language === 'bn' ? c.focusBn : c.focus}</td>
              <td>
                <span className={`badge ${CONTACT_BADGE[c.status].cls}`}>{t(CONTACT_BADGE[c.status].label)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>{t('maternal.logTitle')}</h2>
      <AddVisitForm
        onSubmit={(v) => run((id) => services.maternal.addVisit(id, { ...v, pregnancyId: pregnancy.id }))}
      />
      {visits.length === 0 ? (
        <EmptyState message={t('maternal.noVisits')} />
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>{t('maternal.date')}</th>
              <th>{t('maternal.th.bp')}</th>
              <th>{t('maternal.weight')}</th>
              <th>{t('maternal.th.hb')}</th>
              <th>{t('maternal.notes')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {visits.map((v) => (
              <VisitRow key={v.id} visit={v} onRemove={() => remove((id) => services.maternal.removeVisit(id, v.id))} />
            ))}
          </tbody>
        </table>
      )}

      <h2>{t('maternal.bornTitle')}</h2>
      <BirthForm onSubmit={(input) => run((id) => services.maternal.endPregnancy(id, pregnancy.id, input))} />

      {error && <p className="error">{error}</p>}
      <p className="muted">{t('maternal.pregDisclaimer')}</p>
    </>
  );
}

function VisitRow({ visit: v, onRemove }: { visit: CareVisit; onRemove: () => void }) {
  const { t, language } = useLanguage();
  const bp = bloodPressureLevel(v.bpSystolic, v.bpDiastolic);
  return (
    <tr>
      <td>
        {formatDate(v.date)}
        <div className="muted">{t(v.kind === 'pnc' ? 'maternal.kind.pnc' : 'maternal.kind.anc')}</div>
      </td>
      <td>
        {v.bpSystolic !== undefined ? bpText(v.bpSystolic, v.bpDiastolic, language) : '—'}{' '}
        {bp === 'high' && <span className="badge badge-warn">{t('maternal.bpBadgeHigh')}</span>}
        {bp === 'severe' && <span className="badge badge-bad">{t('maternal.bpBadgeSevere')}</span>}
      </td>
      <td>{v.weightKg !== undefined ? t('maternal.kgValue', { n: v.weightKg }) : '—'}</td>
      <td>
        {v.hb !== undefined ? t('maternal.hbValue', { n: v.hb }) : '—'}{' '}
        {isAnaemic(v.hb) && <span className="badge badge-warn">{t('maternal.hbLow')}</span>}
      </td>
      <td>{v.notes}</td>
      <td>
        <ConfirmButton onConfirm={onRemove}>{t('maternal.remove')}</ConfirmButton>
      </td>
    </tr>
  );
}

const num = (s: string) => (s.trim() === '' ? undefined : Number(s));

function AddVisitForm({ onSubmit }: { onSubmit: (v: Omit<CareVisit, 'id' | 'pregnancyId'>) => Promise<boolean> }) {
  const { t } = useLanguage();
  const [date, setDate] = useState(today());
  const [sys, setSys] = useState('');
  const [dia, setDia] = useState('');
  const [weight, setWeight] = useState('');
  const [hb, setHb] = useState('');
  const [notes, setNotes] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onSubmit({
      kind: 'anc',
      date,
      bpSystolic: num(sys),
      bpDiastolic: num(dia),
      weightKg: num(weight),
      hb: num(hb),
      notes: notes.trim() || undefined,
    });
    if (ok) {
      setSys('');
      setDia('');
      setWeight('');
      setHb('');
      setNotes('');
    }
  };

  return (
    <form className="filter-bar" onSubmit={submit}>
      <TextField label={t('maternal.date')} type="date" value={date} onChange={setDate} required />
      <TextField
        label={t('maternal.bpTop')}
        type="number"
        value={sys}
        onChange={setSys}
        placeholder={formatNumber(120)}
      />
      <TextField
        label={t('maternal.bpBottom')}
        type="number"
        value={dia}
        onChange={setDia}
        placeholder={formatNumber(80)}
      />
      <TextField label={t('maternal.weightKgLabel')} type="number" step="0.1" value={weight} onChange={setWeight} />
      <TextField label={t('maternal.hbLabel')} type="number" step="0.1" value={hb} onChange={setHb} />
      <TextField
        label={t('maternal.notes')}
        value={notes}
        onChange={setNotes}
        placeholder={t('maternal.notesPlaceholder')}
      />
      <button type="submit" disabled={(sys === '') !== (dia === '')} title={t('maternal.bpBothHint')}>
        {t('maternal.addCheckup')}
      </button>
    </form>
  );
}

function RiskNotes({ pregnancy, onSave }: { pregnancy: Pregnancy; onSave: (notes: string) => void }) {
  const { t } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [notes, setNotes] = useState(pregnancy.riskNotes ?? '');
  return (
    <Card>
      <div className="card-head">
        <h3>{t('maternal.riskTitle')}</h3>
        {!editing && (
          <button type="button" className="link" onClick={() => setEditing(true)}>
            {t('maternal.edit')}
          </button>
        )}
      </div>
      {editing ? (
        <div className="form">
          <TextField label={t('maternal.riskLabel')} value={notes} onChange={setNotes} />
          <button
            type="button"
            onClick={() => {
              onSave(notes);
              setEditing(false);
            }}
          >
            {t('common.save')}
          </button>
        </div>
      ) : (
        <p>{pregnancy.riskNotes ?? <span className="muted">{t('maternal.noneRecorded')}</span>}</p>
      )}
    </Card>
  );
}

function BirthForm({
  onSubmit,
}: {
  onSubmit: (input: { date: string; baby?: { name: string; sex: Sex; birthWeightKg?: number } }) => Promise<boolean>;
}) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [date, setDate] = useState(today());
  const [name, setName] = useState('');
  const [sex, setSex] = useState('');
  const [weight, setWeight] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!window.confirm(t('maternal.confirmBirth'))) return;
    const ok = await onSubmit({
      date,
      baby: name.trim() && sex ? { name, sex: sex as Sex, birthWeightKg: num(weight) } : undefined,
    });
    if (ok) navigate('/baby');
  };

  return (
    <form className="card form" onSubmit={submit}>
      <p className="muted">{t('maternal.congrats')}</p>
      <TextField label={t('maternal.dateOfBirth')} type="date" value={date} onChange={setDate} required />
      <TextField label={t('maternal.babyName')} value={name} onChange={setName} />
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
      <TextField label={t('maternal.birthWeight')} type="number" step="0.01" value={weight} onChange={setWeight} />
      <button type="submit">{t('maternal.saveBirth')}</button>
    </form>
  );
}
