import { useLookups } from '@/app/LookupsContext';
import { SelectField } from './ui';

const toOptions = (values: string[]) => values.map((v) => ({ value: v, label: v }));

/** Division + district dropdowns, reused by every directory. */
export function LocationFilters(props: {
  division: string;
  district: string;
  onChange: (key: 'division' | 'district', value: string) => void;
}) {
  const { divisions, districts } = useLookups();
  return (
    <>
      <SelectField
        label="Division"
        value={props.division}
        options={toOptions(divisions)}
        onChange={(v) => props.onChange('division', v)}
      />
      <SelectField
        label="District"
        value={props.district}
        options={toOptions(districts)}
        onChange={(v) => props.onChange('district', v)}
      />
    </>
  );
}
