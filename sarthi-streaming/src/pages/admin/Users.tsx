import { usePermissions } from "../../hooks/usePermissions";
import { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import Records, { type RecordColumn } from "../../components/Records";

import { useRecords } from "../../hooks/useRecords";
function formatDate(value: unknown): string {
  if (value == null) {
    return "—";
  }

  let date: Date;

  if (value instanceof Date) {
    date = value;
  } else if (typeof value === "object" && value !== null) {
    const timestamp = value as {
      seconds?: number;
      _seconds?: number;
      nanoseconds?: number;
      _nanoseconds?: number;
    };

    const seconds = timestamp.seconds ?? timestamp._seconds;

    const nanoseconds = timestamp.nanoseconds ?? timestamp._nanoseconds ?? 0;

    if (typeof seconds !== "number") {
      return "—";
    }

    date = new Date(seconds * 1000 + nanoseconds / 1000000);
  } else if (typeof value === "string" || typeof value === "number") {
    date = new Date(value);
  } else {
    return "—";
  }

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}
const columns: RecordColumn[] = [
  {
    key: "displayName",
    label: "User",
    render: (item) => {
      const name = item.displayName || item.name || "Unnamed user";

      const initials = name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((word) => word[0])
        .join("")
        .toUpperCase();

      return (
        <div className="user-profile-cell">
          <div className="user-avatar">{initials}</div>

          <div className="user-profile-info">
            <strong>{name}</strong>

            <small>{item.email || "No email"}</small>
          </div>
        </div>
      );
    },
  },
  {
    key: "studentUniqueId",
    label: "Student ID",
    render: (item) => item.studentUniqueId ?? item.StudentUniqueId ?? "—",
  },
  {
    key: "role",
    label: "Role",
    render: (item) => (
      <span className="user-role-badge">{item.role || item.Role || "Default"}</span>
    ),
  },
  {
    key: "phoneNumber",
    label: "Phone",
    render: (item) => item.phoneNumber || "—",
  },
  {
    key: "createdAt",
    label: "Date of Creation",
    render: (item) => formatDate(item.createdAt),
  },
  /*{
    key: "emailVerified",
    label: "Email status",
    render: (item) => (
      <span
        className={
          item.emailVerified
            ? "user-verified"
            : "user-unverified"
        }
      >
        {item.emailVerified
          ? "Verified"
          : "Not verified"}
      </span>
    ),
  },*/
];

export default function Users() {
  const can = usePermissions();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 500);

    return () => {
      window.clearTimeout(timer);
    };
  }, [search]);

  const records = useRecords("users", debouncedSearch);

  const searching = search.trim() !== debouncedSearch;

  return (
    <div className="users-page">
      <header className="users-page-header">
        <div>
          <span className="users-eyebrow">USER MANAGEMENT</span>

          <h1>Existing users</h1>

          <p>Search USMLESarthi users, manage video permissions and preview their dashboards.</p>
        </div>

        <button
          type="button"
          className="users-refresh-button"
          disabled={records.busy}
          onClick={() => void records.reload()}
        >
          Refresh users
        </button>
      </header>

      <section className="users-panel">
        <div className="users-toolbar">
          <div className="users-search-wrapper">
            <label htmlFor="user-search">Search users</label>

            <div className="users-search-field">
              <input
                id="user-search"
                type="search"
                placeholder="Search by email or display name..."
                value={search}
                autoComplete="off"
                onChange={(e) => setSearch(e.target.value)}
              />

              {search && (
                <button
                  type="button"
                  className="users-clear-button"
                  onClick={() => {
                    setSearch("");
                    setDebouncedSearch("");
                  }}
                >
                  Clear
                </button>
              )}
            </div>

            <small>Searches the users.</small>
          </div>

          <div className="users-result-count">
            <strong>{records.busy || searching ? "..." : records.items.length}</strong>

            <span>Users found</span>
          </div>
        </div>

        <div className="users-results-info">
          {debouncedSearch
            ? `Search results for "${debouncedSearch}"`
            : "Showing up to 100 recently created users"}
        </div>

        <Records
          {...records}
          busy={records.busy || searching}
          columns={columns}
          action={(item) => {
            const uid = encodeURIComponent(item.uid || item.id);

            return (
              <div className="user-table-actions">
                {can("grants") && (
                  <Link className="user-access-button" to={`/admin/access?uid=${uid}`}>
                    Assign access
                  </Link>
                )}

                {can("managePermissions") && (
                  <Link to={`/admin/permissions/${uid}`}>Manage permissions</Link>
                )}
                {can("managePermissions") && (
                  <Link className="user-login-button" to={`/admin/view-as/${uid}`}>
                    Login As
                  </Link>
                )}
              </div>
            );
          }}
        />
      </section>
    </div>
  );
}
