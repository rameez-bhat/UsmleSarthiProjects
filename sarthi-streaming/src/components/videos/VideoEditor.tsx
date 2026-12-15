import { useState } from "react";
import type { Item } from "../../hooks/useRecords";
export default function VideoEditor({
  video,
  can,
  remove,
  groups,
  busy,
  save,
  preview,
  refresh,
}: {
  video: Item;
  can: (action: string) => boolean;
  remove: () => void;
  groups: Item[];
  busy: boolean;
  save: (data: Record<string, unknown>) => Promise<void>;
  preview: () => Promise<void>;
  refresh: () => Promise<void>;
}) {
  const [title, setTitle] = useState(video.title || "");
  const [description, setDescription] = useState(video.description || "");
  const [ids, setIds] = useState(video.groupIds || []);
  const [published, setPublished] = useState(video.published === true);
  const [editing, setEditing] = useState(false);
  const ready = Number(video.status) === 4;
  const statuses: Record<number, string> = {
    0: "Created",
    1: "Uploaded",
    2: "Processing",
    3: "Transcoding",
    4: "Ready",
    5: "Failed",
    6: "Presigned upload",
    7: "Upload failed",
  };
  return (
    <section className="media-card">
      <div className="media-cover">
        <span className="media-provider">{video.provider || "bunny"}</span>
        <button
          className="media-play"
          disabled={busy || !can("previewVideo") || !!video.deletionState}
          onClick={() => void preview()}
          aria-label="Preview video"
        >
          ▶
        </button>
        <span className="media-state">{statuses[Number(video.status)] || "Unknown status"}</span>
      </div>
      <div className="media-body">
        <div className="media-tags">
          <span className={"pill " + (ready ? "good" : "")}>
            {ready ? "Ready to watch" : "Not ready"}
          </span>
          <span className="pill">
            {video.published
              ? ready && video.groupIds?.length
                ? "Published"
                : "Published · unavailable"
              : "Draft"}
          </span>
        </div>
        <h2>{video.title || "Untitled video"}</h2>
        <p>{video.description || "No description added."}</p>
        <small>{video.groupIds?.length || 0} assigned groups</small>
        {!ready && (
          <p className="media-note">Refresh status to check whether processing is complete.</p>
        )}
        {!video.groupIds?.length && (
          <p className="media-note">Assign a group to make this video available to students.</p>
        )}
        <div className="media-actions">
          {can("previewVideo") && (
            <button disabled={busy || !!video.deletionState} onClick={() => void preview()}>
              Preview
            </button>
          )}
          {can("refreshVideo") && (
            <button
              className="secondary-button"
              disabled={busy || !!video.deletionState}
              onClick={() => void refresh()}
            >
              Refresh
            </button>
          )}
          {can("updateVideo") && can("groups") && (
            <button
              disabled={!!video.deletionState}
              className="secondary-button"
              onClick={() => setEditing((v) => !v)}
            >
              {editing ? "Close editor" : "Edit details"}
            </button>
          )}
          {can("deleteVideo") && (
            <button
              className="danger-button"
              disabled={busy || video.deletionState === "pending"}
              onClick={remove}
            >
              {video.deletionState === "failed" ? "Retry deletion" : "Delete"}
            </button>
          )}
        </div>
        {editing && can("updateVideo") && can("groups") && !video.deletionState && (
          <div className="media-edit">
            <label>
              Title
              <input value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <label>
              Description
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
            <fieldset>
              <legend>Video groups</legend>
              {groups.length ? (
                groups.map((g) => (
                  <label key={g.id}>
                    <input
                      type="checkbox"
                      checked={ids.includes(g.id)}
                      onChange={(e) =>
                        setIds((old) =>
                          e.target.checked ? [...old, g.id] : old.filter((x) => x !== g.id),
                        )
                      }
                    />
                    {g.name}
                  </label>
                ))
              ) : (
                <p>Create a video group first.</p>
              )}
            </fieldset>
            <label>
              <input
                type="checkbox"
                checked={published}
                disabled={!published && (!ready || !ids.length)}
                onChange={(e) => setPublished(e.target.checked)}
              />
              Publish to assigned groups
            </label>
            <button
              disabled={busy || !title.trim() || (published && (!ready || !ids.length))}
              onClick={() =>
                void save({ id: video.id, title, description, groupIds: ids, published })
              }
            >
              Save changes
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
