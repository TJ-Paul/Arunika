import { Link, useSearchParams } from 'react-router-dom';
import { MAX_COMPARE, useCompare, type CompareKind } from '@/app/CompareContext';
import { useLookups } from '@/app/LookupsContext';
import {
  AsyncView,
  EmptyState,
  PageHeader,
  PriceBasisBadge,
  SourceBadge,
  StatusBadge,
  VerifiedBadge,
} from '@/components/ui';
import type { DiagnosticCenter, Doctor, Hospital } from '@/domain/types';
import { useAsync } from '@/hooks/useAsync';
import { formatDateTime, formatMoney, formatReportTime } from '@/lib/format';
import { services } from '@/services/container';
import { KIND_LABEL, OWNERSHIP_LABEL } from '../hospitals/labels';
import { ComparisonTable } from './ComparisonTable';

const TABS: { kind: CompareKind; label: string; browse: string }[] = [
  { kind: 'hospitals', label: 'Hospitals', browse: '/hospitals' },
  { kind: 'doctors', label: 'Doctors', browse: '/doctors' },
  { kind: 'diagnostics', label: 'Diagnostic centres', browse: '/diagnostics' },
];

/** Loads full records for the selected ids, preserving selection order. */
async function loadSelected<T>(ids: string[], get: (id: string) => Promise<T | undefined>): Promise<T[]> {
  const items: (T | undefined)[] = await Promise.all(ids.map((id) => get(id)));
  return items.filter((x): x is T => x !== undefined);
}

export function ComparePage() {
  const [params, setParams] = useSearchParams();
  const { selection, clear } = useCompare();
  const active = (TABS.find((t) => t.kind === params.get('tab')) ?? TABS[0]).kind;
  const tab = TABS.find((t) => t.kind === active)!;
  const ids = selection[active];

  return (
    <>
      <PageHeader
        title="Compare"
        subtitle={`Compare up to ${MAX_COMPARE} providers side by side using their published information`}
        actions={
          ids.length > 0 && (
            <button className="secondary" onClick={() => clear(active)}>
              Clear
            </button>
          )
        }
      />
      <div className="tabs">
        {TABS.map((t) => (
          <button key={t.kind} className={t.kind === active ? 'active' : ''} onClick={() => setParams({ tab: t.kind })}>
            {t.label} ({selection[t.kind].length})
          </button>
        ))}
      </div>

      {ids.length === 0 ? (
        <EmptyState message={`Nothing selected. Use “+ Compare” in the ${tab.label.toLowerCase()} directory.`} />
      ) : (
        <>
          {active === 'hospitals' && <HospitalCompare ids={ids} />}
          {active === 'doctors' && <DoctorCompare ids={ids} />}
          {active === 'diagnostics' && <DiagnosticCompare ids={ids} />}
        </>
      )}
      <p>
        <Link to={tab.browse}>Browse more {tab.label.toLowerCase()} →</Link>
      </p>
      <p className="muted">Prices shown are those published by providers and may change. They are not a final bill.</p>
    </>
  );
}

function HospitalCompare({ ids }: { ids: string[] }) {
  const { toggle } = useCompare();
  const { specialtyName } = useLookups();
  const state = useAsync(() => loadSelected(ids, services.directory.getHospital), [ids.join()]);

  return (
    <AsyncView state={state}>
      {(items) => (
        <ComparisonTable<Hospital>
          items={items}
          onRemove={(h) => toggle('hospitals', h.id)}
          header={(h) => <Link to={`/hospitals/${h.id}`}>{h.name}</Link>}
          rows={[
            { label: 'Data', render: (h) => <SourceBadge source={h.source} /> },
            { label: 'Verified', render: (h) => <VerifiedBadge verified={h.verified} /> },
            { label: 'Type', render: (h) => `${KIND_LABEL[h.kind]} · ${OWNERSHIP_LABEL[h.ownership]}` },
            { label: 'Location', render: (h) => `${h.address.area}, ${h.address.district}` },
            { label: 'Emergency', render: (h) => (h.hasEmergency ? 'Yes, 24/7' : 'No') },
            {
              label: 'Bed charge / day',
              render: (h) =>
                h.bedChargePerDay === undefined ? (
                  '—'
                ) : (
                  <>
                    {h.bedChargePerDay === 0 ? 'Free' : formatMoney(h.bedChargePerDay)}{' '}
                    {h.bedChargeBasis && <PriceBasisBadge basis={h.bedChargeBasis} />}
                  </>
                ),
            },
            {
              label: 'Departments',
              render: (h) => (
                <ul className="plain">
                  {h.departments.map((d) => (
                    <li key={d.specialtyId}>
                      {specialtyName(d.specialtyId)} <StatusBadge status={d.status} />
                    </li>
                  ))}
                </ul>
              ),
            },
            { label: 'Facilities', render: (h) => h.facilities.join(', ') },
          ]}
        />
      )}
    </AsyncView>
  );
}

function DoctorCompare({ ids }: { ids: string[] }) {
  const { toggle } = useCompare();
  const { specialtyName, hospital } = useLookups();
  const state = useAsync(async () => {
    const doctors = await loadSelected(ids, services.directory.getDoctor);
    const next = await Promise.all(doctors.map((d) => services.appointments.getNextAvailable(d.id)));
    return doctors.map((doctor, i) => ({ doctor, next: next[i] }));
  }, [ids.join()]);

  type Row = { doctor: Doctor; next?: { start: string; hospitalId: string } };

  return (
    <AsyncView state={state}>
      {(items) => (
        <ComparisonTable<Row>
          items={items}
          onRemove={({ doctor }) => toggle('doctors', doctor.id)}
          header={({ doctor }) => <Link to={`/doctors/${doctor.id}`}>{doctor.name}</Link>}
          rows={[
            { label: 'Data', render: ({ doctor }) => <SourceBadge source={doctor.source} /> },
            { label: 'Specialty', render: ({ doctor }) => specialtyName(doctor.specialtyId) },
            { label: 'Qualifications', render: ({ doctor }) => doctor.degrees.join(', ') },
            { label: 'Experience', render: ({ doctor }) => `${doctor.experienceYears} years` },
            { label: 'BMDC Reg.', render: ({ doctor }) => doctor.bmdcRegNo },
            {
              label: 'Chambers & fee',
              render: ({ doctor }) => (
                <ul className="plain">
                  {doctor.chambers.map((c) => (
                    <li key={c.hospitalId}>
                      {hospital(c.hospitalId)?.name}: {formatMoney(c.fee)}
                    </li>
                  ))}
                </ul>
              ),
            },
            {
              label: 'Next available',
              render: ({ next }) => (next ? formatDateTime(next.start) : 'Fully booked'),
            },
          ]}
        />
      )}
    </AsyncView>
  );
}

function DiagnosticCompare({ ids }: { ids: string[] }) {
  const { toggle } = useCompare();
  const { tests } = useLookups();
  const state = useAsync(() => loadSelected(ids, services.directory.getDiagnosticCenter), [ids.join()]);

  return (
    <AsyncView state={state}>
      {(centers) => {
        // Only show tests that at least one selected centre offers.
        const offered = tests.filter((t) => centers.some((c) => c.tests.some((o) => o.testId === t.id)));
        const cheapest = (testId: string) =>
          Math.min(...centers.flatMap((c) => c.tests.filter((o) => o.testId === testId).map((o) => o.price)));

        return (
          <ComparisonTable<DiagnosticCenter>
            items={centers}
            onRemove={(c) => toggle('diagnostics', c.id)}
            header={(c) => <Link to={`/diagnostics/${c.id}`}>{c.name}</Link>}
            rows={[
              { label: 'Verified', render: (c) => <VerifiedBadge verified={c.verified} /> },
              { label: 'Location', render: (c) => `${c.address.area}, ${c.address.district}` },
              ...offered.map((test) => ({
                label: test.name,
                render: (c: DiagnosticCenter) => {
                  const o = c.tests.find((x) => x.testId === test.id);
                  if (!o) return <span className="muted">Not offered</span>;
                  const best = o.price === cheapest(test.id) && centers.length > 1;
                  return (
                    <span className={best ? 'best' : undefined}>
                      {formatMoney(o.price)} <PriceBasisBadge basis={o.priceBasis} /> ·{' '}
                      {formatReportTime(o.reportHours)}
                      {!o.available && ' (unavailable)'}
                    </span>
                  );
                },
              })),
            ]}
          />
        );
      }}
    </AsyncView>
  );
}
