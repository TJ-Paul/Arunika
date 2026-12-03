import { Link } from 'react-router-dom';
import { useProfile } from '@/app/ProfileContext';
import { EmptyState, PageHeader } from '@/components/ui';
import { gestationalAge } from '@/domain/maternal/pregnancy';
import { useAsync } from '@/hooks/useAsync';
import { localDigits } from '@/i18n/digits';
import { useLanguage } from '@/i18n/LanguageContext';
import { daysBetween, formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';

/**
 * A one-page summary to show any doctor or keep in a wallet: blood group,
 * allergies, conditions, medicines, emergency contact and (if tracked) pregnancy.
 * Printed with the browser's Print → "Save as PDF" works too.
 */
export function HealthCardPage() {
  const { profile } = useProfile();
  const { t, language } = useLanguage();
  const maternal = useAsync(async () => (profile ? services.maternal.load(profile.id) : undefined), [profile?.id]);

  if (!profile) {
    return <EmptyState message={t('personal.card.needProfile')} />;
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
        title={t('personal.card.title')}
        subtitle={t('personal.card.subtitle')}
        actions={
          <>
            <Link to="/profile">{t('personal.card.edit')}</Link>
            <button type="button" aria-label={t('personal.card.printAria')} onClick={() => window.print()}>
              {t('personal.card.print')}
            </button>
          </>
        }
      />
      <article className="health-card">
        <header>
          <span className="brand">{t('personal.card.brand')}</span>
          <span>{t('personal.card.heading')}</span>
        </header>
        <h2>{profile.name}</h2>
        <p className="muted">
          {profile.phone}
          {age !== undefined && ` · ${t('personal.card.age', { n: age })}`}
          {profile.dob && ` · ${t('personal.card.born', { date: formatDate(profile.dob) })}`}
        </p>
        <div className="hc-blood">
          <span>{t('personal.profile.bloodGroup')}</span>
          <strong>{profile.bloodGroup ?? t('personal.card.unknown')}</strong>
        </div>
        {row(t('personal.profile.allergies'), profile.allergies)}
        {row(t('personal.card.conditions'), profile.conditions)}
        {row(t('personal.profile.medicines'), profile.medications)}
        {pregnancy &&
          row(
            t('personal.card.pregnancy'),
            // Risk notes are the user's own words, so they are appended as-is.
            t('personal.card.pregnancyValue', {
              week: gestationalAge(pregnancy.edd, today()).weeks,
              date: formatDate(pregnancy.edd),
            }) + (pregnancy.riskNotes ? ` · ${pregnancy.riskNotes}` : ''),
          )}
        {row(
          t('personal.profile.emergencyContact'),
          profile.emergencyContact && `${profile.emergencyContact.name} · ${profile.emergencyContact.phone}`,
        )}
        <footer className="muted">
          {t('personal.card.footer', {
            date: formatDate(today()),
            emergency: localDigits('999', language),
            helpline: localDigits('16263', language),
          })}
        </footer>
      </article>
    </>
  );
}
