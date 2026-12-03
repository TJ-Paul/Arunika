import { useCompare, type CompareKind } from '@/app/CompareContext';
import { useLanguage } from '@/i18n/LanguageContext';

export function CompareToggle({ kind, id }: { kind: CompareKind; id: string }) {
  const { isSelected, toggle } = useCompare();
  const selected = isSelected(kind, id);
  const { t } = useLanguage();
  return (
    <button type="button" className={selected ? 'secondary active' : 'secondary'} onClick={() => toggle(kind, id)}>
      {selected ? t('compare.added') : t('compare.add')}
    </button>
  );
}
