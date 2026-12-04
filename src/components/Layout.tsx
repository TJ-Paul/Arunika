import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useCompare } from '@/app/CompareContext';
import { useProfile } from '@/app/ProfileContext';
import { GlassButton, GlassTabs } from '@/components/glass/Glass';
import { Icon, type IconName } from '@/components/icons';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAppLayout } from '@/app/appLayout';

/**
 * Phone "More" sheet: only the rarely used pages. Nothing here is in the tab
 * bar or on the home page, so no button appears twice.
 */
const MORE: { to: string; label: MessageKey }[] = [
  { to: '/availability', label: 'home.availability.title' },
  { to: '/compare', label: 'nav.compare' },
  { to: '/health-card', label: 'nav.healthCard' },
  { to: '/health/share', label: 'nav.doctorAccess' },
  { to: '/profile', label: 'nav.profile' },
  { to: '/settings', label: 'settings.title' },
];

export function Layout() {
  const { doctor } = useProfile();
  const { selection } = useCompare();
  const { t, language, setLanguage } = useLanguage();
  const location = useLocation();
  const appLayout = useAppLayout();
  const placed = [...appLayout.layout.bar, ...appLayout.layout.home];
  const NAV = appLayout.bar.map((d) => ({ to: d.to, label: d.label }));
  const TABS: { to: string; label: MessageKey; icon: IconName; end?: boolean }[] = [
    { to: '/', label: 'nav.home', icon: 'home', end: true },
    ...appLayout.bar.map((d) => ({ to: d.to, label: d.label, icon: d.icon })),
  ];
  const [menuOpen, setMenuOpen] = useState(false);
  // "Bulb" mode: off = short labels only; on = descriptions and instructions
  // (anything with className="detail"). Starts off on every visit.
  const [details, setDetails] = useState(false);
  // On a page that lives in the More sheet, the tab bar's lens sits on "More".
  // Signed-in doctors also get their portal in the More sheet (first).
  const moreBase = MORE.filter((m) => !(m.to === '/availability' && placed.includes('availability')));
  const moreItems: { to: string; label: MessageKey }[] = doctor
    ? [{ to: '/doctor', label: 'health.doc.portal' }, ...moreBase]
    : moreBase;
  const inMore = moreItems.some((item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`));
  // The bar item whose link matches the page most closely is the active one
  // (so "Medicines" wins over "My Health" on /health/meds).
  const matches = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname === to || location.pathname.startsWith(`${to}/`);
  const best = [...TABS.map((x) => x.to), ...NAV.map((x) => x.to)]
    .filter(matches)
    .sort((a, b) => b.length - a.length)[0];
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
      <NavLink key={item.to} to={item.to} className={() => (item.to === best ? 'active' : '')}>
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
            {/* The rarely used pages (and profile), top right. */}
            <GlassButton
              className={`more-btn ${menuOpen || inMore ? 'on' : ''}`}
              aria-expanded={menuOpen}
              aria-controls="more-sheet"
              aria-label={t('nav.more')}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <Icon name="menu" size={20} />
            </GlassButton>
          </div>
        </div>
      </header>

      <main className="content">
        <Outlet />
      </main>
      <footer className="footer detail">{t('footer.disclaimer')}</footer>

      {/* Phone: floating glass tab bar with a sliding lens + "More" sheet */}
      <GlassTabs
        className="tabbar"
        key={TABS.length}
        label={t('nav.main')}
        routeKey={`${location.pathname}|${menuOpen}`}
      >
        {TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={() => (tab.to === best && !menuOpen && !inMore ? 'active' : '')}
          >
            <span className="tab-icon">
              <Icon name={tab.icon} size={22} />
            </span>
            <span className="tab-label">{t(tab.label)}</span>
          </NavLink>
        ))}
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
