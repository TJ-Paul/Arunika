import { useCompare, type CompareKind } from '@/app/CompareContext';

export function CompareToggle({ kind, id }: { kind: CompareKind; id: string }) {
  const { isSelected, toggle } = useCompare();
  const selected = isSelected(kind, id);
  return (
    <button type="button" className={selected ? 'secondary active' : 'secondary'} onClick={() => toggle(kind, id)}>
      {selected ? '✓ In compare' : '+ Compare'}
    </button>
  );
}
