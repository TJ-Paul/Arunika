import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useProfile } from '@/app/ProfileContext';
import { EmptyState, PageHeader } from '@/components/ui';
import { minutesLeft } from '@/domain/health/access';
import { checkMedicine } from '@/domain/health/allergyCheck';
import { isActiveOn } from '@/domain/health/meds';
import type { AccessGrant, HealthRecord } from '@/domain/health/types';
import type { PatientProfile } from '@/domain/types';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';
import { localizeMessage } from '@/i18n/serviceMessages';
import { daysBetween, today } from '@/lib/dates';
import { services } from '@/services/container';
import { HealthValidationError } from '@/services/healthService';
import { AllergyWarnings, byDateDesc, Section, VisitCard, VisitForm } from './components';

interface Session {
  patient: PatientProfile;
  record: HealthRecord;
  grant: AccessGrant;
  doctorName: string;
}

/**
 * The doctor's side: enter the patient's mobile number and the code they were
 * given, then see allergies first, current medicines, conditions and past
 * visits — and, if the code allows it, add today's visit with live allergy
 * checks. Nothing opens without a live code.
 */
export function DoctorAccessPage() {
  const { t, language } = useLanguage();
  const { profile: signedInPatient, doctor } = useProfile();
  const doctorName = doctor?.name ?? '';
  const samples = services.samples.list();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [session, setSession] = useState<Session>();
  const [saved, setSaved] = useState(false);
  const [check, setCheck] = useState('');

  const message = (e: unknown) =>
    localizeMessage(e instanceof HealthValidationError ? e.message : 'Something went wrong. Please try again.');

  /** The patient a phone number belongs to (demo: sample patients, or whoever is signed in on this phone). */
  const patientByPhone = (p: string) => {
    const digits = p.replace(/\D/g, '').slice(-10);
    return [...samples.map((x) => x.profile), ...(signedInPatient ? [signedInPatient] : [])].find(
      (x) => x.phone.replace(/\D/g, '').slice(-10) === digits,
    );
  };

  const openWith = async (patient: PatientProfile | undefined, accessCode: string, phoneInput: string) => {
    setError(undefined);
    setSaved(false);
    try {
      const { record, grant } = await services.health.openAsDoctor(patient, {
        phone: phoneInput,
        code: accessCode,
        doctorName,
      });
      setSession({ patient: patient!, record, grant, doctorName });
      setCode('');
    } catch (err) {
      setError(message(err));
    }
  };

  const open = (e: FormEvent) => {
    e.preventDefault();
    return openWith(patientByPhone(phone), code, phone);
  };

  /** Demo shortcut: the patient has shared with this doctor, so issue a code on their behalf and open. */
  const openSample = async (patient: PatientProfile) => {
    const rec = await services.health.createAccessCode(patient.id, true);
    await openWith(patient, rec.grants[0].code, patient.phone);
  };

  // Only signed-in doctors can open records (demo sign-in).
  if (!doctor) {
    return (
      <>
        <PageHeader title={t('health.doc.portal')} />
        <section className="card narrow">
          <p>{t('health.doc.signInFirst')}</p>
          <p>
            <Link to="/login" className="button">
              {t('personal.auth.signIn')}
            </Link>
          </p>
        </section>
      </>
    );
  }

  if (!session) {
    return (
      <>
        <PageHeader title={t('health.doc.portal')} subtitle={`${doctor.name} · ${doctor.specialty[language]}`} />

        <Section title={t('health.doc.myPatients')}>
          <p className="muted detail">{t('health.doc.myPatientsText')}</p>
          <div className="demo-list">
            {samples.map(({ profile: p, summary }) => (
              <button key={p.id} type="button" className="demo-item" onClick={() => openSample(p)}>
                <strong>{p.name}</strong>
                <span className="muted">{summary[language]}</span>
              </button>
            ))}
          </div>
        </Section>

        <h2>{t('health.doc.orCode')}</h2>
        <form className="form card narrow" onSubmit={open}>
          <label className="field">
            <span>{t('health.doc.phone')}</span>
            <input
              type="tel"
              value={phone}
              placeholder="01XXXXXXXXX"
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>{t('health.doc.code')}</span>
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              pattern="\d{6}"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              required
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button type="submit">{t('health.doc.open')}</button>
        </form>
        <p className="muted detail">{t('health.share.prototype')}</p>
      </>
    );
  }

  const { record, grant, patient: profile } = session;
  const now = new Date();
  const expired = minutesLeft(grant, now) === 0;
  const age = profile.dob ? Math.floor(daysBetween(profile.dob, today()) / 365.25) : undefined;
  const activeMeds = record.medications.filter((m) => isActiveOn(m, today()));

  return (
    <>
      <PageHeader
        title={profile.name}
        subtitle={[age !== undefined && t('health.doc.age', { n: age }), profile.bloodGroup]
          .filter(Boolean)
          .join(' · ')}
        actions={
          <button type="button" className="secondary" onClick={() => setSession(undefined)}>
            {t('health.doc.close')}
          </button>
        }
      />
      <p className="muted">
        {t('health.doc.expires', { n: minutesLeft(grant, now) })} · {t('health.doc.logged')}
      </p>

      <section className={`card allergy-panel ${record.allergies.length ? 'has-allergies' : ''}`}>
        <h2>⚠ {t('health.rec.allergies')}</h2>
        {record.allergies.length === 0 ? (
          <p>{t('health.rec.noAllergies')}</p>
        ) : (
          <ul className="chip-list">
            {record.allergies.map((a) => (
              <li key={a.id} className={`chip chip-${a.severity}`}>
                <strong>{a.substance}</strong> · {t(`health.sev.${a.severity}` as MessageKey)}
                {a.reaction && ` · ${a.reaction}`}
              </li>
            ))}
          </ul>
        )}
        <label className="field">
          <span>{t('health.allergy.checkTitle')}</span>
          <input value={check} placeholder={t('health.allergy.checkHint')} onChange={(e) => setCheck(e.target.value)} />
        </label>
        {check.trim() &&
          (checkMedicine(check, record.allergies).length ? (
            <AllergyWarnings conflicts={checkMedicine(check, record.allergies)} />
          ) : (
            <p className="success">✓ {t('health.allergy.clear')}</p>
          ))}
      </section>

      <div className="grid-2">
        <Section title={t('health.doc.meds')}>
          {activeMeds.length === 0 ? (
            <EmptyState message={t('health.med.noMeds')} />
          ) : (
            <ul className="rx-list">
              {activeMeds.map((m) => (
                <li key={m.id}>
                  <strong>{m.name}</strong>
                  {m.dose && ` · ${m.dose}`} · {m.times.join(', ')}
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title={t('health.rec.conditions')}>
          {record.conditions.length === 0 ? (
            <EmptyState message={t('health.rec.noConditions')} />
          ) : (
            <ul className="rx-list">
              {record.conditions.map((c) => (
                <li key={c.id}>{c.name}</li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      {grant.canAddVisit && !expired && (
        <Section title={t('health.doc.addVisit')}>
          {saved && <p className="success">✓ {t('health.doc.saved')}</p>}
          <VisitForm
            allergies={record.allergies}
            fixedDoctor={session.doctorName}
            onSubmit={async (visit) => {
              setError(undefined);
              try {
                const next = await services.health.addVisitAsDoctor(profile.id, grant.code, session.doctorName, visit);
                setSession({ ...session, record: next });
                setSaved(true);
                return true;
              } catch (err) {
                setError(message(err));
                return false;
              }
            }}
          />
          {error && <p className="error">{error}</p>}
        </Section>
      )}

      <Section title={t('health.rec.visits')}>
        {record.visits.length === 0 ? (
          <EmptyState message={t('health.dash.noVisits')} />
        ) : (
          <div className="list">
            {byDateDesc(record.visits).map((v) => (
              <VisitCard key={v.id} visit={v} />
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
