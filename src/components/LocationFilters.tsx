import { useLookups } from '@/app/LookupsContext';
import { SelectField } from './ui';

const toOptions = (values: string[]) => values.map((v) => ({ value: v, label: v }));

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
  const divisions = Object.keys(districtsByDivision).sort();
  const districts = props.division
    ? (districtsByDivision[props.division] ?? [])
    : Object.values(districtsByDivision).flat().sort();

  return (
    <>
      <SelectField
        label="Division"
        value={props.division}
        options={toOptions(divisions)}
        onChange={(division) => {
          const keepDistrict = !division || districtsByDivision[division]?.includes(props.district);
          props.onChange(keepDistrict ? { division } : { division, district: '' });
        }}
      />
      <SelectField
        label="District"
        value={props.district}
        options={toOptions(districts)}
        onChange={(district) => props.onChange({ district })}
      />
    </>
  );
}
