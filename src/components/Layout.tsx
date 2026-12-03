import { NavLink, Outlet } from 'react-router-dom';
import { useProfile } from '@/app/ProfileContext';
import { useCompare } from '@/app/CompareContext';

const NAV = [
  { to: '/hospitals', label: 'Hospitals' },
  { to: '/doctors', label: 'Doctors' },
  { to: '/diagnostics', label: 'Diagnostics' },
  { to: '/availability', label: 'Find Availability' },
  { to: '/compare', label: 'Compare' },
  { to: '/appointments', label: 'My Appointments' },
];

export function Layout() {
  const { profile } = useProfile();
  const { selection } = useCompare();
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
              {item.label}
              {item.to === '/compare' && compareCount > 0 && ` (${compareCount})`}
            </NavLink>
          ))}
        </nav>
        <NavLink to="/profile" className="profile-link">
          {profile ? profile.name : 'Set up profile'}
        </NavLink>
      </header>
      <main className="content">
        <Outlet />
      </main>
      <footer className="footer muted">Prototype · sample data only · not for medical use</footer>
    </div>
  );
}
