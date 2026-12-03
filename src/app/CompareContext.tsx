import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { ID } from '@/domain/types';

/** What kinds of providers can be compared side by side. */
export type CompareKind = 'hospitals' | 'doctors' | 'diagnostics';

export const MAX_COMPARE = 3;
const STORAGE_KEY = 'arunika:v1:compare';

type Selection = Record<CompareKind, ID[]>;
const EMPTY: Selection = { hospitals: [], doctors: [], diagnostics: [] };

interface CompareState {
  selection: Selection;
  isSelected: (kind: CompareKind, id: ID) => boolean;
  toggle: (kind: CompareKind, id: ID) => void;
  clear: (kind: CompareKind) => void;
}

const CompareContext = createContext<CompareState | null>(null);

function loadSelection(): Selection {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') };
  } catch {
    return EMPTY;
  }
}

export function CompareProvider({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<Selection>(loadSelection);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
    } catch {
      /* storage unavailable — selection just won't persist */
    }
  }, [selection]);

  const value: CompareState = {
    selection,
    isSelected: (kind, id) => selection[kind].includes(id),
    toggle: (kind, id) =>
      setSelection((s) => {
        const current = s[kind];
        if (current.includes(id)) return { ...s, [kind]: current.filter((x) => x !== id) };
        // Keep the most recent picks when the limit is exceeded.
        return { ...s, [kind]: [...current, id].slice(-MAX_COMPARE) };
      }),
    clear: (kind) => setSelection((s) => ({ ...s, [kind]: [] })),
  };

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare(): CompareState {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used inside <CompareProvider>');
  return ctx;
}
