import type { ReactNode } from 'react';

export interface ComparisonRow<T> {
  label: string;
  render: (item: T) => ReactNode;
}

/** Generic side-by-side table: one column per item, one row per attribute. */
export function ComparisonTable<T>(props: {
  items: T[];
  header: (item: T) => ReactNode;
  rows: ComparisonRow<T>[];
  onRemove: (item: T) => void;
}) {
  return (
    <div className="table-scroll">
      <table className="table compare">
        <thead>
          <tr>
            <th />
            {props.items.map((item, i) => (
              <th key={i}>
                {props.header(item)}
                <button type="button" className="link" onClick={() => props.onRemove(item)}>
                  Remove
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {props.rows.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              {props.items.map((item, i) => (
                <td key={i}>{row.render(item)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
