import { defineSecret } from "firebase-functions/params";
import { HttpsError } from "firebase-functions/v2/https";
import { createHash } from "node:crypto";
export const apiKey = defineSecret("BUNNY_STREAM_API_KEY");
export const tokenKey = defineSecret("BUNNY_STREAM_TOKEN_KEY");
export const libraryId = "831243";
export const cdn = "vz-57ab4426-a4c.b-cdn.net";
export type BunnyVideo = {
  guid: string;
  title: string;
  status: number;
  length: number;
  thumbnailFileName?: string;
};
export async function bunny<T>(path: string, method = "GET", body?: object): Promise<T> {
  const response = await fetch(`https://video.bunnycdn.com/library/${libraryId}/videos${path}`, {
    method,
    headers: { AccessKey: apiKey.value(), "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new HttpsError("unavailable", `Bunny API returned ${response.status}`);
  return (await response.json()) as T;
}
export function uploadCredentials(id: string) {
  const expires = Math.floor(Date.now() / 1000) + 86400;
  return {
    id,
    libraryId,
    expires,
    signature: createHash("sha256")
      .update(libraryId + apiKey.value() + expires + id)
      .digest("hex"),
  };
}
export function playbackUrl(id: string) {
  const expires = Math.floor(Date.now() / 1000) + 3600;
  const token = createHash("sha256")
    .update(tokenKey.value() + id + expires)
    .digest("hex");
  return `https://iframe.mediadelivery.net/embed/${libraryId}/${id}?token=${token}&expires=${expires}`;
}
