import { Link } from 'react-router-dom';
import { Card, PageHeader } from '@/components/ui';

const SECTIONS = [
  { to: '/hospitals', title: 'Hospital Directory', text: 'Verified hospitals, clinics and medical centres with departments and facilities.' },
  { to: '/doctors', title: 'Specialist Doctors', text: 'BMDC-registered specialists, their chambers, fees and schedules.' },
  { to: '/diagnostics', title: 'Diagnostic Centres', text: 'Available tests, published prices and report turnaround times.' },
  { to: '/availability', title: 'Service Availability', text: 'Where a department is open, which doctor has a free slot, which lab does a test.' },
  { to: '/compare', title: 'Compare', text: 'Compare hospitals, doctors and labs side by side.' },
  { to: '/appointments', title: 'My Appointments', text: 'Book and manage appointments anywhere from one account.' },
];

export function HomePage() {
  return (
    <>
      <PageHeader title="National Healthcare Network" subtitle="Find, compare and book healthcare across Bangladesh" />
      <div className="grid-3">
        {SECTIONS.map((s) => (
          <Link key={s.to} to={s.to} className="card-link">
            <Card>
              <h3>{s.title}</h3>
              <p className="muted">{s.text}</p>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
