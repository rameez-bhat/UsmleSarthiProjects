import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth, api } from "../../config/firebase";
import { useRecords } from "../../hooks/useRecords";
import VideoPlayer from "../../components/videos/VideoPlayer";
export default function Library() {
  const { items, error, busy, reload } = useRecords("myVideos");
  const [url, setUrl] = useState("");
  const [query, setQuery] = useState("");
  const [admin, setAdmin] = useState(false);
  const [playError, setPlayError] = useState("");
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    void api("authorize")
      .then(() => setAdmin(true))
      .catch(() => setAdmin(false));
  }, []);
  async function play(id: string) {
    setPlaying(true);
    try {
      setPlayError("");
      setUrl((await api<{ url: string }>("playVideo", { id })).url);
    } catch (e) {
      setPlayError(String(e));
    } finally {
      setPlaying(false);
    }
  }
  const filtered = items.filter((v) =>
    `${v.title || ""} ${v.description || ""}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <main className="learning-library">
      <header className="library-nav">
        <h2>▶ Sarthi MatchFlix</h2>
        <div className="media-actions">
          {admin && <Link to="/admin">Admin workspace</Link>}
          <button className="secondary-button" onClick={() => void signOut(auth)}>
            Sign out
          </button>
        </div>
      </header>
      <div className="library-hero">
        <small>YOUR LEARNING SPACE</small>
        <h1>My video library</h1>
        <p>Learn at your own pace. Explore the videos assigned to you.</p>
        <strong>{items.length} available videos</strong>
      </div>
      <header className="library-toolbar">
        <h2>Explore your videos</h2>
        <input
          aria-label="Search library"
          placeholder="Search videos…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button className="secondary-button" onClick={() => void reload()} disabled={busy}>
          Refresh library
        </button>
      </header>
      {(error || playError) && <p role="alert">{error || playError}</p>}
      {url && <VideoPlayer url={url} close={() => setUrl("")} />}{" "}
      {busy ? (
        <p role="status">Loading your library…</p>
      ) : error ? null : filtered.length ? (
        <div className="media-grid">
          {filtered.map((v) => (
            <section className="media-card" key={v.id}>
              <div className="media-cover">
                <button
                  className="media-play"
                  disabled={playing}
                  onClick={() => void play(v.id)}
                  aria-label={"Watch " + v.title}
                >
                  ▶
                </button>
              </div>
              <div className="media-body">
                <span className="pill good">Available</span>
                <h2>{v.title}</h2>
                <p>{v.description}</p>
                <button disabled={playing} onClick={() => void play(v.id)}>
                  Watch video
                </button>
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section className="library-empty">
          <div className="empty-icon">▶</div>
          <h2>{query ? "No matching videos" : "Your library is ready for learning"}</h2>
          <p>
            {query
              ? "Try another search."
              : "Published, processed videos will appear here when access is assigned to your account."}
          </p>
          {admin && <Link to="/admin/videos">Manage and preview videos</Link>}
        </section>
      )}
    </main>
  );
}
