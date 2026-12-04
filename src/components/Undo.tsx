import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';

type Offer = (undo: () => Promise<unknown>) => void;
const UndoContext = createContext<Offer>(() => {});

/** Shows a short "Deleted · Undo" bar after a delete. */
export function UndoProvider({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const [pending, setPending] = useState<{ undo: () => Promise<unknown>; key: number }>();
  const timer = useRef<number>();

  const offer = useCallback<Offer>((undo) => {
    window.clearTimeout(timer.current);
    const key = Date.now();
    setPending({ undo, key });
    timer.current = window.setTimeout(() => setPending((p) => (p?.key === key ? undefined : p)), 7000);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <UndoContext.Provider value={offer}>
      {children}
      {pending && (
        <div className="undo-bar" role="status">
          <span>{t('common.deleted')}</span>
          <button
            type="button"
            onClick={async () => {
              const p = pending;
              setPending(undefined);
              await p.undo();
            }}
          >
            {t('common.undo')}
          </button>
        </div>
      )}
    </UndoContext.Provider>
  );
}

export const useUndo = () => useContext(UndoContext);

/**
 * A delete button that needs two taps: the first turns it into
 * "Tap again to delete" for a few seconds, the second does it.
 */
export function ConfirmButton({
  onConfirm,
  children,
  className = 'link',
  ariaLabel,
}: {
  onConfirm: () => void;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  const { t } = useLanguage();
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const id = window.setTimeout(() => setArmed(false), 4000);
    return () => window.clearTimeout(id);
  }, [armed]);

  return (
    <button
      type="button"
      className={`${className} ${armed ? 'armed' : ''}`}
      aria-label={armed ? t('common.confirmDelete') : ariaLabel}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
    >
      {armed ? t('common.confirmDelete') : children}
    </button>
  );
}
