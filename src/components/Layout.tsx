import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useCompare } from '@/app/CompareContext';
import { useProfile } from '@/app/ProfileContext';
import { GlassButton, GlassTabs } from '@/components/glass/Glass';
import { Icon, type IconName } from '@/components/icons';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';

/** Full navigation: shown as a row on laptops and inside the "More" sheet on phones. */
const NAV: { to: string; label: MessageKey }[] = [
  { to: '/health', label: 'health.nav' },
  { to: '/mother', label: 'nav.mother' },
  { to: '/nearby', label: 'nav.tabNearby' },
  { to: '/hospitals', label: 'nav.hospitals' },
  { to: '/doctors', label: 'nav.doctors' },
  { to: '/diagnostics', label: 'home.diagnostics.title' },
  { to: '/availability', label: 'home.availability.title' },
  { to: '/compare', label: 'nav.compare' },
  { to: '/appointments', label: 'nav.tabBookings' },
];

/** Extra links only listed in the phone "More" sheet (laptops reach them from the header). */
const MORE_EXTRA: { to: string; label: MessageKey }[] = [
  { to: '/health-card', label: 'nav.healthCard' },
  { to: '/profile', label: 'nav.profile' },
];

/** Phone bottom tab bar: the destinations people use most. */
const TABS: { to: string; label: MessageKey; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'nav.home', icon: 'home', end: true },
  { to: '/nearby', label: 'nav.tabNearby', icon: 'pin' },
  { to: '/mother', label: 'nav.mother', icon: 'mother' },
  { to: '/health', label: 'health.nav', icon: 'heart' },
];

/**
 * Phone "More" sheet: everything that is NOT already in the bottom tab bar
 * (no duplicates such as Mother & Baby or Bookings twice).
 */
const MORE = [...NAV, ...MORE_EXTRA].filter((item) => !TABS.some((tab) => tab.to === item.to));

export function Layout() {
  const { profile, doctor } = useProfile();
  const { selection } = useCompare();
  const { t, language, setLanguage } = useLanguage();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  // "Bulb" mode: off = short labels only; on = descriptions and instructions
  // (anything with className="detail"). Starts off on every visit.
  const [details, setDetails] = useState(false);
  // On a page that lives in the More sheet, the tab bar's lens sits on "More".
  // Signed-in doctors also get their portal in the More sheet (first).
  const moreItems: { to: string; label: MessageKey }[] = doctor
    ? [{ to: '/doctor', label: 'health.doc.portal' }, ...MORE]
    : MORE;
  const inMore = moreItems.some((item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`));
  const compareCount = selection.hospitals.length + selection.doctors.length + selection.diagnostics.length;

  // Close the phone menu whenever the route changes, and let Esc close it.
  useEffect(() => setMenuOpen(false), [location.pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  // Keep <html lang> in sync so screen readers and fonts pick the right script.
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const navLinks = (items: { to: string; label: MessageKey }[]) =>
    items.map((item) => (
      <NavLink key={item.to} to={item.to}>
        {t(item.label)}
        {item.to === '/compare' && compareCount > 0 && <span className="count">{compareCount}</span>}
      </NavLink>
    ));

  const bulbLabel = t(details ? 'nav.detailsOn' : 'nav.detailsOff');

  return (
    <div className={`app ${details ? 'details-on' : ''}`}>
      {/* Soft colour field behind everything, so the glass has something to bend. */}
      <div className="ambient" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>

      <header className="topbar">
        <div className="topbar-inner">
          <NavLink to="/" className="brand" aria-label={t('nav.homeAria')}>
            <span className="brand-mark" aria-hidden="true" />
            <span>Arunika</span>
          </NavLink>

          {/* Laptop/tablet: glass pill nav with a sliding lens */}
          <GlassTabs className="mainnav hide-phone" label={t('nav.main')} routeKey={location.pathname}>
            {navLinks(NAV)}
          </GlassTabs>

          <div className="topbar-actions">
            <GlassButton
              className={`bulb ${details ? 'on' : ''}`}
              aria-pressed={details}
              aria-label={bulbLabel}
              title={bulbLabel}
              onClick={() => setDetails((d) => !d)}
            >
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
              </svg>
            </GlassButton>
            <GlassButton className="lang-toggle" onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}>
              {t('nav.language')}
            </GlassButton>
            <NavLink to={doctor ? '/doctor' : profile ? '/profile' : '/login'} className="profile-link hide-phone">
              {doctor ? doctor.name : profile ? profile.name : t('personal.auth.signInLink')}
            </NavLink>
            {/* Emergency stays one tap away on every screen size. */}
            <NavLink to="/emergency" className="emergency-link">
              <span aria-hidden="true">✚</span> {t('nav.emergency')}
            </NavLink>
          </div>
        </div>
      </header>

      <main className="content">
        <Outlet />
      </main>
      <footer className="footer detail">{t('footer.disclaimer')}</footer>

      {/* Phone: floating glass tab bar with a sliding lens + "More" sheet */}
      <GlassTabs className="tabbar" label={t('nav.main')} routeKey={`${location.pathname}|${menuOpen}`}>
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) => (isActive && !menuOpen ? 'active' : '')}
          >
            <span className="tab-icon">
              <Icon name={tab.icon} size={22} />
            </span>
            <span className="tab-label">{t(tab.label)}</span>
          </NavLink>
        ))}
        <button
          type="button"
          className={menuOpen || inMore ? 'active' : ''}
          aria-expanded={menuOpen}
          aria-controls="more-sheet"
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span className="tab-icon">
            <Icon name="menu" size={22} />
          </span>
          <span className="tab-label">{t('nav.more')}</span>
        </button>
      </GlassTabs>
      {menuOpen && (
        <>
          <div className="sheet-backdrop" onClick={() => setMenuOpen(false)} />
          {/* Same liquid lens as the tab bar, gliding vertically between rows.
              More blur/tint than the bar so page text behind doesn't show through. */}
          <GlassTabs
            id="more-sheet"
            className="sheet"
            label={t('nav.more')}
            routeKey={location.pathname}
            orientation="vertical"
            glass={{ blur: 14, saturate: 1.5, strength: 26 }}
          >
            {navLinks(moreItems)}
            {/* Wrapped so the lens never treats "close" as a menu item. */}
            <div className="sheet-close">
              <button type="button" className="secondary" onClick={() => setMenuOpen(false)}>
                {t('nav.close')}
              </button>
            </div>
          </GlassTabs>
        </>
      )}
    </div>
  );
}
