import { Link } from 'react-router-dom';
import { useProfile } from '@/app/ProfileContext';
import { Card, PageHeader } from '@/components/ui';
import { EMERGENCY_NUMBERS } from './emergencyNumbers';

/** One screen for emergencies: helplines, nearest emergency hospital, danger signs. */
export function EmergencyPage() {
  const { profile } = useProfile();
  return (
    <>
      <PageHeader
        title="Emergency · জরুরি"
        subtitle="Call for help, or find the nearest hospital with an emergency department"
      />

      <div className="grid-2">
        <Link to="/nearby?emergency=1&show=hospital" className="card-link">
          <Card>
            <h3>🏥 Nearest emergency hospital</h3>
            <p className="muted">Uses your location and shows directions.</p>
          </Card>
        </Link>
        <Link to="/mother/danger-signs" className="card-link">
          <Card>
            <h3>⚠ Pregnancy & newborn danger signs</h3>
            <p className="muted">Check if a mother or baby needs a hospital right now.</p>
          </Card>
        </Link>
      </div>

      <h2>Helplines</h2>
      <div className="list">
        {EMERGENCY_NUMBERS.map((n) => (
          <a key={n.number} href={`tel:${n.number}`} className="card-link">
            <Card>
              <div className="card-head">
                <div>
                  <h3>{n.name}</h3>
                  <p className="muted">
                    {n.nameBn} · {n.description}
                  </p>
                </div>
                <span className="call-number">📞 {n.number}</span>
              </div>
            </Card>
          </a>
        ))}
      </div>

      {profile?.emergencyContact && (
        <>
          <h2>Your emergency contact</h2>
          <a href={`tel:${profile.emergencyContact.phone}`} className="button">
            📞 Call {profile.emergencyContact.name} ({profile.emergencyContact.phone})
          </a>
        </>
      )}
      <p>
        <Link to="/health-card">Show my health card →</Link> (blood group, allergies, medicines)
      </p>
    </>
  );
}
