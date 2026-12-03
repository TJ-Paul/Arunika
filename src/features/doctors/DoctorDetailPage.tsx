import { Link, useParams } from 'react-router-dom';
import { useLookups } from '@/app/LookupsContext';
import { CompareToggle } from '@/components/CompareToggle';
import { AsyncView, Card, EmptyState, PageHeader, SourceBadge } from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { WEEKDAY_LABEL, formatAddress, formatDateTime, formatMoney } from '@/lib/format';
import { services } from '@/services/container';

export function DoctorDetailPage() {
  const { id = '' } = useParams();
  const { specialtyName, hospital } = useLookups();

  const state = useAsync(async () => {
    const doctor = await services.directory.getDoctor(id);
    const nextSlots = doctor
      ? await Promise.all(doctor.chambers.map((c) => services.appointments.getNextAvailable(doctor.id, c.hospitalId)))
      : [];
    return { doctor, nextSlots };
  }, [id]);

  return (
    <AsyncView state={state}>
      {({ doctor, nextSlots }) =>
        !doctor ? (
          <EmptyState message="Doctor not found." />
        ) : (
          <>
            <PageHeader
              title={doctor.name}
              subtitle={`${specialtyName(doctor.specialtyId)} · ${doctor.degrees.join(', ')}`}
              actions={
                <>
                  <SourceBadge source={doctor.source} />
                  <CompareToggle kind="doctors" id={doctor.id} />
                </>
              }
            />
            <p>
              BMDC Registration: <strong>{doctor.bmdcRegNo}</strong> · {doctor.experienceYears} years of experience
            </p>

            <h2>Chambers & schedule</h2>
            <div className="list">
              {doctor.chambers.map((c, i) => {
                const h = hospital(c.hospitalId);
                return (
                  <Card key={c.hospitalId}>
                    <div className="card-head">
                      <Link to={`/hospitals/${c.hospitalId}`}>
                        <h3>{h?.name}</h3>
                      </Link>
                      <strong>{c.fee === 0 ? 'Free' : formatMoney(c.fee)}</strong>
                    </div>
                    {h && <p className="muted">{formatAddress(h.address)}</p>}
                    <ul className="plain">
                      {c.schedule.map((s) => (
                        <li key={`${s.day}-${s.start}`}>
                          {WEEKDAY_LABEL[s.day]} {s.start}–{s.end}
                        </li>
                      ))}
                    </ul>
                    <p>
                      Next available:{' '}
                      <strong>{nextSlots[i] ? formatDateTime(nextSlots[i]!.start) : 'Fully booked this week'}</strong>
                    </p>
                    <Link to={`/book/${doctor.id}?hospital=${c.hospitalId}`} className="button">
                      Book here
                    </Link>
                  </Card>
                );
              })}
            </div>
          </>
        )
      }
    </AsyncView>
  );
}
