import { Link } from 'react-router-dom';
import { useProfile } from '@/app/ProfileContext';
import { Card, PageHeader } from '@/components/ui';
import { localDigits } from '@/i18n/digits';
import { useLanguage } from '@/i18n/LanguageContext';
import { EMERGENCY_NUMBERS } from './emergencyNumbers';

/** One screen for emergencies: helplines, nearest emergency hospital, danger signs. */
export function EmergencyPage() {
  const { profile } = useProfile();
  const { t, language } = useLanguage();
  return (
    <>
      <PageHeader title={t('personal.emergency.title')} subtitle={t('personal.emergency.subtitle')} />

      <div className="grid-2">
        <Link to="/nearby?emergency=1&show=hospital" className="card-link">
          <Card>
            <h3>{t('personal.emergency.nearest')}</h3>
            <p className="muted">{t('personal.emergency.nearestText')}</p>
          </Card>
        </Link>
        <Link to="/mother/danger-signs" className="card-link">
          <Card>
            <h3>{t('personal.emergency.danger')}</h3>
            <p className="muted">{t('personal.emergency.dangerText')}</p>
          </Card>
        </Link>
      </div>

      <h2>{t('personal.emergency.helplines')}</h2>
      <div className="list">
        {EMERGENCY_NUMBERS.map((n) => {
          // One language per mode; the tel: link always keeps ASCII digits.
          const name = language === 'bn' ? n.nameBn : n.name;
          const number = localDigits(n.number, language);
          return (
            <a
              key={n.number}
              href={`tel:${n.number}`}
              className="card-link"
              aria-label={t('personal.emergency.callAria', { name, number })}
            >
              <Card>
                <div className="card-head">
                  <div>
                    <h3>{name}</h3>
                    <p className="muted">{language === 'bn' ? n.descriptionBn : n.description}</p>
                  </div>
                  <span className="call-number">📞 {number}</span>
                </div>
              </Card>
            </a>
          );
        })}
      </div>

      {profile?.emergencyContact && (
        <>
          <h2>{t('personal.emergency.yourContact')}</h2>
          <a href={`tel:${profile.emergencyContact.phone}`} className="button">
            {t('personal.emergency.call', {
              name: profile.emergencyContact.name,
              phone: profile.emergencyContact.phone,
            })}
          </a>
        </>
      )}
      <p>
        <Link to="/health-card">{t('personal.emergency.showCard')}</Link> {t('personal.emergency.cardNote')}
      </p>
    </>
  );
}
