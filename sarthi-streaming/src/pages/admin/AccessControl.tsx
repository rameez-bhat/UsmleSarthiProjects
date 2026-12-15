import { usePermissions } from "../../hooks/usePermissions";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { useRecords, type Item } from "../../hooks/useRecords";
import { api } from "../../config/firebase";

export default function AccessControl() {
  const can = usePermissions();
  const [params] = useSearchParams();

  const [uid, setUid] = useState(params.get("uid") || "");
  const [mode, setMode] = useState<"groups" | "videos">("groups");

  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");

  // User search states
  const [userSearch, setUserSearch] = useState("");
  const [debouncedUserSearch, setDebouncedUserSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<Item | null>(null);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  // Retain previously loaded users for displaying grant names.
  const [knownUsers, setKnownUsers] = useState<Record<string, Item>>({});

  // Load records
  const grants = useRecords("grants");
  const groups = useRecords("groups");
  const videos = useRecords("videos");

  // Search users directly from the database.
  const users = useRecords("users", debouncedUserSearch);

  // Debounce database search.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedUserSearch(userSearch.trim());
    }, 500);

    return () => {
      window.clearTimeout(timer);
    };
  }, [userSearch]);

  // Cache loaded user records.
  useEffect(() => {
    if (!users.items.length) {
      return;
    }

    setKnownUsers((previous) => {
      const updated = { ...previous };

      users.items.forEach((user) => {
        updated[user.uid || user.id] = user;
      });

      return updated;
    });
  }, [users.items]);

  // Resolve a user selected from the Users page, if already loaded.
  useEffect(() => {
    if (!uid || selectedUser) {
      return;
    }

    const user = knownUsers[uid];

    if (user) {
      setSelectedUser(user);
    }
  }, [uid, knownUsers, selectedUser]);

  function getUserName(user: Item): string {
    return user.displayName || user.name || "Unnamed user";
  }

  function getInitials(user: Item): string {
    return getUserName(user)
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase();
  }

  function selectUser(user: Item) {
    setUid(user.uid || user.id);
    setSelectedUser(user);
    setSelected([]);
    setUserSearch("");
    setShowUserDropdown(false);
    setNotice("");
  }

  function clearUser() {
    setUid("");
    setSelectedUser(null);
    setSelected([]);
    setUserSearch("");
    setDebouncedUserSearch("");
    setShowUserDropdown(true);
    setNotice("");
  }

  function changeMode(nextMode: "groups" | "videos") {
    setMode(nextMode);
    setSelected([]);
    setQuery("");
    setNotice("");
  }

  function toggleSelection(id: string, checked: boolean) {
    setSelected((previous) =>
      checked ? [...previous, id] : previous.filter((itemId) => itemId !== id),
    );
  }

  async function mutate(action: string, payload: Record<string, unknown>) {
    setSaving(true);
    setNotice("");
    grants.setError("");

    try {
      await api(action, payload);

      setSelected([]);

      await grants.reload();

      setNotice("Access updated successfully.");
    } catch (error) {
      grants.setError(error instanceof Error ? error.message : String(error));
    } finally {
      setSaving(false);
    }
  }

  const options = (
    mode === "groups"
      ? groups.items.filter((group) => group.visibility !== "public")
      : videos.items.filter(
          (video) =>
            !video.groupIds?.some((groupId) =>
              groups.items.some((group) => group.id === groupId && group.visibility === "public"),
            ),
        )
  ).filter((item) => (item.name || item.title || "").toLowerCase().includes(query.toLowerCase()));

  const filteredGrants = grants.items.filter((grant) => !uid || grant.userId === uid);

  const searchingUsers = users.busy || userSearch.trim() !== debouncedUserSearch;

  const error = grants.error || groups.error || videos.error || users.error;

  return (
    <>
      <h1>Access control</h1>

      <p>
        Public groups are automatically available to every signed-in user. Grant additional access
        below.
      </p>

      <section>
        <form
          className="access-form"
          onSubmit={(event) => {
            event.preventDefault();

            if (!uid || !selected.length) {
              return;
            }

            void mutate(mode === "groups" ? "grant" : "grantVideos", {
              userId: uid,
              [mode === "groups" ? "groupIds" : "videoIds"]: selected,
            });
          }}
        >
          {/* User selection */}

          <div className="access-user-picker">
            <label htmlFor="access-user-search">Select user</label>

            {selectedUser ? (
              <div className="access-selected-user">
                <div className="access-user-avatar">{getInitials(selectedUser)}</div>

                <div className="access-user-details">
                  <strong>{getUserName(selectedUser)}</strong>

                  <small>{selectedUser.email || "No email"}</small>
                </div>

                <button type="button" className="secondary-button" onClick={clearUser}>
                  Change
                </button>
              </div>
            ) : (
              <>
                {uid && (
                  <div className="access-selected-user">
                    <div className="access-user-details">
                      <strong>User preselected</strong>

                      <small>Search by name or email to display the user details.</small>
                    </div>

                    <button type="button" className="secondary-button" onClick={clearUser}>
                      Change
                    </button>
                  </div>
                )}

                <input
                  id="access-user-search"
                  type="search"
                  placeholder="Search user by name or email..."
                  value={userSearch}
                  autoComplete="off"
                  onFocus={() => setShowUserDropdown(true)}
                  onChange={(event) => {
                    setUserSearch(event.target.value);
                    setShowUserDropdown(true);
                  }}
                />

                {showUserDropdown && (
                  <div className="access-user-dropdown">
                    {searchingUsers ? (
                      <div className="access-user-message">Searching users...</div>
                    ) : users.items.length ? (
                      users.items.map((user) => (
                        <button
                          key={user.id}
                          type="button"
                          className="access-user-option"
                          onClick={() => selectUser(user)}
                        >
                          <div className="access-user-avatar">{getInitials(user)}</div>

                          <div className="access-user-details">
                            <strong>{getUserName(user)}</strong>

                            <small>{user.email || "No email"}</small>
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="access-user-message">No matching users found.</div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Access type */}

          <div className="media-actions">
            <button
              type="button"
              className={mode === "groups" ? "" : "secondary-button"}
              onClick={() => changeMode("groups")}
            >
              Restricted groups
            </button>

            <button
              type="button"
              className={mode === "videos" ? "" : "secondary-button"}
              onClick={() => changeMode("videos")}
            >
              Individual videos
            </button>
          </div>

          {/* Search groups or videos */}

          <input
            placeholder={`Search ${mode}...`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />

          {/* Available groups or videos */}

          <fieldset className="access-options">
            <legend>Select {mode}</legend>

            {options.map((item) => (
              <label key={item.id}>
                <input
                  type="checkbox"
                  checked={selected.includes(item.id)}
                  onChange={(event) => toggleSelection(item.id, event.target.checked)}
                />

                {item.name || item.title}

                {mode === "videos" && !item.published ? " (Draft)" : ""}
              </label>
            ))}

            {!options.length && <p>No matching records.</p>}
          </fieldset>

          {/* Grant access */}

          <button
            type="submit"
            disabled={
              saving ||
              !can(mode === "groups" ? "grant" : "grantVideos") ||
              !uid.trim() ||
              !selected.length ||
              groups.busy ||
              videos.busy
            }
          >
            {saving ? "Saving..." : `Grant access (${selected.length})`}
          </button>
        </form>
      </section>

      {/* Error and success messages */}

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      {notice && <p role="status">{notice}</p>}

      {/* Existing access grants */}

      <section>
        <h2>Access grants</h2>

        {selectedUser && (
          <p>
            Showing permissions for <strong>{getUserName(selectedUser)}</strong>
          </p>
        )}

        <div className="table">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Type</th>
                <th>Group / Video</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredGrants.map((grant) => {
                const user = grant.userId ? knownUsers[grant.userId] : undefined;

                const video = videos.items.find((item) => item.id === grant.videoId);

                const group = groups.items.find((item) => item.id === grant.groupId);

                return (
                  <tr key={grant.id}>
                    <td>
                      {user ? (
                        <div className="access-user-details">
                          <strong>{getUserName(user)}</strong>

                          <small>{user.email}</small>
                        </div>
                      ) : (
                        "User details unavailable"
                      )}
                    </td>

                    <td>{grant.videoId ? "Video" : "Group"}</td>

                    <td>
                      {grant.videoId
                        ? video?.title || video?.name || grant.videoId
                        : group?.name || grant.groupId}
                    </td>

                    <td>{grant.status}</td>

                    <td>
                      <button
                        type="button"
                        disabled={saving || !can("revoke") || grant.status === "revoked"}
                        onClick={() => {
                          if (confirm("Revoke this grant?")) {
                            void mutate("revoke", {
                              id: grant.id,
                            });
                          }
                        }}
                      >
                        Revoke
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {!filteredGrants.length && <p>No access grants found.</p>}
        </div>
      </section>
    </>
  );
}
