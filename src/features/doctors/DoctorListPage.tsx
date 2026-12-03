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
  TextField,
  SourceBadge,
} from '@/components/ui';
import { useAsync } from '@/hooks/useAsync';
import { useQueryFilters } from '@/hooks/useQueryFilters';
import { formatMoney } from '@/lib/format';
import { services } from '@/services/container';

const FILTER_KEYS = ['q', 'division', 'district', 'specialty', 'hospital', 'maxFee', 'verified'] as const;

const FEE_OPTIONS = [500, 1000, 1500, 2000].map((n) => ({ value: String(n), label: `Up to ${formatMoney(n)}` }));

export function DoctorListPage() {
  const { specialties, specialtyName, hospital } = useLookups();
  const { values: f, set, setMany, clear } = useQueryFilters(FILTER_KEYS);

  const hospitalsState = useAsync(() => services.directory.listHospitals(), []);

  const state = useAsync(
    () =>
      services.directory.searchDoctors({
        text: f.q,
        division: f.division || undefined,
        district: f.district || undefined,
        specialtyId: f.specialty || undefined,
        hospitalId: f.hospital || undefined,
        maxFee: f.maxFee ? Number(f.maxFee) : undefined,
        verifiedOnly: f.verified === '1',
      }),
    [f.q, f.division, f.district, f.specialty, f.hospital, f.maxFee, f.verified],
  );

  return (
    <>
      <PageHeader title="Specialist Doctors" subtitle="BMDC-registered doctors, their chambers and consultation fees" />

      <FilterBar onClear={clear}>
        <TextField label="Search" value={f.q} onChange={(v) => set('q', v)} placeholder="Name, degree or BMDC no." />
        <SelectField
          label="Specialty"
          value={f.specialty}
          options={specialties.map((s) => ({ value: s.id, label: `${s.name} (${s.nameBn})` }))}
          onChange={(v) => set('specialty', v)}
        />
        <LocationFilters division={f.division} district={f.district} onChange={setMany} />
        <SelectField
          label="Hospital"
          value={f.hospital}
          options={(hospitalsState.data ?? []).map((h) => ({ value: h.id, label: h.name }))}
          onChange={(v) => set('hospital', v)}
        />
        <SelectField
          label="Fee"
          value={f.maxFee}
          options={FEE_OPTIONS}
          onChange={(v) => set('maxFee', v)}
          placeholder="Any"
        />
        <CheckboxField
          label="Verified only"
          checked={f.verified === '1'}
          onChange={(c) => set('verified', c ? '1' : '')}
        />
      </FilterBar>

      <AsyncView state={state}>
        {(doctors) =>
          doctors.length === 0 ? (
            <EmptyState message="No doctors match these filters." />
          ) : (
            <div className="list">
              <p className="muted">{doctors.length} result(s)</p>
              {doctors.map((d) => (
                <Card key={d.id}>
                  <div className="card-head">
                    <Link to={`/doctors/${d.id}`}>
                      <h3>{d.name}</h3>
                    </Link>
                    <SourceBadge source={d.source} />
                  </div>
                  <p>
                    {specialtyName(d.specialtyId)} · {d.degrees.join(', ')} · {d.experienceYears} yrs experience
                  </p>
                  <p className="muted">BMDC Reg. {d.bmdcRegNo}</p>
                  <ul className="plain">
                    {d.chambers.map((c) => (
                      <li key={c.hospitalId}>
                        {hospital(c.hospitalId)?.name} — {formatMoney(c.fee)}
                      </li>
                    ))}
                  </ul>
                  <div className="row">
                    <Link to={`/book/${d.id}`} className="button">
                      Book appointment
                    </Link>
                    <CompareToggle kind="doctors" id={d.id} />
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
