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
import { useLanguage } from '@/i18n/LanguageContext';
import { services } from '@/services/container';
import { HOSPITAL_KINDS, OWNERSHIPS, facilityLabel, kindLabel, ownershipLabel, specialtyLabel } from './labels';

const FILTER_KEYS = ['q', 'division', 'district', 'specialty', 'kind', 'ownership', 'emergency', 'verified'] as const;

export function HospitalListPage() {
  const { specialties } = useLookups();
  const { values: f, set, setMany, clear } = useQueryFilters(FILTER_KEYS);
  const { t } = useLanguage();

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
      <PageHeader title={t('directory.hospitals.title')} subtitle={t('directory.hospitals.subtitle')} />

      <FilterBar onClear={clear}>
        <TextField
          label={t('common.search')}
          value={f.q}
          onChange={(v) => set('q', v)}
          placeholder={t('directory.hospitals.searchPlaceholder')}
        />
        <LocationFilters division={f.division} district={f.district} onChange={setMany} />
        <SelectField
          label={t('directory.hospitals.department')}
          value={f.specialty}
          options={specialties.map((s) => ({ value: s.id, label: specialtyLabel(specialties, s.id) }))}
          onChange={(v) => set('specialty', v)}
        />
        <SelectField
          label={t('directory.hospitals.type')}
          value={f.kind}
          options={HOSPITAL_KINDS.map((k) => ({ value: k, label: kindLabel(k) }))}
          onChange={(v) => set('kind', v)}
        />
        <SelectField
          label={t('directory.hospitals.ownership')}
          value={f.ownership}
          options={OWNERSHIPS.map((o) => ({ value: o, label: ownershipLabel(o) }))}
          onChange={(v) => set('ownership', v)}
        />
        <CheckboxField
          label={t('directory.hospitals.emergency')}
          checked={f.emergency === '1'}
          onChange={(c) => set('emergency', c ? '1' : '')}
        />
        <CheckboxField
          label={t('directory.verifiedOnly')}
          checked={f.verified === '1'}
          onChange={(c) => set('verified', c ? '1' : '')}
        />
      </FilterBar>

      <AsyncView state={state}>
        {(hospitals) =>
          hospitals.length === 0 ? (
            <EmptyState message={t('directory.hospitals.empty')} />
          ) : (
            <div className="list">
              <p className="muted">{t('common.results', { n: hospitals.length })}</p>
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
                    {kindLabel(h.kind)} · {ownershipLabel(h.ownership)} · {formatAddress(h.address)}
                  </p>
                  <div className="tags">
                    {h.hasEmergency && <Tag>{t('directory.hospitals.emergencyTag')}</Tag>}
                    {h.facilities.slice(0, 5).map((fac) => (
                      <Tag key={fac}>{facilityLabel(fac)}</Tag>
                    ))}
                  </div>
                  <div className="row">
                    <Link to={`/hospitals/${h.id}`}>{t('common.viewDetails')}</Link>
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
