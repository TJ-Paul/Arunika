/**
 * Pieces shared by the health pages: the "set up your profile" gate, allergy
 * warnings, the visit form (used by patients and by doctors with a code),
 * and a visit card.
 */
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { checkPrescription, type AllergyConflict } from '@/domain/health/allergyCheck';
import type { Allergy, MedicalVisit, PrescriptionItem } from '@/domain/health/types';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';
import { formatDate, today } from '@/lib/dates';

export function NeedProfile() {
  const { t } = useLanguage();
  return (
    <p className="card">
      <Link to="/profile">{t('health.needProfile')}</Link>
      {t('health.needProfileRest')}
    </p>
  );
}

/** Small page section with a heading and an optional link on the right. */
export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="h-section">
      <div className="h-section-head">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Lists allergy conflicts as a red/amber alert. Renders nothing when there are none. */
export function AllergyWarnings({ conflicts }: { conflicts: AllergyConflict[] }) {
  const { t } = useLanguage();
  if (conflicts.length === 0) return null;
  const avoid = conflicts.some((c) => c.level === 'avoid');
  return (
    <div className={`alert ${avoid ? 'alert-bad' : 'alert-warn'}`} role="alert">
      <strong>⚠ {t('health.allergy.title')}</strong>
      <ul>
        {conflicts.map((c, i) => (
          <li key={i}>
            {t(c.level === 'avoid' ? 'health.allergy.avoid' : 'health.allergy.caution', {
              medicine: c.medicine,
              allergy: c.allergy.substance,
              severity: t(`health.sev.${c.allergy.severity}` as MessageKey),
            })}
          </li>
        ))}
      </ul>
      <p className="muted detail">{t('health.allergy.note')}</p>
    </div>
  );
}

const EMPTY_ITEM: PrescriptionItem = { medicine: '' };

export type VisitInput = Omit<MedicalVisit, 'id' | 'recordedBy'>;

/**
 * Visit with diagnosis and prescription. Each medicine is checked against the
 * patient's allergies while it is typed. `fixedDoctor` hides the doctor field
 * (a doctor adding a visit is always themselves).
 */
export function VisitForm({
  allergies,
  fixedDoctor,
  offerDailyList,
  onSubmit,
  onCancel,
}: {
  allergies: Allergy[];
  fixedDoctor?: string;
  offerDailyList?: boolean;
  onSubmit: (visit: VisitInput, addToDaily: boolean) => Promise<boolean>;
  onCancel?: () => void;
}) {
  const { t } = useLanguage();
  const [date, setDate] = useState(today());
  const [doctorName, setDoctorName] = useState(fixedDoctor ?? '');
  const [facility, setFacility] = useState('');
  const [reason, setReason] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [tests, setTests] = useState('');
  const [notes, setNotes] = useState('');
  const [followUp, setFollowUp] = useState('');
  const [items, setItems] = useState<PrescriptionItem[]>([{ ...EMPTY_ITEM }]);
  const [addToDaily, setAddToDaily] = useState(false);

  const conflicts = checkPrescription(
    items.map((i) => i.medicine).filter((m) => m.trim()),
    allergies,
  );
  const setItem = (i: number, change: Partial<PrescriptionItem>) =>
    setItems((list) => list.map((it, j) => (j === i ? { ...it, ...change } : it)));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const opt = (s: string) => s.trim() || undefined;
    const ok = await onSubmit(
      {
        date,
        doctorName: fixedDoctor ?? doctorName,
        facility: opt(facility),
        reason,
        diagnosis: opt(diagnosis),
        tests: opt(tests),
        notes: opt(notes),
        followUp: opt(followUp),
        prescription: items.map((it) => ({
          ...it,
          medicine: it.medicine.trim(),
          dose: it.dose?.trim() || undefined,
          frequency: it.frequency?.trim() || undefined,
        })),
      },
      addToDaily,
    );
    if (ok) {
      setReason('');
      setDiagnosis('');
      setTests('');
      setNotes('');
      setFollowUp('');
      setItems([{ ...EMPTY_ITEM }]);
    }
  };

  return (
    <form className="form card" onSubmit={submit}>
      <div className="grid-2">
        <label className="field">
          <span>{t('health.date')}</span>
          <input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} required />
        </label>
        {!fixedDoctor && (
          <label className="field">
            <span>{t('health.visit.doctor')}</span>
            <input
              value={doctorName}
              placeholder={t('health.visit.doctorHint')}
              onChange={(e) => setDoctorName(e.target.value)}
              required
            />
          </label>
        )}
        <label className="field">
          <span>
            {t('health.visit.facility')} <small className="muted">{t('health.optional')}</small>
          </span>
          <input value={facility} onChange={(e) => setFacility(e.target.value)} />
        </label>
        <label className="field">
          <span>{t('health.visit.reason')}</span>
          <input
            value={reason}
            placeholder={t('health.visit.reasonHint')}
            onChange={(e) => setReason(e.target.value)}
            required
          />
        </label>
        <label className="field">
          <span>{t('health.visit.diagnosis')}</span>
          <input value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} />
        </label>
        <label className="field">
          <span>{t('health.visit.tests')}</span>
          <input value={tests} onChange={(e) => setTests(e.target.value)} />
        </label>
      </div>

      <fieldset className="rx">
        <legend>{t('health.rec.prescription')}</legend>
        {items.map((it, i) => (
          <div className="rx-row" key={i}>
            <label className="field">
              <span>{t('health.visit.medicine')}</span>
              <input
                value={it.medicine}
                placeholder={t('health.visit.medicineHint')}
                onChange={(e) => setItem(i, { medicine: e.target.value })}
              />
            </label>
            <label className="field">
              <span>{t('health.visit.dose')}</span>
              <input
                value={it.dose ?? ''}
                placeholder={t('health.visit.doseHint')}
                onChange={(e) => setItem(i, { dose: e.target.value })}
              />
            </label>
            <label className="field">
              <span>{t('health.visit.frequency')}</span>
              <input
                value={it.frequency ?? ''}
                placeholder={t('health.visit.frequencyHint')}
                onChange={(e) => setItem(i, { frequency: e.target.value })}
              />
            </label>
            <label className="field">
              <span>{t('health.visit.days')}</span>
              <input
                type="number"
                min={1}
                value={it.durationDays ?? ''}
                onChange={(e) => setItem(i, { durationDays: e.target.value ? Number(e.target.value) : undefined })}
              />
            </label>
            {items.length > 1 && (
              <button
                type="button"
                className="link"
                aria-label={`${t('health.remove')} ${it.medicine}`}
                onClick={() => setItems((list) => list.filter((_, j) => j !== i))}
              >
                ✕
              </button>
            )}
          </div>
        ))}
        <button type="button" className="secondary" onClick={() => setItems((l) => [...l, { ...EMPTY_ITEM }])}>
          {t('health.visit.addMedicine')}
        </button>
      </fieldset>

      <AllergyWarnings conflicts={conflicts} />

      <div className="grid-2">
        <label className="field">
          <span>{t('health.visit.followUp')}</span>
          <input type="date" value={followUp} min={date} onChange={(e) => setFollowUp(e.target.value)} />
        </label>
        <label className="field">
          <span>{t('health.notes')}</span>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
      </div>
      {offerDailyList && (
        <label className="checkbox">
          <input type="checkbox" checked={addToDaily} onChange={(e) => setAddToDaily(e.target.checked)} />
          {t('health.visit.addToDaily')}
        </label>
      )}
      <div className="row">
        <button type="submit">{t('health.visit.save')}</button>
        {onCancel && (
          <button type="button" className="secondary" onClick={onCancel}>
            {t('health.cancel')}
          </button>
        )}
      </div>
    </form>
  );
}

/** One past visit, newest-first lists use this. */
export function VisitCard({ visit, actions }: { visit: MedicalVisit; actions?: ReactNode }) {
  const { t } = useLanguage();
  return (
    <article className="card visit">
      <div className="card-head">
        <div>
          <h3>{visit.reason}</h3>
          <p className="muted">
            {formatDate(visit.date)} · {visit.doctorName}
            {visit.facility && ` · ${visit.facility}`}
          </p>
        </div>
        {visit.recordedBy === 'doctor' && <span className="badge badge-ok">{t('health.rec.byDoctor')}</span>}
      </div>
      {visit.diagnosis && (
        <p>
          <strong>{t('health.rec.diagnosis')}:</strong> {visit.diagnosis}
        </p>
      )}
      {visit.prescription.length > 0 && (
        <ul className="rx-list">
          {visit.prescription.map((p, i) => (
            <li key={i}>
              <strong>{p.medicine}</strong>
              {[p.dose, p.frequency, p.durationDays && `${p.durationDays} ${t('health.visit.days')}`]
                .filter(Boolean)
                .map((x) => ` · ${x}`)
                .join('')}
            </li>
          ))}
        </ul>
      )}
      {visit.tests && (
        <p>
          <strong>{t('health.rec.tests')}:</strong> {visit.tests}
        </p>
      )}
      {visit.notes && <p className="muted">{visit.notes}</p>}
      {visit.followUp && <p className="muted">{t('health.rec.followUp', { date: formatDate(visit.followUp) })}</p>}
      {actions && <div className="row">{actions}</div>}
    </article>
  );
}

/** Newest first. */
export const byDateDesc = <T extends { date: string }>(list: T[]) =>
  [...list].sort((a, b) => b.date.localeCompare(a.date));
