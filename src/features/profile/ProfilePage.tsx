import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProfile } from '@/app/ProfileContext';
import { PageHeader, SelectField, TextField } from '@/components/ui';
import { BLOOD_GROUPS, type BloodGroup } from '@/domain/types';
import { newId } from '@/lib/id';

const BD_PHONE = /^(\+?880|0)1[3-9]\d{8}$/;
const cleanPhone = (p: string) => p.replace(/[\s-]/g, '');

/**
 * Local patient profile with optional health details for the health card.
 * Phase B replaces this with NID-based verification and a Unique Health ID.
 */
export function ProfilePage() {
  const { profile, saveProfile } = useProfile();
  const navigate = useNavigate();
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
    if (name.trim().length < 2) return setError('Please enter your full name.');
    if (!BD_PHONE.test(cleanPhone(phone)))
      return setError('Enter a valid Bangladeshi mobile number, e.g. 01712345678.');
    if (contactPhone && !BD_PHONE.test(cleanPhone(contactPhone)))
      return setError('The emergency contact number is not valid.');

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
        title={profile ? 'Your profile' : 'Create your profile'}
        subtitle="One account for every listed hospital and doctor. Stored only on this device for now."
        actions={profile && <Link to="/health-card">View health card →</Link>}
      />
      <form className="form card" onSubmit={submit}>
        <h3>Basic details</h3>
        <TextField label="Full name" value={name} onChange={setName} required />
        <TextField
          label="Mobile number"
          value={phone}
          onChange={setPhone}
          placeholder="01XXXXXXXXX"
          type="tel"
          required
        />
        <TextField label="Date of birth" type="date" value={dob} onChange={setDob} />

        <h3>Health details (optional — shown on your health card)</h3>
        <SelectField
          label="Blood group"
          value={bloodGroup}
          placeholder="Not known"
          options={BLOOD_GROUPS.map((g) => ({ value: g, label: g }))}
          onChange={setBloodGroup}
        />
        <TextField label="Allergies" value={allergies} onChange={setAllergies} placeholder="e.g. penicillin, peanuts" />
        <TextField
          label="Long-term conditions"
          value={conditions}
          onChange={setConditions}
          placeholder="e.g. diabetes, asthma"
        />
        <TextField
          label="Current medicines"
          value={medications}
          onChange={setMedications}
          placeholder="e.g. metformin 500 mg twice daily"
        />

        <h3>Emergency contact</h3>
        <TextField label="Name" value={contactName} onChange={setContactName} />
        <TextField label="Mobile number" value={contactPhone} onChange={setContactPhone} type="tel" />

        {error && <p className="error">{error}</p>}
        <button type="submit">Save</button>
      </form>
    </>
  );
}
