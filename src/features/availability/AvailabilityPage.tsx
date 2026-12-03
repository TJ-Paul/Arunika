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

  return (
    <>
      <PageHeader
        title="Service Availability"
        subtitle="Find which hospitals, doctors and labs can serve you right now"
      />

      <div className="tabs">
        <button className={mode === 'specialty' ? 'active' : ''} onClick={() => set('mode', '')}>
          By specialty
        </button>
        <button className={mode === 'test' ? 'active' : ''} onClick={() => set('mode', 'test')}>
          By diagnostic test
        </button>
      </div>

      <FilterBar onClear={clear}>
        {mode === 'specialty' ? (
          <SelectField
            label="Specialty"
            value={f.specialty}
            placeholder="Choose a specialty"
            options={specialties.map((s) => ({ value: s.id, label: `${s.name} (${s.nameBn})` }))}
            onChange={(v) => set('specialty', v)}
          />
        ) : (
          <SelectField
            label="Test"
            value={f.test}
            placeholder="Choose a test"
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
          <EmptyState message="Choose a specialty to see availability." />
        )
      ) : f.test ? (
        <TestResults testId={f.test} division={f.division} district={f.district} />
      ) : (
        <EmptyState message="Choose a test to see where it is offered." />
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
            <h2>Hospitals with this department</h2>
            {departments.length === 0 ? (
              <EmptyState message="No hospitals found." />
            ) : (
              <table className="table">
                <tbody>
                  {departments.map(({ hospital: h, status }) => (
                    <tr key={h.id}>
                      <td>
                        <Link to={`/hospitals/${h.id}`}>{h.name}</Link>
                        <div className="muted">{h.address.district}</div>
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
            <h2>Doctors — next open slot</h2>
            {doctors.length === 0 ? (
              <EmptyState message="No doctors found." />
            ) : (
              <table className="table">
                <tbody>
                  {doctors.map(({ doctor, nextSlot }) => (
                    <tr key={doctor.id}>
                      <td>
                        <Link to={`/doctors/${doctor.id}`}>{doctor.name}</Link>
                        <div className="muted">{nextSlot ? hospital(nextSlot.hospitalId)?.name : '—'}</div>
                      </td>
                      <td>{nextSlot ? formatDateTime(nextSlot.start) : 'Fully booked'}</td>
                      <td>{nextSlot && <Link to={`/book/${doctor.id}?hospital=${nextSlot.hospitalId}`}>Book</Link>}</td>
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
  const state = useAsync(
    () => services.availability.byTest(testId, { division: division || undefined, district: district || undefined }),
    [testId, division, district],
  );

  return (
    <AsyncView state={state}>
      {(rows) =>
        rows.length === 0 ? (
          <EmptyState message="No centre offers this test in the selected area." />
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Centre</th>
                <th>Price</th>
                <th>Report time</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ center, offering }) => (
                <tr key={center.id}>
                  <td>
                    <Link to={`/diagnostics/${center.id}`}>{center.name}</Link>
                    <div className="muted">
                      {center.address.area}, {center.address.district}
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
