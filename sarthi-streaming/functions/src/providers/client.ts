import { createHash, createSign } from "node:crypto";
import { HttpsError } from "firebase-functions/v2/https";
import { config, Provider } from "./settings";
export async function request(
  p: Provider,
  path: string,
  method = "GET",
  body?: object,
): Promise<any> {
  const c = await config(p);
  const base =
    p === "bunny"
      ? `https://video.bunnycdn.com/library/${encodeURIComponent(c.libraryId)}/videos`
      : p === "mux"
        ? "https://api.mux.com/video/v1"
        : `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(c.accountId)}/stream`;
  const auth: Record<string, string> =
    p === "bunny"
      ? { AccessKey: c.apiKey }
      : p === "mux"
        ? {
            Authorization:
              "Basic " + Buffer.from(c.tokenId + ":" + c.tokenSecret).toString("base64"),
          }
        : { Authorization: "Bearer " + c.apiToken };
  const r = await fetch(base + path, {
    method,
    headers: { ...auth, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(30000),
  });
  if (method === "DELETE" && r.status === 404) return null;
  if (!r.ok) throw new HttpsError("unavailable", `${p} API returned ${r.status}`);
  if (method === "DELETE") {
    const text = await r.text();
    if (text && p === "cloudflare" && !JSON.parse(text).success)
      throw new HttpsError("unavailable", "Cloudflare rejected deletion");
    return null;
  }
  const j = (await r.json()) as any;
  if (p === "cloudflare" && !j.success)
    throw new HttpsError("unavailable", "Cloudflare API rejected request");
  return p === "bunny" ? j : p === "mux" ? j.data : j.result;
}
export async function createRemote(p: Provider, title: string) {
  if (p === "bunny") {
    const v = await request(p, "", "POST", { title });
    const c = await config(p);
    const expires = Math.floor(Date.now() / 1000) + 86400;
    return {
      remoteId: v.guid,
      status: v.status,
      upload: {
        kind: "tus",
        endpoint: "https://video.bunnycdn.com/tusupload",
        headers: {
          AuthorizationSignature: createHash("sha256")
            .update(c.libraryId + c.apiKey + expires + v.guid)
            .digest("hex"),
          AuthorizationExpire: String(expires),
          VideoId: v.guid,
          LibraryId: c.libraryId,
        },
      },
    };
  }
  if (p === "mux") {
    const v = await request(p, "/uploads", "POST", {
      cors_origin: "*",
      new_asset_settings: { playback_policies: ["signed"], meta: { title } },
    });
    return { remoteId: v.id, status: 0, upload: { kind: "put", url: v.url } };
  }
  const v = await request(p, "/direct_upload", "POST", {
    maxDurationSeconds: 21600,
    requireSignedURLs: true,
    meta: { name: title },
  });
  return { remoteId: v.uid, status: 0, upload: { kind: "post", url: v.uploadURL } };
}
export async function remoteStatus(p: Provider, id: string, assetId?: string) {
  if (p === "bunny") {
    const v = await request(p, "/" + id);
    return { status: v.status, duration: v.length || 0 };
  }
  if (p === "mux") {
    const u = assetId ? null : await request(p, "/uploads/" + id);
    const a = assetId || u?.asset_id;
    if (!a) return { status: ["errored", "cancelled", "timed_out"].includes(u?.status) ? 5 : 2 };
    const v = await request(p, "/assets/" + a);
    return {
      status: v.status === "ready" ? 4 : v.status === "errored" ? 5 : 2,
      duration: v.duration || 0,
      assetId: a,
      playbackId: v.playback_ids?.find((x: any) => x.policy === "signed")?.id || "",
    };
  }
  const v = await request(p, "/" + id);
  return {
    status: v.readyToStream ? 4 : v.status?.state === "error" ? 5 : 2,
    duration: v.duration || 0,
  };
}
export async function signedUrl(p: Provider, id: string, playbackId?: string) {
  const c = await config(p);
  const exp = Math.floor(Date.now() / 1000) + 3600;
  if (p === "bunny") {
    const token = createHash("sha256")
      .update(c.tokenKey + id + exp)
      .digest("hex");
    return `https://iframe.mediadelivery.net/embed/${c.libraryId}/${id}?token=${token}&expires=${exp}`;
  }
  if (p === "mux") {
    if (!playbackId) throw new HttpsError("failed-precondition", "Missing signed playback ID");
    const b = (v: object) => Buffer.from(JSON.stringify(v)).toString("base64url");
    const payload =
      b({ alg: "RS256", typ: "JWT", kid: c.signingKeyId }) +
      "." +
      b({ sub: playbackId, aud: "v", exp });
    const pem = c.signingPrivateKey.includes("BEGIN")
      ? c.signingPrivateKey
      : Buffer.from(c.signingPrivateKey, "base64").toString();
    const token =
      payload + "." + createSign("RSA-SHA256").update(payload).sign(pem).toString("base64url");
    return `https://player.mux.com/${encodeURIComponent(playbackId)}?playback-token=${encodeURIComponent(token)}`;
  }
  const v = await request(p, "/" + id + "/token", "POST", { exp });
  return `https://customer-${encodeURIComponent(c.customerCode)}.cloudflarestream.com/${encodeURIComponent(v.token)}/iframe`;
}
