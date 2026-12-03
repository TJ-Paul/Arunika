import { NavLink, Outlet } from 'react-router-dom';
import { useCompare } from '@/app/CompareContext';
import { useProfile } from '@/app/ProfileContext';
import type { MessageKey } from '@/i18n/en';
import { useLanguage } from '@/i18n/LanguageContext';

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

export function Layout() {
  const { profile } = useProfile();
  const { selection } = useCompare();
  const { t, language, setLanguage } = useLanguage();
  const compareCount = selection.hospitals.length + selection.doctors.length + selection.diagnostics.length;

  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="brand">
          Arunika
        </NavLink>
        <nav>
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to}>
              {t(item.label)}
              {item.to === '/compare' && compareCount > 0 && ` (${compareCount})`}
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          className="secondary lang-toggle"
          onClick={() => setLanguage(language === 'en' ? 'bn' : 'en')}
        >
          {t('nav.language')}
        </button>
        <NavLink to="/emergency" className="emergency-link">
          {t('nav.emergency')}
        </NavLink>
        <NavLink to="/profile" className="profile-link">
          {profile ? profile.name : t('nav.setupProfile')}
        </NavLink>
      </header>
      <main className="content">
        <Outlet />
      </main>
      <footer className="footer muted">{t('footer.disclaimer')}</footer>
    </div>
  );
}
