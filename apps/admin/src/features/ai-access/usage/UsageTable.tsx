import type { ReactNode } from 'react';

export type UsageColumn<T> = {
  key: string;
  label: string;
  isNumber?: boolean;
  cell: (row: T) => ReactNode;
};

type UsageTableProps<T> = {
  label: string;
  columns: UsageColumn<T>[];
  rows: readonly T[];
  keyOf: (row: T) => string;
};

/** The first column names the row. On a phone the table scrolls by itself, not the page. */
export function UsageTable<T>({ label, columns, rows, keyOf }: UsageTableProps<T>) {
  const align = (column: UsageColumn<T>) =>
    column.isNumber ? 'text-right tabular-nums' : 'text-left';
  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="group" aria-label={label}>
      <table className="w-full">
        <thead className="text-ink-soft">
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className={`px-2 py-2 font-normal ${align(column)}`}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={keyOf(row)} className="border-t border-border">
              {columns.map((column, index) =>
                index === 0 ? (
                  <th
                    key={column.key}
                    scope="row"
                    className="min-w-36 px-2 py-2 text-left font-bold"
                  >
                    {column.cell(row)}
                  </th>
                ) : (
                  <td key={column.key} className={`px-2 py-2 ${align(column)}`}>
                    {column.cell(row)}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
