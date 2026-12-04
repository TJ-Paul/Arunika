import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { GlassTabs } from '@/components/glass/Glass';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';

/** One tab per part of the health record, so each page stays short. */
const TABS: { to: string; label: MessageKey; end?: boolean }[] = [
  { to: '/health', label: 'health.tab.overview', end: true },
  { to: '/health/meds', label: 'health.tab.meds' },
  { to: '/health/checkups', label: 'health.tab.checkups' },
  { to: '/health/records', label: 'health.tab.records' },
  { to: '/health/lifestyle', label: 'health.tab.body' },
  { to: '/health/mind', label: 'health.tab.mind' },
  { to: '/health/tips', label: 'health.tab.tips' },
];

const WIDE = '(min-width: 1024px)';

/** True on laptop-sized screens; follows window resizes. */
function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const mq = window.matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide;
}

/**
 * Shell for every /health page: a tab strip above the page on phones,
 * a sticky sidebar on the left on laptops.
 */
export function HealthLayout() {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const wide = useWide();

  // On phones the strip scrolls sideways: keep the current tab in view.
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>('.health-tabs');
    const active = nav?.querySelector<HTMLElement>(':scope > a.active');
    if (!wide && nav && active)
      nav.scrollTo({ left: active.offsetLeft - nav.clientWidth / 2 + active.clientWidth / 2 });
  }, [pathname, wide]);

  return (
    <div className={wide ? 'health-shell' : undefined}>
      <GlassTabs
        key={wide ? 'side' : 'top'}
        className={wide ? 'health-side' : 'health-tabs'}
        label={t('health.nav')}
        routeKey={pathname}
        orientation={wide ? 'vertical' : 'horizontal'}
      >
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.end}>
            {t(tab.label)}
          </NavLink>
        ))}
      </GlassTabs>
      <div className="health-main">
        <Outlet />
      </div>
    </div>
  );
}
