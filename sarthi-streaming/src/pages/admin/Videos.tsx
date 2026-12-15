import { usePermissions } from "../../hooks/usePermissions";
import type { Item } from "../../hooks/useRecords";
import { useState } from "react";
import { api } from "../../config/firebase";
import { useRecords } from "../../hooks/useRecords";
import VideoUploader from "../../components/videos/VideoUploader";
import VideoPlayer from "../../components/videos/VideoPlayer";
import VideoEditor from "../../components/videos/VideoEditor";
export default function Videos() {
  const can = usePermissions();
  const [deleting, setDeleting] = useState<Item | null>(null);
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const records = useRecords("videos");
  const groups = useRecords("groups", "", can("groups"));
  const [upload, setUpload] = useState(false);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await action();
      await records.reload();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <header>
        <h1>Videos</h1>
        {can("createUpload") && (
          <button onClick={() => setUpload((v) => !v)}>
            {upload ? "Close upload" : "Upload videos"}
          </button>
        )}
      </header>
      <p>Manage videos across Bunny, Mux and Cloudflare.</p>
      {can("createUpload") && upload && <VideoUploader onComplete={() => void records.reload()} />}
      <header>
        <input
          placeholder="Search videos"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {can("importVideos") && (
          <button
            disabled={busy}
            onClick={() =>
              void run(async () => {
                let page = 1;
                while ((await api<{ more: boolean }>("importVideos", { page })).more) page++;
              })
            }
          >
            Import Bunny videos
          </button>
        )}
        {can("refreshVideo") && (
          <button
            disabled={busy}
            onClick={() =>
              void run(async () => {
                for (const v of records.items) await api("refreshVideo", { id: v.id });
              })
            }
          >
            Refresh encoding status
          </button>
        )}
      </header>
      {(error || records.error || groups.error) && (
        <p role="alert">{error || records.error || groups.error}</p>
      )}
      {url && <VideoPlayer url={url} close={() => setUrl("")} />}
      <div className="media-grid">
        {records.items
          .filter((v) => (v.title || "").toLowerCase().includes(query.toLowerCase()))
          .map((v) => (
            <VideoEditor
              key={v.id}
              video={v}
              can={can}
              remove={() => {
                setDeleting(v);
                setReason("");
                setConfirmed(false);
                setError("");
              }}
              groups={groups.items}
              busy={busy}
              refresh={() => run(() => api("refreshVideo", { id: v.id }))}
              save={(data) => run(() => api("updateVideo", data))}
              preview={() =>
                run(async () =>
                  setUrl((await api<{ url: string }>("previewVideo", { id: v.id })).url),
                )
              }
            />
          ))}
      </div>
      {deleting && (
        <div className="delete-overlay">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-heading"
            className="delete-dialog"
          >
            <h2 id="delete-heading">Permanently delete video?</h2>
            <p>
              {deleting.title} · {deleting.provider || "bunny"}
            </p>
            <p>This removes the hosted video permanently. The deletion history will be retained.</p>
            <label>
              Reason (optional)
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} />
            </label>
            <label>
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />{" "}
              I understand this cannot be undone.
            </label>
            {error && <p role="alert">{error}</p>}
            <div className="media-actions">
              <button disabled={busy} onClick={() => setDeleting(null)}>
                Cancel
              </button>
              <button
                className="danger-button"
                disabled={busy || !confirmed}
                onClick={() =>
                  void run(async () => {
                    await api("deleteVideo", { id: deleting.id, reason, confirmed });
                    setDeleting(null);
                  })
                }
              >
                {busy ? "Deleting…" : "Permanently delete"}
              </button>
            </div>
          </section>
        </div>
      )}
      {records.busy && <p>Loading…</p>}
    </>
  );
}
