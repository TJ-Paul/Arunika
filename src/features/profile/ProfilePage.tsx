import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProfile } from '@/app/ProfileContext';
import { PageHeader, TextField } from '@/components/ui';
import { newId } from '@/lib/id';

const BD_PHONE = /^(\+?880|0)1[3-9]\d{8}$/;

/**
 * Minimal local profile. Phase B replaces this with NID-based verification
 * and a Unique Health ID; the `PatientProfile` shape will grow then.
 */
export function ProfilePage() {
  const { profile, saveProfile } = useProfile();
  const navigate = useNavigate();
  const [name, setName] = useState(profile?.name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [error, setError] = useState<string>();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanPhone = phone.replace(/[\s-]/g, '');
    if (name.trim().length < 2) return setError('Please enter your full name.');
    if (!BD_PHONE.test(cleanPhone)) return setError('Enter a valid Bangladeshi mobile number, e.g. 01712345678.');

    await saveProfile({ id: profile?.id ?? newId('pt'), name: name.trim(), phone: cleanPhone });
    navigate(-1);
  };

  return (
    <>
      <PageHeader
        title={profile ? 'Your profile' : 'Create your profile'}
        subtitle="One account for appointments at every listed hospital and doctor. Stored only on this device for now."
      />
      <form className="form card" onSubmit={submit}>
        <TextField label="Full name" value={name} onChange={setName} required />
        <TextField label="Mobile number" value={phone} onChange={setPhone} placeholder="01XXXXXXXXX" type="tel" required />
        {error && <p className="error">{error}</p>}
        <button type="submit">Save</button>
      </form>
    </>
  );
}
