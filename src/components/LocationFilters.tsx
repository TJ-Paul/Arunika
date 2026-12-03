import { useLookups } from '@/app/LookupsContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { placeName } from '@/i18n/places';
import { SelectField } from './ui';

/** Values stay English (they're the filter IDs in the URL); labels follow the UI language. */
const toOptions = (values: string[]) => values.map((v) => ({ value: v, label: placeName(v) }));

/**
 * Division + district dropdowns, reused by every directory.
 * The district list narrows to the chosen division; changing the division
 * clears a district that no longer belongs to it.
 */
export function LocationFilters(props: {
  division: string;
  district: string;
  onChange: (updates: { division?: string; district?: string }) => void;
}) {
  const { districtsByDivision } = useLookups();
  const { t } = useLanguage();
  const divisions = Object.keys(districtsByDivision).sort();
  const districts = props.division
    ? (districtsByDivision[props.division] ?? [])
    : Object.values(districtsByDivision).flat().sort();

  return (
    <>
      <SelectField
        label={t('common.division')}
        value={props.division}
        options={toOptions(divisions)}
        onChange={(division) => {
          const keepDistrict = !division || districtsByDivision[division]?.includes(props.district);
          props.onChange(keepDistrict ? { division } : { division, district: '' });
        }}
      />
      <SelectField
        label={t('common.district')}
        value={props.district}
        options={toOptions(districts)}
        onChange={(district) => props.onChange({ district })}
      />
    </>
  );
}
