import { Link } from 'react-router-dom';
import { useProfile } from '@/app/ProfileContext';
import { clockTime } from '@/domain/health/meds';
import { useAsync } from '@/hooks/useAsync';
import { useLanguage } from '@/i18n/LanguageContext';
import { today } from '@/lib/dates';
import { services } from '@/services/container';

/**
 * "Abba hasn't taken his 2 pm medicine": one line per connected family member
 * with doses due earlier today that aren't ticked. Opens their page, where you
 * can call them and mark the dose as taken.
 */
export function FamilyMissedAlert() {
  const { t } = useLanguage();
  const { profile } = useProfile();
  const missed = useAsync(
    async () => (profile ? services.family.missed(profile.id, today(), clockTime(new Date())) : []),
    [profile?.id],
  );
  if (!missed.data?.length) return null;
  return (
    <div className="missed-list">
      {missed.data.map(({ member, doses }) => (
        <Link key={member.otherId} to={`/family/${member.otherId}`} className="card missed-alert missed-link">
          <span>
            <strong>⏰ {t('family.missedHome', { name: member.profile.name, n: doses.length })}</strong>
            <span className="muted">{doses.map((d) => `${d.time} ${d.medication.name}`).join(' · ')}</span>
          </span>
          <span className="go">→</span>
        </Link>
      ))}
    </div>
  );
}
