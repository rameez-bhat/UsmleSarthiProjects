import { useState, useEffect } from "react";
import { Upload } from "tus-js-client";
import { api } from "../../config/firebase";
import type { ProviderSettings } from "../../pages/admin/Settings";
type Credentials = {
  id: string;
  kind: string;
  endpoint?: string;
  headers?: Record<string, string>;
  url?: string;
};
export default function VideoUploader({ onComplete }: { onComplete: () => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [jobs, setJobs] = useState<Record<number, Upload>>({});
  const [providers, setProviders] = useState<ProviderSettings>();
  const [choice, setChoice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    void api<ProviderSettings>("uploadProviders")
      .then((p) => {
        setProviders(p);
        setChoice(p.defaultProvider || "");
      })
      .catch((e) => setError(String(e)));
  }, []);
  async function start() {
    setBusy(true);
    await Promise.all(
      files.map(async (file, i) => {
        try {
          setProgress((p) => ({ ...p, [i]: "Preparing…" }));
          if (choice === "cloudflare" && file.size > 200 * 1024 * 1024)
            throw new Error(
              "Cloudflare direct upload supports files up to 200 MB in this version; choose Bunny or Mux for larger files.",
            );
          const c = await api<Credentials>("createUpload", {
            title: file.name.replace(/\.[^.]+$/, ""),
            provider: choice,
          });
          if (c.kind !== "tus")
            await new Promise<void>((resolve, reject) => {
              const xhr = new XMLHttpRequest();
              xhr.open(c.kind === "put" ? "PUT" : "POST", c.url!);
              xhr.upload.onprogress = (e) => {
                if (e.lengthComputable)
                  setProgress((p) => ({ ...p, [i]: `${Math.round((e.loaded / e.total) * 100)}%` }));
              };
              xhr.onload = () =>
                xhr.status >= 200 && xhr.status < 300
                  ? resolve()
                  : reject(new Error(`Upload failed (${xhr.status})`));
              xhr.onerror = () => reject(new Error("Upload network error"));
              if (c.kind === "put") xhr.send(file);
              else {
                const form = new FormData();
                form.append("file", file);
                xhr.send(form);
              }
            });
          else
            await new Promise<void>((resolve, reject) => {
              const upload = new Upload(file, {
                endpoint: c.endpoint,
                retryDelays: [0, 3000, 5000, 10000, 30000],
                headers: c.headers,
                metadata: { filetype: file.type || "video/mp4", title: file.name },
                onProgress: (sent, total) =>
                  setProgress((p) => ({ ...p, [i]: `${Math.round((sent / total) * 100)}%` })),
                onError: reject,
                onSuccess: () => resolve(),
              });
              setJobs((p) => ({ ...p, [i]: upload }));
              upload.start();
            });
          setProgress((p) => ({ ...p, [i]: "Uploaded — processing" }));
          await api("refreshVideo", { id: c.id }).catch(() => {});
        } catch (e) {
          setProgress((p) => ({ ...p, [i]: String(e) }));
        }
      }),
    );
    setBusy(false);
    onComplete();
  }
  return (
    <section>
      <h2>Upload videos</h2>
      <label>
        Video provider
        <select disabled={busy} value={choice} onChange={(e) => setChoice(e.target.value)}>
          <option value="">Select provider</option>
          {providers?.providers
            .filter((p) => p.enabled)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.id}
              </option>
            ))}
        </select>
      </label>
      {error && <p>{error}</p>}
      <div
        className="upload-zone"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (!busy) {
            setFiles(Array.from(e.dataTransfer.files));
            setProgress({});
          }
        }}
      >
        <p>Drag and drop video files here</p>
        <input
          type="file"
          multiple
          accept="video/*,.mkv,.avi"
          disabled={busy}
          onChange={(e) => {
            setFiles(Array.from(e.target.files || []));
            setProgress({});
          }}
        />
      </div>
      {files.map((f, i) => (
        <p key={i}>
          {f.name} — {progress[i] || "Ready"}{" "}
          {busy && jobs[i] && (
            <button
              onClick={() => {
                void jobs[i].abort().then(() => setProgress((p) => ({ ...p, [i]: "Paused" })));
              }}
            >
              Pause
            </button>
          )}{" "}
          {busy && progress[i] === "Paused" && (
            <button onClick={() => jobs[i].start()}>Resume</button>
          )}
        </p>
      ))}
      <button disabled={busy || !files.length || !choice} onClick={() => void start()}>
        Start upload
      </button>
    </section>
  );
}
