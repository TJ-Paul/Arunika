import { Link } from 'react-router-dom';
import { useProfile } from '@/app/ProfileContext';
import { EmptyState, PageHeader } from '@/components/ui';
import { gestationalAge } from '@/domain/maternal/pregnancy';
import { useAsync } from '@/hooks/useAsync';
import { daysBetween, formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';

/**
 * A one-page summary to show any doctor or keep in a wallet: blood group,
 * allergies, conditions, medicines, emergency contact and (if tracked) pregnancy.
 * Printed with the browser's Print → "Save as PDF" works too.
 */
export function HealthCardPage() {
  const { profile } = useProfile();
  const maternal = useAsync(async () => (profile ? services.maternal.load(profile.id) : undefined), [profile?.id]);

  if (!profile) {
    return <EmptyState message="Set up your profile first to create a health card." />;
  }

  const pregnancy = maternal.data && services.maternal.activePregnancy(maternal.data);
  const age = profile.dob ? Math.floor(daysBetween(profile.dob, today()) / 365.25) : undefined;
  const row = (label: string, value?: string) => (
    <div className="hc-row">
      <span>{label}</span>
      <strong>{value || '—'}</strong>
    </div>
  );

  return (
    <>
      <PageHeader
        title="Health card"
        subtitle="Show this to any doctor or hospital. Print it or save as PDF."
        actions={
          <>
            <Link to="/profile">Edit details</Link>
            <button type="button" onClick={() => window.print()}>
              🖨 Print / Save PDF
            </button>
          </>
        }
      />
      <article className="health-card">
        <header>
          <span className="brand">Arunika</span>
          <span>Health Card</span>
        </header>
        <h2>{profile.name}</h2>
        <p className="muted">
          {profile.phone}
          {age !== undefined && ` · ${age} years`}
          {profile.dob && ` · born ${formatDate(profile.dob)}`}
        </p>
        <div className="hc-blood">
          <span>Blood group</span>
          <strong>{profile.bloodGroup ?? 'Unknown'}</strong>
        </div>
        {row('Allergies', profile.allergies)}
        {row('Conditions', profile.conditions)}
        {row('Current medicines', profile.medications)}
        {pregnancy &&
          row(
            'Pregnancy',
            `Week ${gestationalAge(pregnancy.edd, today()).weeks}, due ${formatDate(pregnancy.edd)}${
              pregnancy.riskNotes ? ` · ${pregnancy.riskNotes}` : ''
            }`,
          )}
        {row(
          'Emergency contact',
          profile.emergencyContact && `${profile.emergencyContact.name} · ${profile.emergencyContact.phone}`,
        )}
        <footer className="muted">
          Self-reported by the patient · printed {formatDate(today())} · Emergency: 999 · Health helpline: 16263
        </footer>
      </article>
    </>
  );
}
