import { Link, useParams } from 'react-router-dom';
import { useLookups } from '@/app/LookupsContext';
import { CompareToggle } from '@/components/CompareToggle';
import { LocationCard } from '@/components/LocationCard';
import {
  AsyncView,
  Card,
  EmptyState,
  PageHeader,
  PriceBasisBadge,
  SourceBadge,
  StatusBadge,
  Tag,
  VerifiedBadge,
} from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { formatAddress, formatMoney } from '@/lib/format';
import { services } from '@/services/container';
import { KIND_LABEL, OWNERSHIP_LABEL } from './labels';

export function HospitalDetailPage() {
  const { id = '' } = useParams();
  const { specialtyName } = useLookups();

  const state = useAsync(async () => {
    const [hospital, doctors] = await Promise.all([
      services.directory.getHospital(id),
      services.directory.searchDoctors({ hospitalId: id }),
    ]);
    return { hospital, doctors };
  }, [id]);

  return (
    <AsyncView state={state}>
      {({ hospital, doctors }) =>
        !hospital ? (
          <EmptyState message="Hospital not found." />
        ) : (
          <>
            <PageHeader
              title={hospital.name}
              subtitle={`${KIND_LABEL[hospital.kind]} · ${OWNERSHIP_LABEL[hospital.ownership]}`}
              actions={
                <>
                  <SourceBadge source={hospital.source} />
                  <VerifiedBadge verified={hospital.verified} />
                  <CompareToggle kind="hospitals" id={hospital.id} />
                </>
              }
            />

            <section className="grid-2">
              <Card>
                <h3>Contact</h3>
                <p>{formatAddress(hospital.address)}</p>
                <p>
                  {hospital.address.division} Division
                  {hospital.contact.phone && (
                    <>
                      {' · '}
                      <a href={`tel:${hospital.contact.phone}`}>{hospital.contact.phone}</a>
                    </>
                  )}
                </p>
                {hospital.source === 'public' && (
                  <p className="muted">
                    Real facility listed from public sources; not yet confirmed by the facility. Doctors and schedules
                    shown here are sample data for the demo.
                  </p>
                )}
                {hospital.contact.email && <p>{hospital.contact.email}</p>}
                {hospital.contact.website && (
                  <p>
                    <a href={hospital.contact.website} target="_blank" rel="noreferrer">
                      {hospital.contact.website}
                    </a>
                  </p>
                )}
                {hospital.beds !== undefined && <p>{hospital.beds} beds</p>}
                <p>{hospital.hasEmergency ? '24/7 emergency department' : 'No emergency department'}</p>
                {hospital.bedChargePerDay !== undefined && (
                  <p>
                    General bed:{' '}
                    {hospital.bedChargePerDay === 0 ? 'Free' : `${formatMoney(hospital.bedChargePerDay)}/day`}{' '}
                    {hospital.bedChargeBasis && <PriceBasisBadge basis={hospital.bedChargeBasis} />}
                  </p>
                )}
              </Card>
              <Card>
                <h3>Facilities</h3>
                {hospital.facilities.length === 0 && <p className="muted">Not reported yet.</p>}
                <div className="tags">
                  {hospital.facilities.map((f) => (
                    <Tag key={f}>{f}</Tag>
                  ))}
                </div>
              </Card>
            </section>

            <LocationCard provider={hospital} />

            <h2>Departments & service availability</h2>
            <table className="table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {hospital.departments.map((d) => (
                  <tr key={d.specialtyId}>
                    <td>{specialtyName(d.specialtyId)}</td>
                    <td>
                      <StatusBadge status={d.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h2>Doctors practising here</h2>
            {doctors.length === 0 ? (
              <EmptyState message="No doctors listed for this hospital yet." />
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>Doctor</th>
                    <th>Specialty</th>
                    <th>Fee</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((d) => {
                    const chamber = d.chambers.find((c) => c.hospitalId === hospital.id)!;
                    return (
                      <tr key={d.id}>
                        <td>
                          <Link to={`/doctors/${d.id}`}>{d.name}</Link> <SourceBadge source={d.source} />
                        </td>
                        <td>{specialtyName(d.specialtyId)}</td>
                        <td>{formatMoney(chamber.fee)}</td>
                        <td>
                          <Link to={`/book/${d.id}?hospital=${hospital.id}`}>Book</Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </>
        )
      }
    </AsyncView>
  );
}
