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
import { useLanguage } from '@/i18n/LanguageContext';
import { formatMoney } from '@/lib/format';
import { services } from '@/services/container';
import { specialtyLabel } from '../hospitals/labels';

const FILTER_KEYS = ['q', 'division', 'district', 'specialty', 'hospital', 'maxFee', 'verified'] as const;

/** Fee ceilings offered in the filter (values stay plain numbers for the URL). */
const FEE_STEPS = [500, 1000, 1500, 2000];

export function DoctorListPage() {
  const { specialties, hospital } = useLookups();
  const { values: f, set, setMany, clear } = useQueryFilters(FILTER_KEYS);
  const { t, language } = useLanguage();
  // Specialty names follow the UI language.
  const specialtyName = (sid: string) => specialtyLabel(specialties, sid);
  // Built during render so the labels follow the current language.
  const feeOptions = FEE_STEPS.map((n) => ({
    value: String(n),
    label: t('directory.doctors.feeUpTo', { amount: formatMoney(n) }),
  }));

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
      <PageHeader title={t('directory.doctors.title')} subtitle={t('directory.doctors.subtitle')} />

      <FilterBar onClear={clear}>
        <TextField
          label={t('common.search')}
          value={f.q}
          onChange={(v) => set('q', v)}
          placeholder={t('directory.doctors.searchPlaceholder')}
        />
        <SelectField
          label={t('directory.doctors.specialty')}
          value={f.specialty}
          options={specialties.map((s) => ({
            value: s.id,
            // English mode keeps the Bangla name alongside, as before.
            label: language === 'bn' ? s.nameBn : `${s.name} (${s.nameBn})`,
          }))}
          onChange={(v) => set('specialty', v)}
        />
        <LocationFilters division={f.division} district={f.district} onChange={setMany} />
        <SelectField
          label={t('directory.doctors.hospital')}
          value={f.hospital}
          options={(hospitalsState.data ?? []).map((h) => ({ value: h.id, label: h.name }))}
          onChange={(v) => set('hospital', v)}
        />
        <SelectField
          label={t('directory.doctors.fee')}
          value={f.maxFee}
          options={feeOptions}
          onChange={(v) => set('maxFee', v)}
          placeholder={t('common.any')}
        />
        <CheckboxField
          label={t('directory.verifiedOnly')}
          checked={f.verified === '1'}
          onChange={(c) => set('verified', c ? '1' : '')}
        />
      </FilterBar>

      <AsyncView state={state}>
        {(doctors) =>
          doctors.length === 0 ? (
            <EmptyState message={t('directory.doctors.empty')} />
          ) : (
            <div className="list">
              <p className="muted">{t('common.results', { n: doctors.length })}</p>
              {doctors.map((d) => (
                <Card key={d.id}>
                  <div className="card-head">
                    <Link to={`/doctors/${d.id}`}>
                      <h3>{d.name}</h3>
                    </Link>
                    <SourceBadge source={d.source} />
                  </div>
                  <p>
                    {specialtyName(d.specialtyId)} · {d.degrees.join(', ')} ·{' '}
                    {t('directory.doctors.yearsExp', { n: d.experienceYears })}
                  </p>
                  <p className="muted">{t('directory.doctors.bmdcShort', { no: d.bmdcRegNo })}</p>
                  <ul className="plain">
                    {d.chambers.map((c) => (
                      <li key={c.hospitalId}>
                        {hospital(c.hospitalId)?.name} — {formatMoney(c.fee)}
                      </li>
                    ))}
                  </ul>
                  <div className="row">
                    <Link to={`/book/${d.id}`} className="button">
                      {t('directory.doctors.bookAppointment')}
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
