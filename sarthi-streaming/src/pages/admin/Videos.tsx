import { useState } from "react";
import { api } from "../../config/firebase";
import { useRecords } from "../../hooks/useRecords";
import VideoUploader from "../../components/videos/VideoUploader";
import VideoPlayer from "../../components/videos/VideoPlayer";
import VideoEditor from "../../components/videos/VideoEditor";
export default function Videos() {
  const records = useRecords("videos");
  const groups = useRecords("groups");
  const [upload, setUpload] = useState(false);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  async function run(action: () => Promise<unknown>) { setBusy(true); setError(""); try { await action(); await records.reload(); } catch(e) { setError(String(e)); } finally { setBusy(false); } }
  return <><header><h1>Videos</h1><button onClick={() => setUpload(v => !v)}>{upload ? "Close upload" : "Upload videos"}</button></header><p>Manage videos across Bunny, Mux and Cloudflare.</p>{upload && <VideoUploader onComplete={() => void records.reload()}/>}<header><input placeholder="Search videos" value={query} onChange={e => setQuery(e.target.value)}/><button disabled={busy} onClick={() => void run(async () => { let page = 1; while ((await api<{more:boolean}>("importVideos", {page})).more) page++; })}>Import Bunny videos</button><button disabled={busy} onClick={() => void run(async () => { for (const v of records.items) await api("refreshVideo", {id:v.id}); })}>Refresh encoding status</button></header>{(error || records.error || groups.error) && <p role="alert">{error || records.error || groups.error}</p>}{url && <VideoPlayer url={url} close={() => setUrl("")}/>}<div className="media-grid">{records.items.filter(v => (v.title || "").toLowerCase().includes(query.toLowerCase())).map(v => <VideoEditor key={v.id} video={v} groups={groups.items} busy={busy} refresh={()=>run(()=>api("refreshVideo",{id:v.id}))} save={data => run(() => api("updateVideo", data))} preview={() => run(async () => setUrl((await api<{url:string}>("previewVideo", {id:v.id})).url))}/>)}</div>{records.busy && <p>Loading…</p>}</>;
}
