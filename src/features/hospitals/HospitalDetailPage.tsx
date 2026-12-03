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
import { useLanguage } from '@/i18n/LanguageContext';
import { placeName } from '@/i18n/places';
import { formatAddress, formatMoney } from '@/lib/format';
import { services } from '@/services/container';
import { facilityLabel, kindLabel, ownershipLabel, specialtyLabel } from './labels';

export function HospitalDetailPage() {
  const { id = '' } = useParams();
  const { specialties } = useLookups();
  const { t } = useLanguage();
  // Specialty names follow the UI language.
  const specialtyName = (sid: string) => specialtyLabel(specialties, sid);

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
          <EmptyState message={t('directory.hospital.notFound')} />
        ) : (
          <>
            <PageHeader
              title={hospital.name}
              subtitle={`${kindLabel(hospital.kind)} · ${ownershipLabel(hospital.ownership)}`}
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
                <h3>{t('directory.hospital.contact')}</h3>
                <p>{formatAddress(hospital.address)}</p>
                <p>
                  {t('directory.divisionName', { name: placeName(hospital.address.division) })}
                  {hospital.contact.phone && (
                    <>
                      {' · '}
                      <a href={`tel:${hospital.contact.phone}`}>{hospital.contact.phone}</a>
                    </>
                  )}
                </p>
                {hospital.source === 'public' && <p className="muted">{t('directory.hospital.publicNote')}</p>}
                {hospital.contact.email && <p>{hospital.contact.email}</p>}
                {hospital.contact.website && (
                  <p>
                    <a href={hospital.contact.website} target="_blank" rel="noreferrer">
                      {hospital.contact.website}
                    </a>
                  </p>
                )}
                {hospital.beds !== undefined && <p>{t('directory.hospital.beds', { n: hospital.beds })}</p>}
                <p>
                  {hospital.hasEmergency ? t('directory.hospital.hasEmergency') : t('directory.hospital.noEmergency')}
                </p>
                {hospital.bedChargePerDay !== undefined && (
                  <p>
                    {t('directory.hospital.generalBed')}{' '}
                    {hospital.bedChargePerDay === 0
                      ? t('directory.free')
                      : t('directory.hospital.perDay', { amount: formatMoney(hospital.bedChargePerDay) })}{' '}
                    {hospital.bedChargeBasis && <PriceBasisBadge basis={hospital.bedChargeBasis} />}
                  </p>
                )}
              </Card>
              <Card>
                <h3>{t('directory.hospital.facilities')}</h3>
                {hospital.facilities.length === 0 && <p className="muted">{t('directory.hospital.notReported')}</p>}
                <div className="tags">
                  {hospital.facilities.map((f) => (
                    <Tag key={f}>{facilityLabel(f)}</Tag>
                  ))}
                </div>
              </Card>
            </section>

            <LocationCard provider={hospital} />

            <h2>{t('directory.hospital.departments')}</h2>
            <table className="table">
              <thead>
                <tr>
                  <th>{t('directory.hospital.department')}</th>
                  <th>{t('directory.status')}</th>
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

            <h2>{t('directory.hospital.doctorsHere')}</h2>
            {doctors.length === 0 ? (
              <EmptyState message={t('directory.hospital.noDoctors')} />
            ) : (
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('directory.hospital.doctor')}</th>
                    <th>{t('directory.hospital.specialty')}</th>
                    <th>{t('directory.hospital.fee')}</th>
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
                          <Link to={`/book/${d.id}?hospital=${hospital.id}`}>{t('directory.hospital.book')}</Link>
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
