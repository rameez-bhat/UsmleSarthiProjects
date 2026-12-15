import { createCipheriv, createDecipheriv, randomBytes, createHash } from "node:crypto";
import { defineSecret } from "firebase-functions/params";
import { HttpsError } from "firebase-functions/v2/https";
import { db, stamp } from "../config/firebase";
import { apiKey, tokenKey, libraryId, cdn } from "../bunny/client";
export const encryptionKey = defineSecret("STREAMING_CONFIG_ENCRYPTION_KEY");
export const providers = ["bunny", "mux", "cloudflare"] as const;
export type Provider = (typeof providers)[number];
export const fields: Record<Provider, string[]> = {
  bunny: ["libraryId", "cdn", "apiKey", "tokenKey"],
  mux: ["tokenId", "tokenSecret", "signingKeyId", "signingPrivateKey"],
  cloudflare: ["accountId", "apiToken", "customerCode"],
};
export function provider(v: unknown): Provider {
  if (!providers.includes(v as Provider))
    throw new HttpsError("invalid-argument", "Invalid provider");
  return v as Provider;
}
const ref = db.collection("StreamingSettings").doc("providers");
function key() {
  return createHash("sha256").update(encryptionKey.value()).digest();
}
function encrypt(s: string) {
  const iv = randomBytes(12),
    c = createCipheriv("aes-256-gcm", key(), iv);
  return [
    iv.toString("base64"),
    c.update(s, "utf8", "base64") + c.final("base64"),
    c.getAuthTag().toString("base64"),
  ].join(".");
}
function decrypt(s: string) {
  const [iv, data, tag] = s.split(".").map((x) => Buffer.from(x, "base64"));
  const d = createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString("utf8");
}
async function state() {
  return (await ref.get()).data() || { defaultProvider: "bunny", bunny: { enabled: true } };
}
export async function config(p: Provider): Promise<Record<string, string>> {
  const s = await state();
  const saved = s[p]?.credentials || {};
  const result: Record<string, string> =
    p === "bunny" ? { libraryId, cdn, apiKey: apiKey.value(), tokenKey: tokenKey.value() } : {};
  for (const f of fields[p]) if (saved[f]) result[f] = decrypt(saved[f]);
  if (fields[p].some((f) => !result[f]))
    throw new HttpsError("failed-precondition", `${p} credentials incomplete`);
  return result;
}
export async function settings() {
  const s = await state();
  return {
    defaultProvider: s.defaultProvider ?? null,
    providers: providers.map((p) => ({
      id: p,
      enabled: s[p]?.enabled === true,
      configured: fields[p].every((f) => !!s[p]?.credentials?.[f] || p === "bunny"),
      fields: fields[p].map((name) => ({
        name,
        saved: !!s[p]?.credentials?.[name] || p === "bunny",
      })),
    })),
  };
}
export async function saveSettings(data: any, uid: string) {
  const p = provider(data.provider);
  if (typeof data.enabled !== "boolean")
    throw new HttpsError("invalid-argument", "Invalid enabled state");
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const s = snap.data() || { defaultProvider: "bunny", bunny: { enabled: true } };
    const credentials = { ...(s[p]?.credentials || {}) };
    for (const f of fields[p]) {
      const v = data.credentials?.[f];
      if (typeof v === "string" && v.trim()) {
        if (v.length > 20000) throw new HttpsError("invalid-argument", "Credential too long");
        credentials[f] = encrypt(v.trim());
      }
    }
    if (data.enabled && p !== "bunny" && fields[p].some((f) => !credentials[f]))
      throw new HttpsError("failed-precondition", "Fill all credentials before enabling");
    s[p] = { enabled: data.enabled, credentials };
    if (data.makeDefault) {
      if (!data.enabled) throw new HttpsError("invalid-argument", "Enable provider first");
      s.defaultProvider = p;
    }
    if (!s[s.defaultProvider]?.enabled) {
      const next = providers.find((x) => s[x]?.enabled);
      s.defaultProvider = next || null;
    }
    tx.set(ref, { ...s, updatedBy: uid, updatedAt: stamp() });
  });
  return settings();
}
export async function uploadProvider(v: unknown) {
  const s = await state();
  const p = provider(v || s.defaultProvider);
  if (!s[p]?.enabled)
    throw new HttpsError("failed-precondition", "Provider disabled for new uploads");
  return p;
}
