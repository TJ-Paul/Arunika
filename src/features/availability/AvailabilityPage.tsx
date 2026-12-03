import { Link } from 'react-router-dom';
import { useLookups } from '@/app/LookupsContext';
import { LocationFilters } from '@/components/LocationFilters';
import {
  AsyncView,
  EmptyState,
  FilterBar,
  PageHeader,
  PriceBasisBadge,
  SelectField,
  StatusBadge,
} from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { useLanguage } from '@/i18n/LanguageContext';
import { placeName } from '@/i18n/places';
import { useQueryFilters } from '@/hooks/useQueryFilters';
import { formatDateTime, formatMoney, formatReportTime } from '@/lib/format';
import { services } from '@/services/container';

const FILTER_KEYS = ['mode', 'specialty', 'test', 'division', 'district'] as const;

/**
 * "Where can I get this?" — by specialty (departments + doctors with open
 * slots) or by diagnostic test (centres that perform it).
 */
export function AvailabilityPage() {
  const { values: f, set, setMany, clear } = useQueryFilters(FILTER_KEYS);
  const { specialties, tests } = useLookups();
  const mode = f.mode === 'test' ? 'test' : 'specialty';
  const { t, language } = useLanguage();

  return (
    <>
      <PageHeader title={t('nearby.avTitle')} subtitle={t('nearby.avSubtitle')} />

      <div className="tabs">
        <button className={mode === 'specialty' ? 'active' : ''} onClick={() => set('mode', '')}>
          {t('nearby.avBySpecialty')}
        </button>
        <button className={mode === 'test' ? 'active' : ''} onClick={() => set('mode', 'test')}>
          {t('nearby.avByTest')}
        </button>
      </div>

      <FilterBar onClear={clear}>
        {mode === 'specialty' ? (
          <SelectField
            label={t('nearby.avSpecialty')}
            value={f.specialty}
            placeholder={t('nearby.avChooseSpecialty')}
            // Bangla mode shows the Bangla name; English mode keeps both names.
            options={specialties.map((s) => ({
              value: s.id,
              label: language === 'bn' ? s.nameBn : `${s.name} (${s.nameBn})`,
            }))}
            onChange={(v) => set('specialty', v)}
          />
        ) : (
          <SelectField
            label={t('nearby.avTest')}
            value={f.test}
            placeholder={t('nearby.avChooseTest')}
            options={tests.map((t) => ({ value: t.id, label: t.name }))}
            onChange={(v) => set('test', v)}
          />
        )}
        <LocationFilters division={f.division} district={f.district} onChange={setMany} />
      </FilterBar>

      {mode === 'specialty' ? (
        f.specialty ? (
          <SpecialtyResults specialtyId={f.specialty} division={f.division} district={f.district} />
        ) : (
          <EmptyState message={t('nearby.avEmptySpecialty')} />
        )
      ) : f.test ? (
        <TestResults testId={f.test} division={f.division} district={f.district} />
      ) : (
        <EmptyState message={t('nearby.avEmptyTest')} />
      )}
    </>
  );
}

interface ResultProps {
  division: string;
  district: string;
}

function SpecialtyResults({ specialtyId, division, district }: ResultProps & { specialtyId: string }) {
  const { hospital } = useLookups();
  const { t } = useLanguage();
  const state = useAsync(
    () =>
      services.availability.bySpecialty(specialtyId, {
        division: division || undefined,
        district: district || undefined,
      }),
    [specialtyId, division, district],
  );

  return (
    <AsyncView state={state}>
      {({ departments, doctors }) => (
        <section className="grid-2">
          <div>
            <h2>{t('nearby.avHospitalsHeading')}</h2>
            {departments.length === 0 ? (
              <EmptyState message={t('nearby.avNoHospitals')} />
            ) : (
              <table className="table">
                <tbody>
                  {departments.map(({ hospital: h, status }) => (
                    <tr key={h.id}>
                      <td>
                        <Link to={`/hospitals/${h.id}`}>{h.name}</Link>
                        <div className="muted">{placeName(h.address.district)}</div>
                      </td>
                      <td>
                        <StatusBadge status={status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div>
            <h2>{t('nearby.avDoctorsHeading')}</h2>
            {doctors.length === 0 ? (
              <EmptyState message={t('nearby.avNoDoctors')} />
            ) : (
              <table className="table">
                <tbody>
                  {doctors.map(({ doctor, nextSlot }) => (
                    <tr key={doctor.id}>
                      <td>
                        <Link to={`/doctors/${doctor.id}`}>{doctor.name}</Link>
                        <div className="muted">{nextSlot ? hospital(nextSlot.hospitalId)?.name : '—'}</div>
                      </td>
                      <td>{nextSlot ? formatDateTime(nextSlot.start) : t('nearby.avFullyBooked')}</td>
                      <td>
                        {nextSlot && (
                          <Link to={`/book/${doctor.id}?hospital=${nextSlot.hospitalId}`}>{t('nearby.avBook')}</Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      )}
    </AsyncView>
  );
}

function TestResults({ testId, division, district }: ResultProps & { testId: string }) {
  const { t } = useLanguage();
  const state = useAsync(
    () => services.availability.byTest(testId, { division: division || undefined, district: district || undefined }),
    [testId, division, district],
  );

  return (
    <AsyncView state={state}>
      {(rows) =>
        rows.length === 0 ? (
          <EmptyState message={t('nearby.avNoCentre')} />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>{t('nearby.avColCentre')}</th>
                <th>{t('nearby.avColPrice')}</th>
                <th>{t('nearby.avColReport')}</th>
                <th>{t('nearby.avColStatus')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ center, offering }) => (
                <tr key={center.id}>
                  <td>
                    <Link to={`/diagnostics/${center.id}`}>{center.name}</Link>
                    <div className="muted">
                      {center.address.area}, {placeName(center.address.district)}
                    </div>
                  </td>
                  <td>
                    {formatMoney(offering.price)} <PriceBasisBadge basis={offering.priceBasis} />
                  </td>
                  <td>{formatReportTime(offering.reportHours)}</td>
                  <td>
                    <StatusBadge status={offering.available ? 'available' : 'unavailable'} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      }
    </AsyncView>
  );
}
