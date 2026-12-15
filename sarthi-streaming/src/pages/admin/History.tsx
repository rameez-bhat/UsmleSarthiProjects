import { useState } from "react";
import { useRecords } from "../../hooks/useRecords";
function date(value: unknown) {
  const v = value as { seconds?: number; _seconds?: number } | undefined;
  const seconds = v?.seconds ?? v?._seconds;
  return seconds === undefined
    ? "—"
    : new Date(seconds * 1000).toLocaleString("en-GB", { timeZone: "Asia/Kolkata" });
}
export default function History({ activity = false }: { activity?: boolean }) {
  const records = useRecords(activity ? "activityHistory" : "deletionHistory");
  const [query, setQuery] = useState("");
  return (
    <>
      <h1>{activity ? "Activity history" : "Deletion history"}</h1>
      <input
        placeholder="Search history"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <button onClick={() => void records.reload()}>Refresh</button>
      {records.error && <p role="alert">{records.error}</p>}
      <div className="table">
        <table>
          <thead>
            <tr>
              {(activity
                ? ["Action", "Actor", "Target", "Date"]
                : ["Video", "Provider", "Deleted by", "Date (IST)", "Reason", "Status"]
              ).map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {records.items
              .filter((x) => JSON.stringify(x).toLowerCase().includes(query.toLowerCase()))
              .map((x) => {
                const actor = x.deletedBy as
                  { displayName?: string; email?: string; uid?: string; role?: string } | undefined;
                return (
                  <tr key={x.id}>
                    {activity ? (
                      <>
                        <td>{String(x.action)}</td>
                        <td>{String(x.actorUid)}</td>
                        <td>{String(x.targetUid || "")}</td>
                        <td>{date(x.createdAt)}</td>
                      </>
                    ) : (
                      <>
                        <td>{x.title}</td>
                        <td>{x.provider}</td>
                        <td>
                          {actor?.displayName}
                          <br />
                          {actor?.email}
                          <br />
                          {actor?.role} · {actor?.uid}
                        </td>
                        <td>{date(x.deletedAt || x.requestedAt)}</td>
                        <td>{String(x.reason || "—")}</td>
                        <td>{x.status}</td>
                      </>
                    )}
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </>
  );
}
