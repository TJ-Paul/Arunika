import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useCompare } from '@/app/CompareContext';
import { useProfile } from '@/app/ProfileContext';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';

/** Full navigation: shown as a row on laptops and inside the "More" sheet on phones. */
const NAV: { to: string; label: MessageKey }[] = [
  { to: '/mother', label: 'nav.mother' },
  { to: '/nearby', label: 'nav.nearby' },
  { to: '/hospitals', label: 'nav.hospitals' },
  { to: '/doctors', label: 'nav.doctors' },
  { to: '/diagnostics', label: 'nav.diagnostics' },
  { to: '/availability', label: 'nav.availability' },
  { to: '/compare', label: 'nav.compare' },
  { to: '/appointments', label: 'nav.appointments' },
];

/** Extra links only listed in the phone "More" sheet. */
const MORE_EXTRA: { to: string; label: MessageKey }[] = [
  { to: '/health-card', label: 'nav.healthCard' },
  { to: '/profile', label: 'nav.profile' },
];

/** Phone bottom tab bar: the few destinations a mother needs most. */
const TABS: { to: string; label: MessageKey; icon: string; end?: boolean }[] = [
  { to: '/', label: 'nav.home', icon: '⌂', end: true },
  { to: '/mother', label: 'nav.mother', icon: '♡' },
  { to: '/nearby', label: 'nav.tabNearby', icon: '⌖' },
  { to: '/appointments', label: 'nav.tabBookings', icon: '▦' },
];

export function Layout() {
  const { profile } = useProfile();
  const { selection } = useCompare();
  const { t, language, setLanguage } = useLanguage();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  // "Bulb" mode: off = short labels only; on = descriptions and instructions
  // (anything with className="detail"). Starts off on every visit.
  const [details, setDetails] = useState(false);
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

  return (
    <div className={`app ${details ? 'details-on' : ''}`}>
      <header className="topbar">
        <div className="topbar-inner">
          <NavLink to="/" className="brand" aria-label="Arunika home">
            <span className="brand-mark" aria-hidden="true" />
            <span>Arunika</span>
          </NavLink>
          <div className="topbar-actions">
            <button
              type="button"
              className={`bulb ${details ? 'on' : ''}`}
              aria-pressed={details}
              aria-label={t(details ? 'nav.detailsOn' : 'nav.detailsOff')}
              title={t(details ? 'nav.detailsOn' : 'nav.detailsOff')}
              onClick={() => setDetails((d) => !d)}
            >
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
              </svg>
            </button>
            <button
              type="button"
              className="ghost lang-toggle"
              onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
            >
              {t('nav.language')}
            </button>
            <NavLink to="/profile" className="profile-link hide-phone">
              {profile ? profile.name : t('nav.setupProfile')}
            </NavLink>
            {/* Emergency stays one tap away on every screen size. */}
            <NavLink to="/emergency" className="emergency-link">
              <span aria-hidden="true">✚</span> {t('nav.emergency')}
            </NavLink>
          </div>
        </div>
        <nav className="mainnav hide-phone" aria-label="Main">
          <div className="mainnav-inner">{navLinks(NAV)}</div>
        </nav>
      </header>

      <main className="content">
        <Outlet />
      </main>
      <footer className="footer detail">{t('footer.disclaimer')}</footer>

      {/* Phone-only bottom tab bar + "More" sheet */}
      <nav className="tabbar" aria-label="Main">
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.end}>
            <span className="tab-icon" aria-hidden="true">
              {tab.icon}
            </span>
            <span className="tab-label">{t(tab.label)}</span>
          </NavLink>
        ))}
        <button
          type="button"
          className={menuOpen ? 'active' : ''}
          aria-expanded={menuOpen}
          aria-controls="more-sheet"
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span className="tab-icon" aria-hidden="true">
            ≡
          </span>
          <span className="tab-label">{t('nav.more')}</span>
        </button>
      </nav>
      {menuOpen && (
        <>
          <div className="sheet-backdrop" onClick={() => setMenuOpen(false)} />
          <nav id="more-sheet" className="sheet" aria-label={t('nav.more')}>
            {navLinks([...NAV, ...MORE_EXTRA])}
            <button type="button" className="secondary" onClick={() => setMenuOpen(false)}>
              {t('nav.close')}
            </button>
          </nav>
        </>
      )}
    </div>
  );
}
