import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useProfile } from '@/app/ProfileContext';
import { PageHeader, SelectField, TextField } from '@/components/ui';
import { BLOOD_GROUPS, type BloodGroup, type Gender, type PatientProfile } from '@/domain/types';
import { useLanguage } from '@/i18n/LanguageContext';
import { newId } from '@/lib/id';

const BD_PHONE = /^(\+?880|0)1[3-9]\d{8}$/;
const cleanPhone = (p: string) => p.replace(/[\s-]/g, '');

/**
 * Local patient profile with optional health details for the health card.
 * Phase B replaces this with NID-based verification and a Unique Health ID.
 */
export function ProfilePage() {
  const { profile, doctor, logout, ready } = useProfile();
  const navigate = useNavigate();
  const { t } = useLanguage();

  // Doctors have no patient profile: point them to their portal.
  if (doctor) {
    return (
      <>
        <PageHeader title={doctor.name} subtitle={t('personal.auth.doctorTitle')} />
        <section className="card">
          <p className="row">
            <Link to="/doctor" className="button">
              {t('personal.auth.openPortal')}
            </Link>
            <button type="button" className="secondary" onClick={() => logout().then(() => navigate('/login'))}>
              {t('personal.auth.signOut')}
            </button>
          </p>
        </section>
      </>
    );
  }
  // Demo: profiles come from the demo accounts, so signed-out visitors sign in first.
  if (!ready) return null;
  if (!profile) return <Navigate to="/login" replace />;

  // Keyed by patient so the form starts from the right person's details.
  return <ProfileForm key={profile.id} profile={profile} />;
}

/** The signed-in patient's editable profile. */
function ProfileForm({ profile }: { profile: PatientProfile }) {
  const { saveProfile, logout } = useProfile();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [name, setName] = useState(profile?.name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [dob, setDob] = useState(profile?.dob ?? '');
  const [gender, setGender] = useState<string>(profile?.gender ?? '');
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
      gender: (gender || undefined) as Gender | undefined,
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
        actions={
          <>
            <button type="button" className="secondary" onClick={() => logout().then(() => navigate('/login'))}>
              {t('personal.auth.signOut')}
            </button>
          </>
        }
      />
      <form className="form card profile-form" onSubmit={submit}>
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
        <SelectField
          label={t('gender.label')}
          value={gender}
          placeholder={t('gender.choose')}
          options={(['female', 'male', 'other'] as const).map((g) => ({ value: g, label: t(`gender.${g}`) }))}
          onChange={setGender}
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
