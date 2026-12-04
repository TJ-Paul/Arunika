import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiquidGlass } from '@/components/glass/useLiquidGlass';
import { Icon, type IconName } from '@/components/icons';
import { ProgressRing } from '@/components/Illustrations';
import { ageInMonths } from '@/domain/maternal/growth';
import { gestationalAge } from '@/domain/maternal/pregnancy';
import { vaccineSchedule } from '@/domain/maternal/vaccines';
import { localDigits } from '@/i18n/digits';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';
import { today } from '@/lib/dates';
import { services } from '@/services/container';
import { HeroNetwork } from './home/HeroNetwork';
import { babySizeAt } from './maternal/babySize';
import { useMaternalRecord } from './maternal/useMaternalRecord';

/**
 * Bento grid of every service. `size` controls the tile footprint on wider
 * screens; `tone` picks its liquid gradient. Mother & Baby is one key service
 * among many, not the theme of the whole app.
 */
const SERVICES: { to: string; key: string; icon: IconName; size: 'xl' | 'wide' | 'sm'; tone: string }[] = [
  { to: '/health', key: 'health', icon: 'heart', size: 'wide', tone: 'violet' },
  { to: '/nearby', key: 'nearby', icon: 'pin', size: 'wide', tone: 'teal' },
  { to: '/emergency', key: 'emergency', icon: 'emergency', size: 'wide', tone: 'red' },
  { to: '/hospitals', key: 'hospitals', icon: 'hospital', size: 'sm', tone: 'aqua' },
  { to: '/doctors', key: 'doctors', icon: 'doctor', size: 'sm', tone: 'violet' },
  { to: '/mother', key: 'mother', icon: 'mother', size: 'wide', tone: 'coral' },
  { to: '/diagnostics', key: 'diagnostics', icon: 'lab', size: 'sm', tone: 'sky' },
  { to: '/availability', key: 'availability', icon: 'clock', size: 'sm', tone: 'gold' },
  { to: '/appointments', key: 'appointments', icon: 'calendar', size: 'sm', tone: 'aqua' },
  { to: '/compare', key: 'compare', icon: 'compare', size: 'sm', tone: 'violet' },
  { to: '/health-card', key: 'healthCard', icon: 'card', size: 'sm', tone: 'ink' },
];

const QUICK: { to: string; label: MessageKey }[] = [
  { to: '/hospitals', label: 'nav.hospitals' },
  { to: '/doctors', label: 'nav.doctors' },
  { to: '/diagnostics', label: 'nav.diagnostics' },
  { to: '/nearby', label: 'nav.tabNearby' },
];

export function HomePage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { profile } = useMaternalRecord();
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLFormElement>(null);
  useLiquidGlass(searchRef, { bezel: 18, strength: 26 });
  const greeting = profile ? t('home.greetingNamed').replace('{name}', profile.name.split(' ')[0]) : t('home.greeting');

  // The hospital directory already reads ?q= from the URL.
  const search = (e: FormEvent) => {
    e.preventDefault();
    navigate(query.trim() ? `/hospitals?q=${encodeURIComponent(query.trim())}` : '/hospitals');
  };

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <p className="hero-chip">
            <span className="live-dot" aria-hidden="true" />
            {greeting} · {t('home.coverage')}
          </p>
          <h1>{t('home.title')}</h1>
          <p className="hero-sub detail">{t('home.subtitle')}</p>

          <form ref={searchRef} className="glass hero-search" role="search" onSubmit={search}>
            <label className="sr-only" htmlFor="home-search">
              {t('home.searchLabel')}
            </label>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              id="home-search"
              type="search"
              value={query}
              placeholder={t('home.searchPlaceholder')}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit">{t('home.searchCta')}</button>
          </form>

          <nav className="hero-quick" aria-label={t('home.quick')}>
            {QUICK.map((q) => (
              <Link key={q.to} to={q.to}>
                {t(q.label)}
              </Link>
            ))}
          </nav>
        </div>
        <div className="hero-art">
          <HeroNetwork />
          <p className="lens-hint detail">{t('home.lensHint')}</p>
        </div>
      </section>

      <h2 className="section-title">{t('home.services')}</h2>
      <div className="bento">
        {SERVICES.map((s) => (
          <Link key={s.to} to={s.to} className={`bento-tile size-${s.size} tone-${s.tone}`}>
            <span className="orb">
              <Icon name={s.icon} size={s.size === 'xl' ? 34 : 26} />
            </span>
            <span className="bento-copy">
              <h3>{t(`home.${s.key}.title` as MessageKey)}</h3>
              <p className="detail">{t(`home.${s.key}.text` as MessageKey)}</p>
            </span>
            {s.key === 'mother' && <MotherGlance />}
          </Link>
        ))}
      </div>
    </>
  );
}

/**
 * Inside the Mother & Baby tile: a small live glance (pregnancy week ring or
 * vaccines due) when the user has data — the reason to come back weekly.
 */
function MotherGlance() {
  const { t, language } = useLanguage();
  const { record } = useMaternalRecord();
  const n = (v: number) => localDigits(v, language);
  if (!record) return null;

  const pregnancy = services.maternal.activePregnancy(record);
  if (pregnancy) {
    const age = gestationalAge(pregnancy.edd, today());
    const size = babySizeAt(age.weeks);
    return (
      <span className="glance">
        <ProgressRing value={age.weeks} max={40}>
          <strong>{n(age.weeks)}</strong>
          <span>{t('home.weekOf')}</span>
        </ProgressRing>
        <span className="glance-text">
          <span aria-hidden="true">{size.emoji}</span> {language === 'bn' ? size.bn : size.en}
          {age.daysToDue >= 0 && <em>{t('home.daysToGo').replace('{n}', n(age.daysToDue))}</em>}
        </span>
      </span>
    );
  }

  const child = record.children[0];
  if (!child) return null;
  const due = vaccineSchedule(
    child.dob,
    today(),
    record.doses.filter((d) => d.childId === child.id),
  ).filter((d) => d.status === 'due' || d.status === 'overdue').length;
  return (
    <span className="glance">
      <span className="glance-text">
        <strong>{child.name}</strong> · {n(Math.floor(ageInMonths(child.dob, today())))}{' '}
        {language === 'bn' ? 'মাস' : 'mo'}
        <em>{due > 0 ? t('home.vaccinesDue').replace('{n}', n(due)) : t('home.vaccinesOk')}</em>
      </span>
    </span>
  );
}
