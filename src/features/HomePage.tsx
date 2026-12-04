import { useEffect, useRef, useState, type FormEvent } from 'react';
import { TIPS } from '@/domain/health/content';
import { useProfile } from '@/app/ProfileContext';
import { useAppLayout } from '@/app/appLayout';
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
import { FamilyMissedAlert } from './family/FamilyMissedAlert';
import { HeroNetwork } from './home/HeroNetwork';
import { babySizeAt } from './maternal/babySize';
import { useMaternalRecord } from './maternal/useMaternalRecord';

export type Tile = { to: string; key: string; icon: IconName; size: 'xl' | 'wide' | 'sm'; tone: string };

export function HomePage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { profile } = useMaternalRecord();
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLFormElement>(null);
  const appLayout = useAppLayout();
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
          <div className="home-quick">
            <Link to="/emergency" className="emergency-big">
              <span aria-hidden="true">✚</span> {t('nav.emergency')}
            </Link>
            <QuickTip />
          </div>
        </div>
        <div className="hero-art">
          <HeroNetwork />
          <p className="lens-hint detail">{t('home.lensHint')}</p>
        </div>
      </section>

      <FamilyMissedAlert />

      <h2 className="section-title">{t('home.services')}</h2>
      <div className="bento">
        {appLayout.home.map((s) => (
          <Link key={s.to} to={s.to} className={`bento-tile size-sm tone-${s.tone}`}>
            <span className="orb">
              <Icon name={s.icon} size={26} />
            </span>
            <span className="bento-copy">
              <h3>{t(s.label)}</h3>
              <p className="detail">{t(`home.${s.key}.text` as MessageKey)}</p>
            </span>
            {s.key === 'pregnancy' && <PregnancyGlance />}
            {s.key === 'baby' && <BabyGlance />}
          </Link>
        ))}
      </div>
    </>
  );
}

/** Inside the Pregnancy tile: week ring and days to go, when a pregnancy is tracked. */
function PregnancyGlance() {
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
  return null;
}

/** Inside the Baby care tile: first child's age and vaccines due. */
function BabyGlance() {
  const { t, language } = useLanguage();
  const { record } = useMaternalRecord();
  const n = (v: number) => localDigits(v, language);
  if (!record) return null;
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

/** One health tip on home; moves to the next every 15 seconds. */
function QuickTip() {
  const { t, language } = useLanguage();
  const [i, setI] = useState(() => Math.floor(Math.random() * TIPS.length));
  useEffect(() => {
    const id = window.setInterval(() => setI((n) => (n + 1) % TIPS.length), 15000);
    return () => window.clearInterval(id);
  }, []);
  const { profile } = useProfile();
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    if (profile) void services.health.load(profile.id).then((r) => setSaved(r.savedTips));
  }, [profile?.id]);
  const tip = TIPS[i];
  const isSaved = saved.includes(tip.id);
  const toggle = async () => {
    if (!profile) return;
    const r = await services.health.toggleSavedTip(profile.id, tip.id);
    setSaved(r.savedTips);
  };
  return (
    <div className="card quick-tip" aria-live="polite">
      <div className="quick-tip-head">
        <span className="tag">💡 {t(`health.topic.${tip.topic}` as MessageKey)}</span>
        {profile && (
          <button
            type="button"
            className={`tip-star ${isSaved ? 'on' : ''}`}
            aria-pressed={isSaved}
            aria-label={t(isSaved ? 'home.tipSaved' : 'home.saveTip')}
            title={t(isSaved ? 'home.tipSaved' : 'home.saveTip')}
            onClick={toggle}
          >
            {isSaved ? '★' : '☆'}
          </button>
        )}
      </div>
      <p key={tip.id} className="quick-tip-text">
        {language === 'bn' ? tip.text.bn : tip.text.en}
      </p>
    </div>
  );
}
