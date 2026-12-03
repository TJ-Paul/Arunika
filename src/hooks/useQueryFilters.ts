import { useSearchParams } from 'react-router-dom';

/**
 * Keeps page filters in the URL (?district=Dhaka&specialty=cardiology) so
 * searches are shareable, bookmarkable and survive reloads.
 */
export function useQueryFilters<K extends string>(keys: readonly K[]) {
  const [params, setParams] = useSearchParams();

  const values = Object.fromEntries(keys.map((k) => [k, params.get(k) ?? ''])) as Record<K, string>;

  /** Updates several filters in one URL change (empty string removes a filter). */
  const setMany = (updates: Partial<Record<K, string>>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(updates) as [K, string][]) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setParams(next, { replace: true });
  };

  const set = (key: K, value: string) => setMany({ [key]: value } as Partial<Record<K, string>>);

  const clear = () => setParams(new URLSearchParams(), { replace: true });

  return { values, set, setMany, clear };
}
