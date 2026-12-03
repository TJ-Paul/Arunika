import { useSearchParams } from 'react-router-dom';

/**
 * Keeps page filters in the URL (?district=Dhaka&specialty=cardiology) so
 * searches are shareable, bookmarkable and survive reloads.
 */
export function useQueryFilters<K extends string>(keys: readonly K[]) {
  const [params, setParams] = useSearchParams();

  const values = Object.fromEntries(keys.map((k) => [k, params.get(k) ?? ''])) as Record<K, string>;

  const set = (key: K, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const clear = () => setParams(new URLSearchParams(), { replace: true });

  return { values, set, clear };
}
