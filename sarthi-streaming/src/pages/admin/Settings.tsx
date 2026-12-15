import { useEffect, useState, type CSSProperties } from "react";
import { api } from "../../config/firebase";
export type ProviderSettings = {
  defaultProvider: string | null;
  providers: {
    id: string;
    enabled: boolean;
    configured: boolean;
    fields: { name: string; saved: boolean }[];
  }[];
};
const names: Record<string, string> = {
  bunny: "Bunny Stream",
  mux: "Mux Video",
  cloudflare: "Cloudflare Stream",
};
const labels: Record<string, string> = {
  libraryId: "Video library ID",
  cdn: "CDN hostname",
  apiKey: "Stream API key",
  tokenKey: "Token authentication key",
  tokenId: "Access token ID",
  tokenSecret: "Access token secret",
  signingKeyId: "Signing key ID",
  signingPrivateKey: "Signing private key",
  accountId: "Account ID",
  apiToken: "API token",
  customerCode: "Customer code",
};
const accents: Record<string, string> = { bunny: "#e87922", mux: "#30334c", cloudflare: "#ed8b22" };
function ProviderCard({
  p,
  defaultProvider,
  reload,
}: {
  p: ProviderSettings["providers"][number];
  defaultProvider: string | null;
  reload: () => Promise<void>;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [enabled, setEnabled] = useState(p.enabled);
  const [makeDefault, setDefault] = useState(defaultProvider === p.id);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function save() {
    setBusy(true);
    setMessage("");
    try {
      await api("saveProviderSettings", {
        provider: p.id,
        enabled,
        makeDefault: enabled && makeDefault,
        credentials: values,
      });
      setValues({});
      await reload();
      setMessage("Saved");
    } catch (e) {
      setMessage(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="provider-card"
      style={{ "--accent": accents[p.id] || "#3659df" } as CSSProperties}
    >
      <div className="provider-head">
        <div className="provider-mark" aria-hidden="true">
          {names[p.id]?.[0]}
        </div>
        <div>
          <h2>{names[p.id]}</h2>
          <div className="provider-meta">
            <span className={"pill " + (p.configured ? "good" : "")}>
              {p.configured ? "Configured" : "Setup required"}
            </span>
            {defaultProvider === p.id && <span className="pill default">Default</span>}
          </div>
        </div>
      </div>
      <div className="provider-controls">
        <label className="switch-row">
          Enable new uploads
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        </label>
        <label className="switch-row">
          Make default
          <input
            type="checkbox"
            checked={makeDefault && enabled}
            disabled={!enabled}
            onChange={(e) => setDefault(e.target.checked)}
          />
        </label>
      </div>
      <div className="provider-fields">
        {p.fields.map((f) => (
          <label key={f.name}>
            {labels[f.name] || f.name}
            {f.name === "signingPrivateKey" ? (
              <textarea
                autoComplete="off"
                value={values[f.name] || ""}
                placeholder={f.saved ? "Saved — leave blank to keep" : "Paste private key"}
                onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
              />
            ) : (
              <input
                type="password"
                autoComplete="new-password"
                value={values[f.name] || ""}
                placeholder={f.saved ? "Saved — leave blank to keep" : "Enter value"}
                onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
              />
            )}
          </label>
        ))}
      </div>
      <button disabled={busy} onClick={() => void save()}>
        {busy ? "Saving…" : "Save settings"}
      </button>
      <p role="status">{message}</p>
    </section>
  );
}
export default function Settings() {
  const [data, setData] = useState<ProviderSettings>();
  const [error, setError] = useState("");
  async function reload() {
    setData(await api<ProviderSettings>("providerSettings"));
  }
  useEffect(() => {
    void reload().catch((e) => setError(String(e)));
  }, []);
  return (
    <>
      <h1>Video provider settings</h1>
      <p className="security-note">
        Credentials are encrypted in Firestore. Disabling a provider stops new uploads, not existing
        playback. Leave saved fields blank to retain them.
      </p>
      {error && <p role="alert">{error}</p>}
      {data ? (
        <div className="tiles provider-grid">
          {data.providers.map((p) => (
            <ProviderCard
              key={p.id + String(p.enabled) + data.defaultProvider}
              p={p}
              defaultProvider={data.defaultProvider}
              reload={reload}
            />
          ))}
        </div>
      ) : error ? (
        <button
          onClick={() => {
            setError("");
            void reload().catch((e) => setError(String(e)));
          }}
        >
          Retry loading settings
        </button>
      ) : (
        <p>Loading settings…</p>
      )}
    </>
  );
}
