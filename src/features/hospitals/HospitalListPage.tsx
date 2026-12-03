import { Link } from 'react-router-dom';
import { useLookups } from '@/app/LookupsContext';
import { CompareToggle } from '@/components/CompareToggle';
import { LocationFilters } from '@/components/LocationFilters';
import {
  AsyncView,
  Card,
  CheckboxField,
  EmptyState,
  FilterBar,
  PageHeader,
  SelectField,
  SourceBadge,
  Tag,
  TextField,
  VerifiedBadge,
} from '@/components/ui';
import type { HospitalKind, Ownership } from '@/domain/types';
import { useAsync } from '@/hooks/useAsync';
import { useQueryFilters } from '@/hooks/useQueryFilters';
import { formatAddress } from '@/lib/format';
import { services } from '@/services/container';
import { KIND_LABEL, OWNERSHIP_LABEL } from './labels';

const FILTER_KEYS = ['q', 'division', 'district', 'specialty', 'kind', 'ownership', 'emergency', 'verified'] as const;

export function HospitalListPage() {
  const { specialties } = useLookups();
  const { values: f, set, setMany, clear } = useQueryFilters(FILTER_KEYS);

  const state = useAsync(
    () =>
      services.directory.searchHospitals({
        text: f.q,
        division: f.division || undefined,
        district: f.district || undefined,
        specialtyId: f.specialty || undefined,
        kind: (f.kind || undefined) as HospitalKind | undefined,
        ownership: (f.ownership || undefined) as Ownership | undefined,
        emergencyOnly: f.emergency === '1',
        verifiedOnly: f.verified === '1',
      }),
    [f.q, f.division, f.district, f.specialty, f.kind, f.ownership, f.emergency, f.verified],
  );

  return (
    <>
      <PageHeader
        title="Hospital Directory"
        subtitle="Government, private and NGO hospitals, clinics and medical centres"
      />

      <FilterBar onClear={clear}>
        <TextField label="Search" value={f.q} onChange={(v) => set('q', v)} placeholder="Name or area" />
        <LocationFilters division={f.division} district={f.district} onChange={setMany} />
        <SelectField
          label="Department"
          value={f.specialty}
          options={specialties.map((s) => ({ value: s.id, label: s.name }))}
          onChange={(v) => set('specialty', v)}
        />
        <SelectField
          label="Type"
          value={f.kind}
          options={Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label }))}
          onChange={(v) => set('kind', v)}
        />
        <SelectField
          label="Ownership"
          value={f.ownership}
          options={Object.entries(OWNERSHIP_LABEL).map(([value, label]) => ({ value, label }))}
          onChange={(v) => set('ownership', v)}
        />
        <CheckboxField
          label="Emergency"
          checked={f.emergency === '1'}
          onChange={(c) => set('emergency', c ? '1' : '')}
        />
        <CheckboxField
          label="Verified only"
          checked={f.verified === '1'}
          onChange={(c) => set('verified', c ? '1' : '')}
        />
      </FilterBar>

      <AsyncView state={state}>
        {(hospitals) =>
          hospitals.length === 0 ? (
            <EmptyState message="No hospitals match these filters." />
          ) : (
            <div className="list">
              <p className="muted">{hospitals.length} result(s)</p>
              {hospitals.map((h) => (
                <Card key={h.id}>
                  <div className="card-head">
                    <Link to={`/hospitals/${h.id}`}>
                      <h3>{h.name}</h3>
                    </Link>
                    <span className="row">
                      <SourceBadge source={h.source} />
                      <VerifiedBadge verified={h.verified} />
                    </span>
                  </div>
                  <p className="muted">
                    {KIND_LABEL[h.kind]} · {OWNERSHIP_LABEL[h.ownership]} · {formatAddress(h.address)}
                  </p>
                  <div className="tags">
                    {h.hasEmergency && <Tag>24/7 Emergency</Tag>}
                    {h.facilities.slice(0, 5).map((fac) => (
                      <Tag key={fac}>{fac}</Tag>
                    ))}
                  </div>
                  <div className="row">
                    <Link to={`/hospitals/${h.id}`}>View details</Link>
                    <CompareToggle kind="hospitals" id={h.id} />
                  </div>
                </Card>
              ))}
            </div>
          )
        }
      </AsyncView>
    </>
  );
}
