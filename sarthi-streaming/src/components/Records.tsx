import type { ReactNode } from "react";
import type { Item } from "../hooks/useRecords";
export default function Records({ items, busy, error, action }: {
    items: Item[];
    busy: boolean;
    error: string;
    action?: (item: Item) => ReactNode;
}) {
    return <>{error && <p role="alert" className="error">{error}</p>}{busy ? <p>Loading records…</p> : <div className="table"><table><thead><tr><th>Name / User</th><th>ID / Group</th><th>Status</th>{action && <th>Action</th>}</tr></thead><tbody>{items.map(item => <tr key={item.id}><td>{item.name || item.title || item.email || item.userId || item.id}</td><td>{item.groupId || item.id}</td><td>{item.status || "—"}</td>{action && <td>{action(item)}</td>}</tr>)}</tbody></table>{!items.length && <p>No records found.</p>}</div>}</>;
}
