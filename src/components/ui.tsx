/**
 * Small, unstyled-ish building blocks shared by every feature.
 * Visual design will be replaced later; keep these props-driven and dumb.
 */
import type { ReactNode } from 'react';
import type { DataSource, PriceBasis, ServiceStatus } from '@/domain/types';
import { STATUS_LABEL } from '@/lib/format';
import type { AsyncState } from '@/hooks/useAsync';

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted detail">{subtitle}</p>}
      </div>
      {actions && <div className="row">{actions}</div>}
    </header>
  );
}

export function Card({ children }: { children: ReactNode }) {
  return <article className="card">{children}</article>;
}

/** Makes the origin of a listing obvious: demo data vs. real but unconfirmed. */
export function SourceBadge({ source }: { source: DataSource }) {
  return source === 'sample' ? (
    <span className="badge badge-neutral" title="Fictional demo data">
      Sample data
    </span>
  ) : (
    <span className="badge badge-neutral" title="Real facility from public sources; details not yet confirmed">
      Public listing
    </span>
  );
}

const PRICE_BASIS: Record<PriceBasis, { label: string; title: string }> = {
  published: { label: 'Published', title: 'From a real published price list' },
  estimated: { label: 'Estimated', title: 'Filler estimate based on real published prices — not a quote' },
  sample: { label: 'Sample', title: 'Fictional demo price' },
};

/** Small label next to every price saying where it came from. */
export function PriceBasisBadge({ basis }: { basis: PriceBasis }) {
  const { label, title } = PRICE_BASIS[basis];
  return (
    <span className={`badge ${basis === 'published' ? 'badge-ok' : 'badge-neutral'}`} title={title}>
      {label}
    </span>
  );
}

export function VerifiedBadge({ verified }: { verified: boolean }) {
  return verified ? (
    <span className="badge badge-ok" title="Verified by Arunika">
      ✔ Verified
    </span>
  ) : (
    <span className="badge badge-warn" title="Not yet verified">
      Unverified
    </span>
  );
}

export function StatusBadge({ status }: { status: ServiceStatus }) {
  const cls = { available: 'badge-ok', limited: 'badge-warn', unavailable: 'badge-bad', unknown: 'badge-neutral' }[
    status
  ];
  return <span className={`badge ${cls}`}>{STATUS_LABEL[status]}</span>;
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="tag">{children}</span>;
}

export function EmptyState({ message }: { message: string }) {
  return <p className="empty">{message}</p>;
}

/** Renders loading / error / content for an AsyncState. */
export function AsyncView<T>({ state, children }: { state: AsyncState<T>; children: (data: T) => ReactNode }) {
  if (state.error) return <p className="error">Something went wrong: {state.error.message}</p>;
  if (state.loading && state.data === undefined) return <p className="muted">Loading…</p>;
  if (state.data === undefined) return null;
  return <>{children(state.data)}</>;
}

// ---------- Form controls ----------

export interface Option {
  value: string;
  label: string;
}

export function SelectField(props: {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="field">
      <span>{props.label}</span>
      <select value={props.value} onChange={(e) => props.onChange(e.target.value)}>
        <option value="">{props.placeholder ?? 'All'}</option>
        {props.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function TextField(props: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  /** For number inputs, e.g. "0.1" to allow decimals. Defaults to "any". */
  step?: string;
  required?: boolean;
}) {
  return (
    <label className="field">
      <span>{props.label}</span>
      <input
        type={props.type ?? 'text'}
        value={props.value}
        placeholder={props.placeholder}
        required={props.required}
        step={props.type === 'number' ? (props.step ?? 'any') : undefined}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </label>
  );
}

export function CheckboxField(props: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="checkbox">
      <input type="checkbox" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} />
      {props.label}
    </label>
  );
}

export function FilterBar({ children, onClear }: { children: ReactNode; onClear?: () => void }) {
  return (
    <section className="filter-bar">
      {children}
      {onClear && (
        <button type="button" className="link" onClick={onClear}>
          Clear filters
        </button>
      )}
    </section>
  );
}
