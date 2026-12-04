import { ConfirmButton } from '@/components/Undo';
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
import { useLanguage } from '@/i18n/LanguageContext';
import type { MessageKey } from '@/i18n/en';
import { placeName } from '@/i18n/places';
import { formatDateTime, formatMoney, formatNumber, formatReportTime } from '@/lib/format';
import { services } from '@/services/container';
import { facilityLabel, kindLabel, ownershipLabel, specialtyLabel } from '../hospitals/labels';
import { ComparisonTable } from './ComparisonTable';

/** One tab per provider kind; the text keys are looked up in the current language. */
const TABS: { kind: CompareKind; label: MessageKey; empty: MessageKey; more: MessageKey; browse: string }[] = [
  {
    kind: 'hospitals',
    label: 'directory.compare.tabHospitals',
    empty: 'directory.compare.emptyHospitals',
    more: 'directory.compare.browseHospitals',
    browse: '/hospitals',
  },
  {
    kind: 'doctors',
    label: 'directory.compare.tabDoctors',
    empty: 'directory.compare.emptyDoctors',
    more: 'directory.compare.browseDoctors',
    browse: '/doctors',
  },
  {
    kind: 'diagnostics',
    label: 'directory.compare.tabDiagnostics',
    empty: 'directory.compare.emptyDiagnostics',
    more: 'directory.compare.browseDiagnostics',
    browse: '/diagnostics',
  },
];

/** "Area, District" with the district (and known areas) in the UI language. */
const shortLocation = (a: { area: string; district: string }) => `${placeName(a.area)}, ${placeName(a.district)}`;

/** Loads full records for the selected ids, preserving selection order. */
async function loadSelected<T>(ids: string[], get: (id: string) => Promise<T | undefined>): Promise<T[]> {
  const items: (T | undefined)[] = await Promise.all(ids.map((id) => get(id)));
  return items.filter((x): x is T => x !== undefined);
}

export function ComparePage() {
  const [params, setParams] = useSearchParams();
  const { selection, clear } = useCompare();
  const { t } = useLanguage();
  const active = (TABS.find((t) => t.kind === params.get('tab')) ?? TABS[0]).kind;
  const tab = TABS.find((t) => t.kind === active)!;
  const ids = selection[active];

  return (
    <>
      <PageHeader
        title={t('directory.compare.title')}
        subtitle={t('directory.compare.subtitle', { n: MAX_COMPARE })}
        actions={
          ids.length > 0 && (
            <ConfirmButton className="secondary" onConfirm={() => clear(active)}>
              {t('directory.compare.clear')}
            </ConfirmButton>
          )
        }
      />
      <div className="tabs">
        {TABS.map((tb) => (
          <button
            key={tb.kind}
            className={tb.kind === active ? 'active' : ''}
            onClick={() => setParams({ tab: tb.kind })}
          >
            {t(tb.label)} ({formatNumber(selection[tb.kind].length)})
          </button>
        ))}
      </div>

      {ids.length === 0 ? (
        <EmptyState message={t(tab.empty)} />
      ) : (
        <>
          {active === 'hospitals' && <HospitalCompare ids={ids} />}
          {active === 'doctors' && <DoctorCompare ids={ids} />}
          {active === 'diagnostics' && <DiagnosticCompare ids={ids} />}
        </>
      )}
      <p>
        <Link to={tab.browse}>{t(tab.more)}</Link>
      </p>
      <p className="muted">{t('directory.compare.priceNote')}</p>
    </>
  );
}

function HospitalCompare({ ids }: { ids: string[] }) {
  const { toggle } = useCompare();
  const { specialties } = useLookups();
  const { t } = useLanguage();
  const specialtyName = (sid: string) => specialtyLabel(specialties, sid);
  const state = useAsync(() => loadSelected(ids, services.directory.getHospital), [ids.join()]);

  return (
    <AsyncView state={state}>
      {(items) => (
        <ComparisonTable<Hospital>
          items={items}
          onRemove={(h) => toggle('hospitals', h.id)}
          header={(h) => <Link to={`/hospitals/${h.id}`}>{h.name}</Link>}
          rows={[
            { label: t('directory.compare.data'), render: (h) => <SourceBadge source={h.source} /> },
            { label: t('directory.compare.verified'), render: (h) => <VerifiedBadge verified={h.verified} /> },
            {
              label: t('directory.compare.type'),
              render: (h) => `${kindLabel(h.kind)} · ${ownershipLabel(h.ownership)}`,
            },
            { label: t('directory.compare.location'), render: (h) => shortLocation(h.address) },
            {
              label: t('directory.compare.emergency'),
              render: (h) =>
                h.hasEmergency ? t('directory.compare.emergencyYes') : t('directory.compare.emergencyNo'),
            },
            {
              label: t('directory.compare.bedCharge'),
              render: (h) =>
                h.bedChargePerDay === undefined ? (
                  '—'
                ) : (
                  <>
                    {h.bedChargePerDay === 0 ? t('directory.free') : formatMoney(h.bedChargePerDay)}{' '}
                    {h.bedChargeBasis && <PriceBasisBadge basis={h.bedChargeBasis} />}
                  </>
                ),
            },
            {
              label: t('directory.compare.departments'),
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
            { label: t('directory.compare.facilities'), render: (h) => h.facilities.map(facilityLabel).join(', ') },
          ]}
        />
      )}
    </AsyncView>
  );
}

function DoctorCompare({ ids }: { ids: string[] }) {
  const { toggle } = useCompare();
  const { specialties, hospital } = useLookups();
  const { t } = useLanguage();
  const specialtyName = (sid: string) => specialtyLabel(specialties, sid);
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
            { label: t('directory.compare.data'), render: ({ doctor }) => <SourceBadge source={doctor.source} /> },
            { label: t('directory.compare.specialty'), render: ({ doctor }) => specialtyName(doctor.specialtyId) },
            { label: t('directory.compare.qualifications'), render: ({ doctor }) => doctor.degrees.join(', ') },
            {
              label: t('directory.compare.experience'),
              render: ({ doctor }) => t('directory.compare.years', { n: doctor.experienceYears }),
            },
            { label: t('directory.compare.bmdc'), render: ({ doctor }) => doctor.bmdcRegNo },
            {
              label: t('directory.compare.chambers'),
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
              label: t('directory.compare.nextAvailable'),
              render: ({ next }) => (next ? formatDateTime(next.start) : t('directory.fullyBooked')),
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
  const { t } = useLanguage();
  const state = useAsync(() => loadSelected(ids, services.directory.getDiagnosticCenter), [ids.join()]);

  return (
    <AsyncView state={state}>
      {(centers) => {
        // Only show tests that at least one selected centre offers.
        const offered = tests.filter((test) => centers.some((c) => c.tests.some((o) => o.testId === test.id)));
        const cheapest = (testId: string) =>
          Math.min(...centers.flatMap((c) => c.tests.filter((o) => o.testId === testId).map((o) => o.price)));

        return (
          <ComparisonTable<DiagnosticCenter>
            items={centers}
            onRemove={(c) => toggle('diagnostics', c.id)}
            header={(c) => <Link to={`/diagnostics/${c.id}`}>{c.name}</Link>}
            rows={[
              { label: t('directory.compare.verified'), render: (c) => <VerifiedBadge verified={c.verified} /> },
              { label: t('directory.compare.location'), render: (c) => shortLocation(c.address) },
              ...offered.map((test) => ({
                // Test names are medical terms and stay in English.
                label: test.name,
                render: (c: DiagnosticCenter) => {
                  const o = c.tests.find((x) => x.testId === test.id);
                  if (!o) return <span className="muted">{t('directory.compare.notOffered')}</span>;
                  const best = o.price === cheapest(test.id) && centers.length > 1;
                  return (
                    <span className={best ? 'best' : undefined}>
                      {formatMoney(o.price)} <PriceBasisBadge basis={o.priceBasis} /> ·{' '}
                      {formatReportTime(o.reportHours)}
                      {!o.available && ` ${t('directory.compare.unavailable')}`}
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
