import { Link, useLocation } from 'react-router-dom';
import { useLookups } from '@/app/LookupsContext';
import { useProfile } from '@/app/ProfileContext';
import { AsyncView, Card, EmptyState, PageHeader } from '@/components/ui';
import type { Appointment, Doctor } from '@/domain/types';
import { useAsync } from '@/hooks/useAsync';
import { formatDateTime } from '@/lib/format';
import { services } from '@/services/container';

export function MyAppointmentsPage() {
  const { profile } = useProfile();
  const location = useLocation();
  const justBooked = (location.state as { justBooked?: boolean } | null)?.justBooked;

  const state = useAsync(async () => {
    if (!profile) return [];
    const appointments = await services.appointments.listForPatient(profile.id);
    const doctors = await Promise.all(appointments.map((a) => services.directory.getDoctor(a.doctorId)));
    return appointments.map((appointment, i) => ({ appointment, doctor: doctors[i] }));
  }, [profile?.id]);

  if (!profile) {
    return (
      <p>
        <Link to="/profile">Set up your profile</Link> to see your appointments.
      </p>
    );
  }

  const cancel = async (id: string) => {
    if (!window.confirm('Cancel this appointment?')) return;
    await services.appointments.cancel(id);
    state.reload();
  };

  return (
    <>
      <PageHeader title="My Appointments" subtitle="All bookings across hospitals and doctors, in one place" />
      {justBooked && <p className="success">Appointment booked successfully.</p>}

      <AsyncView state={state}>
        {(rows) => {
          const now = new Date().toISOString();
          const upcoming = rows.filter((r) => r.appointment.status === 'booked' && r.appointment.start >= now);
          const past = rows.filter((r) => !upcoming.includes(r));
          return (
            <>
              <h2>Upcoming</h2>
              {upcoming.length === 0 ? (
                <EmptyState message="No upcoming appointments." />
              ) : (
                <div className="list">
                  {upcoming.map((r) => (
                    <AppointmentCard key={r.appointment.id} {...r} onCancel={() => cancel(r.appointment.id)} />
                  ))}
                </div>
              )}
              <h2>Past & cancelled</h2>
              {past.length === 0 ? (
                <EmptyState message="Nothing here yet." />
              ) : (
                <div className="list">
                  {past.map((r) => (
                    <AppointmentCard key={r.appointment.id} {...r} />
                  ))}
                </div>
              )}
            </>
          );
        }}
      </AsyncView>
    </>
  );
}

function AppointmentCard(props: { appointment: Appointment; doctor?: Doctor; onCancel?: () => void }) {
  const { appointment: a, doctor, onCancel } = props;
  const { hospital, specialtyName } = useLookups();
  return (
    <Card>
      <div className="card-head">
        <h3>{formatDateTime(a.start)}</h3>
        <span className={a.status === 'cancelled' ? 'badge badge-bad' : 'badge badge-ok'}>{a.status}</span>
      </div>
      <p>
        {doctor ? <Link to={`/doctors/${doctor.id}`}>{doctor.name}</Link> : a.doctorId}
        {doctor && ` · ${specialtyName(doctor.specialtyId)}`}
      </p>
      <p className="muted">{hospital(a.hospitalId)?.name}</p>
      {a.reason && <p>Reason: {a.reason}</p>}
      {onCancel && (
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel appointment
        </button>
      )}
    </Card>
  );
}
