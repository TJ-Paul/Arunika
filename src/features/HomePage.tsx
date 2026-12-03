import { Link } from 'react-router-dom';
import { Icon, type IconName } from '@/components/icons';
import { DawnMotherArt, ProgressRing } from '@/components/Illustrations';
import { ageInMonths } from '@/domain/maternal/growth';
import { ancSchedule, gestationalAge } from '@/domain/maternal/pregnancy';
import { vaccineSchedule } from '@/domain/maternal/vaccines';
import { localDigits } from '@/i18n/digits';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';
import { formatDate, today } from '@/lib/dates';
import { services } from '@/services/container';
import { babySizeAt } from './maternal/babySize';
import { useMaternalRecord } from './maternal/useMaternalRecord';

/** The three things a mother is most likely to need, shown large first. */
const PRIMARY: { to: string; key: string; icon: IconName }[] = [
  { to: '/mother', key: 'mother', icon: 'mother' },
  { to: '/nearby', key: 'nearby', icon: 'pin' },
  { to: '/emergency', key: 'emergency', icon: 'emergency' },
];

const SECTIONS: { to: string; key: string; icon: IconName }[] = [
  { to: '/hospitals', key: 'hospitals', icon: 'hospital' },
  { to: '/doctors', key: 'doctors', icon: 'doctor' },
  { to: '/diagnostics', key: 'diagnostics', icon: 'lab' },
  { to: '/availability', key: 'availability', icon: 'clock' },
  { to: '/compare', key: 'compare', icon: 'compare' },
  { to: '/appointments', key: 'appointments', icon: 'calendar' },
  { to: '/health-card', key: 'healthCard', icon: 'card' },
];

export function HomePage() {
  const { t } = useLanguage();
  const { profile } = useMaternalRecord();
  const greeting = profile ? t('home.greetingNamed').replace('{name}', profile.name.split(' ')[0]) : t('home.greeting');

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <p className="hero-greeting">{greeting}</p>
          <h1>{t('home.title')}</h1>
          <p className="detail">{t('home.subtitle')}</p>
          <ul className="hero-trust detail">
            <li>{t('home.trustReal')}</li>
            <li>{t('home.trustOffline')}</li>
            <li>{t('home.trustFree')}</li>
          </ul>
        </div>
        <DawnMotherArt />
      </section>

      <JourneyCard />

      <h2 className="section-title">{t('home.primary')}</h2>
      <div className="grid-3 primary-grid">
        {PRIMARY.map((s) => (
          <Link key={s.to} to={s.to} className={`feature feature-${s.key}`}>
            <span className="feature-icon">
              <Icon name={s.icon} size={28} />
            </span>
            <span>
              <h3>{t(`home.${s.key}.title` as MessageKey)}</h3>
              <p className="detail">{t(`home.${s.key}.text` as MessageKey)}</p>
            </span>
          </Link>
        ))}
      </div>

      <h2 className="section-title">{t('home.more')}</h2>
      <div className="tiles">
        {SECTIONS.map((s) => (
          <Link key={s.to} to={s.to} className="tile">
            <span className="tile-icon">
              <Icon name={s.icon} />
            </span>
            <h3>{t(`home.${s.key}.title` as MessageKey)}</h3>
            <p className="muted detail">{t(`home.${s.key}.text` as MessageKey)}</p>
          </Link>
        ))}
      </div>
    </>
  );
}

/**
 * Personal progress: the reason to come back every week.
 * Shows the pregnancy ring and baby-size comparison, or children's vaccine
 * status, or an invitation to start if there is nothing to show yet.
 */
function JourneyCard() {
  const { t, language } = useLanguage();
  const { profile, record } = useMaternalRecord();
  const n = (v: number) => localDigits(v, language);

  if (!profile) {
    return (
      <Link to="/profile" className="journey journey-empty">
        <span>
          <h2>{t('home.startTitle')}</h2>
          <p className="detail">{t('home.startText')}</p>
        </span>
        <span className="button">{t('home.startCta')}</span>
      </Link>
    );
  }
  if (!record) return null;

  const pregnancy = services.maternal.activePregnancy(record);
  if (!pregnancy && record.children.length === 0) {
    return (
      <Link to="/mother" className="journey journey-empty">
        <span>
          <h2>{t('home.trackTitle')}</h2>
          <p className="detail">{t('home.trackText')}</p>
        </span>
        <span className="button">{t('home.trackCta')}</span>
      </Link>
    );
  }

  return (
    <section className="journey" aria-label={t('home.journey')}>
      <p className="journey-title">{t('home.journey')}</p>
      <div className="journey-body">
        {pregnancy && (
          <PregnancyProgress
            edd={pregnancy.edd}
            visitDates={record.visits.filter((v) => v.pregnancyId === pregnancy.id).map((v) => v.date)}
          />
        )}
        {record.children.map((c) => {
          const months = Math.floor(ageInMonths(c.dob, today()));
          const due = vaccineSchedule(
            c.dob,
            today(),
            record.doses.filter((d) => d.childId === c.id),
          ).filter((d) => d.status === 'due' || d.status === 'overdue').length;
          return (
            <Link key={c.id} to={`/mother/child/${c.id}`} className="journey-child">
              <span className="child-avatar" aria-hidden="true">
                {c.name.charAt(0)}
              </span>
              <span>
                <strong>{c.name}</strong>
                <span className="muted">
                  {' '}
                  · {n(months)} {language === 'bn' ? 'মাস' : 'mo'}
                </span>
                <br />
                <span className={`badge ${due > 0 ? 'badge-warn' : 'badge-ok'}`}>
                  {due > 0 ? t('home.vaccinesDue').replace('{n}', n(due)) : t('home.vaccinesOk')}
                </span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/** Week ring + baby-size comparison + next checkup. */
function PregnancyProgress({ edd, visitDates }: { edd: string; visitDates: string[] }) {
  const { t, language } = useLanguage();
  const n = (v: number) => localDigits(v, language);
  const age = gestationalAge(edd, today());
  const size = babySizeAt(age.weeks);
  const next = ancSchedule(edd, today(), visitDates).find((c) => c.status === 'due' || c.status === 'upcoming');
  return (
    <Link to="/mother/pregnancy" className="journey-pregnancy">
      <ProgressRing value={age.weeks} max={40}>
        <strong>{n(age.weeks)}</strong>
        <span>{t('home.weekOf')}</span>
      </ProgressRing>
      <div className="journey-facts">
        <p className="baby-size">
          <span className="baby-emoji" aria-hidden="true">
            {size.emoji}
          </span>
          <span>
            <span className="muted">{t('home.babySize')}</span>
            <br />
            <strong>{language === 'bn' ? size.bn : size.en}</strong>
          </span>
        </p>
        {age.daysToDue >= 0 && <p className="chip">{t('home.daysToGo').replace('{n}', n(age.daysToDue))}</p>}
        {next && (
          <p className="muted">
            {t('home.nextCheckup')}: <strong>ANC {n(next.number)}</strong> · {formatDate(next.date)}
          </p>
        )}
        <span className="journey-link">{t('home.openTracker')}</span>
      </div>
    </Link>
  );
}
