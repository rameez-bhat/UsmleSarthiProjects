import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { api } from "../../config/firebase";
import VideoPlayer from "../../components/videos/VideoPlayer";
import type { Item } from "../../hooks/useRecords";
type Target = { uid: string; name: string; role: string; isAdmin: boolean };
export default function ViewAs() {
  const { uid } = useParams();
  const navigate = useNavigate();
  const [target, setTarget] = useState<Target>();
  const [items, setItems] = useState<Item[]>([]);
  const [section, setSection] = useState("library");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [url, setUrl] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    let live = true;
    setTarget(undefined);
    setError("");
    setBusy(true);
    setSection("library");
    setUrl("");
    api<Target>("viewAsStart", { userId: uid })
      .then((t) => {
        if (live) setTarget(t);
      })
      .catch((e) => {
        if (live) {
          setError(String(e));
          setBusy(false);
        }
      });
    return () => {
      live = false;
    };
  }, [uid]);
  useEffect(() => {
    if (!target) return;
    let live = true;
    setBusy(true);
    setItems([]);
    setError("");
    setUrl("");
    api<Item[]>(section === "library" ? "viewAsLibrary" : "viewAsAdminRecords", {
      userId: target.uid,
      section,
    })
      .then((v) => {
        if (live) setItems(v);
      })
      .catch((e) => {
        if (live) setError(String(e));
      })
      .finally(() => {
        if (live) setBusy(false);
      });
    return () => {
      live = false;
    };
  }, [target, section]);
  async function play(id: string) {
    if (!target) return;
    setError("");
    try {
      setUrl((await api<{ url: string }>("viewAsPlay", { userId: target.uid, id })).url);
    } catch (e) {
      setError(String(e));
    }
  }
  async function exit() {
    try {
      if (target) await api("viewAsExit", { userId: target.uid });
    } finally {
      navigate("/admin/users", { replace: true });
    }
  }
  const filtered = items.filter((v) =>
    `${v.title || v.name || ""} ${v.description || ""} ${v.id}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <main className="learning-library">
      <section style={{ background: "#fff3d6", color: "#78350f" }}>
        <header>
          <div>
            <strong>Viewing as {target?.name || "selected user"}</strong>
            <p>Read-only support mode · {target?.role || "Checking permissions"}</p>
          </div>
          <button onClick={() => void exit()}>Exit & return to admin</button>
        </header>
      </section>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {target && (
        <>
          <div className="library-hero">
            <small>ACCOUNT PREVIEW</small>
            <h1>{section === "library" ? "My video library" : "Admin workspace"}</h1>
            <p>Access is evaluated using the selected account. Changes are disabled.</p>
          </div>
          {target.isAdmin && (
            <div className="media-actions">
              {["library", "videos", "groups", "grants"].map((s) => (
                <button
                  key={s}
                  className={section === s ? "" : "secondary-button"}
                  onClick={() => {
                    setSection(s);
                    setQuery("");
                  }}
                >
                  {
                    (
                      {
                        library: "Viewer library",
                        videos: "Videos",
                        groups: "Video groups",
                        grants: "Access grants",
                      } as Record<string, string>
                    )[s]
                  }
                </button>
              ))}
            </div>
          )}
          <header className="library-toolbar">
            <h2>{section === "library" ? "Available videos" : "Read-only records"}</h2>
            <input placeholder="Search…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </header>
          {url && <VideoPlayer url={url} close={() => setUrl("")} />}{" "}
          {busy ? (
            <p>Loading…</p>
          ) : !filtered.length ? (
            <section className="library-empty">No accessible records found.</section>
          ) : (
            <div className="media-grid">
              {filtered.map((v) => (
                <section className="media-card" key={v.id}>
                  {section === "library" && (
                    <div className="media-cover">
                      <button className="media-play" onClick={() => void play(v.id)}>
                        ▶
                      </button>
                    </div>
                  )}
                  <div className="media-body">
                    <h2>{v.title || v.name || v.id}</h2>
                    <p>{v.description || v.status}</p>
                    {section === "library" ? (
                      <button onClick={() => void play(v.id)}>Watch video</button>
                    ) : (
                      <p>
                        {v.userId} {v.groupId} {v.videoId}
                      </p>
                    )}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}
      {!target && !busy && <Link to="/admin/users">Return to users</Link>}
    </main>
  );
}
