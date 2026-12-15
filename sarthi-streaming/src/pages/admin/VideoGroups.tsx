import { usePermissions } from "../../hooks/usePermissions";
import { useState } from "react";
import { useRecords } from "../../hooks/useRecords";
import { api } from "../../config/firebase";
export default function VideoGroups() {
  const can = usePermissions();
  const records = useRecords("groups");
  const [name, setName] = useState("");
  const [visibility, setVisibility] = useState("restricted");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  async function mutate(action: string, data: Record<string, unknown>) {
    setSaving(true);
    setNotice("");
    records.setError("");
    try {
      await api(action, data);
      if (action === "createGroup") setName("");
      await records.reload();
      setNotice("Group settings saved.");
    } catch (e) {
      records.setError(String(e));
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <h1>Video groups</h1>
      <p>Organize videos and manage who can watch them.</p>
      {can("createGroup") && (
        <section>
          <form
            className="access-form"
            onSubmit={(e) => {
              e.preventDefault();
              void mutate("createGroup", { name, visibility });
            }}
          >
            <label>
              Group name
              <input
                required
                maxLength={150}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              Access type
              <select value={visibility} onChange={(e) => setVisibility(e.target.value)}>
                <option value="restricted">Restricted — assigned users</option>
                <option value="public">Public — all signed-in users</option>
              </select>
            </label>
            <button disabled={saving}>Create group</button>
          </form>
        </section>
      )}
      {records.error && <p role="alert">{records.error}</p>}
      {notice && <p role="status">{notice}</p>}
      {records.busy ? (
        <p>Loading groups…</p>
      ) : (
        <div className="media-grid">
          {records.items.map((g) => (
            <section key={g.id}>
              <span className={"pill " + (g.visibility === "public" ? "good" : "")}>
                {g.visibility === "public" ? "Public" : "Restricted"}
              </span>
              <h2>{g.name}</h2>
              <p>
                {g.visibility === "public"
                  ? "All signed-in users can watch published videos in this group."
                  : "Only assigned users or individual video recipients can watch."}
              </p>
              {can("updateGroupVisibility") && (
                <button
                  className="secondary-button"
                  disabled={saving}
                  onClick={() => {
                    const next = g.visibility === "public" ? "restricted" : "public";
                    if (confirm(`Change ${g.name} to ${next}?`))
                      void mutate("updateGroupVisibility", { id: g.id, visibility: next });
                  }}
                >
                  Make {g.visibility === "public" ? "restricted" : "public"}
                </button>
              )}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
