import type { ReactNode } from "react";

import type { Item } from "../hooks/useRecords";

export type RecordColumn = {
  key: string;
  label: string;
  render?: (item: Item) => ReactNode;
};

type RecordsProps = {
  items: Item[];
  busy: boolean;
  error: string;
  action?: (item: Item) => ReactNode;
  columns?: RecordColumn[];
};

const defaultColumns: RecordColumn[] = [
  {
    key: "name",
    label: "Name / User",
    render: (item) => item.displayName || item.name || item.title || item.userId || "—",
  },
  {
    key: "email",
    label: "Email",
    render: (item) => item.email || "—",
  },
  {
    key: "id",
    label: "ID / Group",
    render: (item) => item.groupId || item.videoId || item.id,
  },
  {
    key: "status",
    label: "Status",
    render: (item) => item.status ?? "—",
  },
];

export default function Records({
  items,
  busy,
  error,
  action,
  columns = defaultColumns,
}: RecordsProps) {
  return (
    <>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      {busy ? (
        <div className="records-loading">
          <span className="records-spinner" />

          <p>Loading records…</p>
        </div>
      ) : (
        <div className="table records-table">
          <table>
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column.key}>{column.label}</th>
                ))}

                {action && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  {columns.map((column) => (
                    <td key={column.key}>
                      {column.render ? column.render(item) : String(item[column.key] ?? "—")}
                    </td>
                  ))}

                  {action && <td>{action(item)}</td>}
                </tr>
              ))}
            </tbody>
          </table>

          {!items.length && (
            <div className="records-empty">
              <h3>No records found</h3>

              <p>Try changing your search criteria.</p>
            </div>
          )}
        </div>
      )}
    </>
  );
}
