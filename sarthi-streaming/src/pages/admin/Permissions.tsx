import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../../config/firebase";
const sections = {
  Videos: {
    videos: "View videos",
    createUpload: "Upload videos",
    refreshVideo: "Refresh status",
    importVideos: "Import Bunny videos",
    updateVideo: "Edit and publish videos",
    previewVideo: "Preview videos",
    deleteVideo: "Delete videos",
  },
  Groups: {
    groups: "View groups",
    createGroup: "Create groups",
    updateGroupVisibility: "Change visibility",
  },
  Access: {
    users: "View users",
    grants: "View grants",
    grant: "Assign group access",
    grantVideos: "Assign video access",
    revoke: "Revoke access",
  },
  History: { deletionHistory: "View deletion history", activityHistory: "View activity history" },
};
export default function Permissions() {
  const { uid } = useParams();
  const [selected, setSelected] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    setReady(false);
    setMessage("");
    api<string[]>("getPermissions", { userId: uid }).then(
      (v) => {
        setSelected(v);
        setReady(true);
      },
      (e) => setMessage(String(e)),
    );
  }, [uid]);
  return (
    <>
      <h1>Manage CustomerSupport permissions</h1>
      <p>
        Permissions are specific to MatchFlix. Select View videos for video tools, View groups for
        editing, and all four access read permissions for the access page.
      </p>
      {ready && (
        <section>
          {Object.entries(sections).map(([name, items]) => (
            <fieldset key={name}>
              <legend>{name}</legend>
              {Object.entries(items).map(([key, label]) => (
                <label key={key}>
                  <input
                    type="checkbox"
                    checked={selected.includes(key)}
                    onChange={(e) =>
                      setSelected((old) =>
                        e.target.checked ? [...old, key] : old.filter((x) => x !== key),
                      )
                    }
                  />{" "}
                  {label}
                </label>
              ))}
            </fieldset>
          ))}
          <button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await api("savePermissions", { userId: uid, permissions: selected });
                setMessage("Permissions saved. User should refresh their workspace.");
              } catch (e) {
                setMessage(String(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            Save permissions
          </button>
        </section>
      )}
      <p role="status">{message}</p>
    </>
  );
}
