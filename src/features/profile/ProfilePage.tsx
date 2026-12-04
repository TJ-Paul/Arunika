import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProfile } from '@/app/ProfileContext';
import { PageHeader, SelectField, TextField } from '@/components/ui';
import { BLOOD_GROUPS, type BloodGroup } from '@/domain/types';
import { useLanguage } from '@/i18n/LanguageContext';
import { newId } from '@/lib/id';
import { services } from '@/services/container';

const BD_PHONE = /^(\+?880|0)1[3-9]\d{8}$/;
const cleanPhone = (p: string) => p.replace(/[\s-]/g, '');

/**
 * Local patient profile with optional health details for the health card.
 * Phase B replaces this with NID-based verification and a Unique Health ID.
 */
export function ProfilePage() {
  const { profile, saveProfile } = useProfile();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [name, setName] = useState(profile?.name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [dob, setDob] = useState(profile?.dob ?? '');
  const [bloodGroup, setBloodGroup] = useState<string>(profile?.bloodGroup ?? '');
  const [allergies, setAllergies] = useState(profile?.allergies ?? '');
  const [conditions, setConditions] = useState(profile?.conditions ?? '');
  const [medications, setMedications] = useState(profile?.medications ?? '');
  const [contactName, setContactName] = useState(profile?.emergencyContact?.name ?? '');
  const [contactPhone, setContactPhone] = useState(profile?.emergencyContact?.phone ?? '');
  const [error, setError] = useState<string>();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError(t('personal.profile.errName'));
    if (!BD_PHONE.test(cleanPhone(phone))) return setError(t('personal.profile.errPhone'));
    if (contactPhone && !BD_PHONE.test(cleanPhone(contactPhone)))
      return setError(t('personal.profile.errContactPhone'));

    const opt = (s: string) => s.trim() || undefined;
    await saveProfile({
      id: profile?.id ?? newId('pt'),
      name: name.trim(),
      phone: cleanPhone(phone),
      dob: opt(dob),
      bloodGroup: (bloodGroup || undefined) as BloodGroup | undefined,
      allergies: opt(allergies),
      conditions: opt(conditions),
      medications: opt(medications),
      emergencyContact:
        contactName.trim() && contactPhone ? { name: contactName.trim(), phone: cleanPhone(contactPhone) } : undefined,
    });
    navigate(-1);
  };

  return (
    <>
      <PageHeader
        title={profile ? t('personal.profile.title') : t('personal.profile.titleNew')}
        subtitle={t('personal.profile.subtitle')}
        actions={profile && <Link to="/health-card">{t('personal.profile.viewCard')}</Link>}
      />
      <SamplePatients />
      <form className="form card" onSubmit={submit}>
        <h3>{t('personal.profile.basic')}</h3>
        <TextField label={t('personal.profile.fullName')} value={name} onChange={setName} required />
        <TextField
          label={t('personal.profile.mobile')}
          value={phone}
          onChange={setPhone}
          placeholder={t('personal.profile.phoneHint')}
          type="tel"
          required
        />
        <TextField label={t('personal.profile.dob')} type="date" value={dob} onChange={setDob} />

        <h3>{t('personal.profile.healthDetails')}</h3>
        <SelectField
          label={t('personal.profile.bloodGroup')}
          value={bloodGroup}
          placeholder={t('personal.profile.notKnown')}
          options={BLOOD_GROUPS.map((g) => ({ value: g, label: g }))}
          onChange={setBloodGroup}
        />
        <TextField
          label={t('personal.profile.allergies')}
          value={allergies}
          onChange={setAllergies}
          placeholder={t('personal.profile.allergiesHint')}
        />
        <TextField
          label={t('personal.profile.conditions')}
          value={conditions}
          onChange={setConditions}
          placeholder={t('personal.profile.conditionsHint')}
        />
        <TextField
          label={t('personal.profile.medicines')}
          value={medications}
          onChange={setMedications}
          placeholder={t('personal.profile.medicinesHint')}
        />

        <h3>{t('personal.profile.emergencyContact')}</h3>
        <TextField label={t('personal.profile.contactName')} value={contactName} onChange={setContactName} />
        <TextField label={t('personal.profile.mobile')} value={contactPhone} onChange={setContactPhone} type="tel" />

        {error && <p className="error">{error}</p>}
        <button type="submit">{t('common.save')}</button>
      </form>
    </>
  );
}

/**
 * Prototype demo: switch between the five pre-loaded sample patients (each has
 * full records in every feature), or reset them to fresh dates.
 */
function SamplePatients() {
  const { profile, saveProfile } = useProfile();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [message, setMessage] = useState<string>();
  const samples = services.samples.list();

  return (
    <section className="card sample-patients">
      <h3>{t('personal.samples.title')}</h3>
      <p className="muted detail">{t('personal.samples.text')}</p>
      <div className="sample-list">
        {samples.map(({ profile: p, summary }) => {
          const current = profile?.id === p.id;
          return (
            <button
              key={p.id}
              type="button"
              className={`sample-item ${current ? 'current' : ''}`}
              aria-current={current || undefined}
              onClick={async () => {
                await saveProfile(p);
                navigate('/health'); // land on the dashboard with that patient's data
              }}
            >
              <strong>{p.name}</strong>
              <span className="muted">{summary[language]}</span>
              {current && <span className="badge badge-ok">{t('personal.samples.current')}</span>}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className="link"
        onClick={async () => {
          await services.samples.reset();
          setMessage(t('personal.samples.resetDone'));
        }}
      >
        {t('personal.samples.reset')}
      </button>
      {message && <p className="success">{message}</p>}
    </section>
  );
}
