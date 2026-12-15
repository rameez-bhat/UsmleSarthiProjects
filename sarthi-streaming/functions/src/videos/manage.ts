import { HttpsError } from "firebase-functions/v2/https";
import { db, stamp } from "../config/firebase";
import { myGroups, myVideoIds, validId } from "../access/grants";
import { request, createRemote, remoteStatus, signedUrl } from "../providers/client";
import { provider, uploadProvider } from "../providers/settings";
import { BunnyVideo } from "../bunny/client";
const videos = db.collection("Videos");
function idOf(id: unknown): string {
  if (typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(id))
    throw new HttpsError("invalid-argument", "Invalid video ID");
  return id;
}
function titleOf(title: unknown): string {
  if (typeof title !== "string" || !title.trim() || title.length > 250)
    throw new HttpsError("invalid-argument", "Invalid title");
  return title.trim();
}
export async function createUpload(title: unknown, uid: string, choice: unknown) {
  const name = titleOf(title),
    p = await uploadProvider(choice),
    v = await createRemote(p, name);
  const id = p === "bunny" ? idOf(v.remoteId) : videos.doc().id;
  await videos.doc(id).set({
    title: name,
    provider: p,
    remoteId: v.remoteId,
    groupIds: [],
    published: false,
    status: v.status,
    createdBy: uid,
    createdAt: stamp(),
  });
  return { id, ...v.upload };
}
export async function refreshVideo(id: unknown) {
  const ref = videos.doc(idOf(id)),
    doc = await ref.get();
  if (!doc.exists) throw new HttpsError("not-found", "Video missing");
  if (doc.get("deletionState"))
    throw new HttpsError("failed-precondition", "Video deletion in progress");
  const p = provider(doc.get("provider") || "bunny");
  const v = await remoteStatus(p, idOf(doc.get("remoteId") || doc.id), doc.get("assetId"));
  await ref.update({ ...v, updatedAt: stamp() });
  return v;
}
export async function importVideos(page: unknown) {
  const p = Number(page || 1);
  if (!Number.isSafeInteger(p) || p < 1) throw new HttpsError("invalid-argument", "Invalid page");
  const result = (await request("bunny", `?page=${p}&itemsPerPage=50`)) as {
    items: BunnyVideo[];
    totalItems: number;
  };
  for (const v of result.items) {
    const id = idOf(v.guid);
    await db.runTransaction(async (tx) => {
      const ref = videos.doc(id);
      const existing = await tx.get(ref);
      if (!existing.exists)
        tx.set(ref, {
          title: v.title,
          bunnyVideoId: id,
          groupIds: [],
          published: false,
          status: v.status,
          duration: v.length,
          createdAt: stamp(),
        });
      else tx.update(ref, { status: v.status, duration: v.length });
    });
  }
  return { count: result.items.length, more: p * 50 < result.totalItems };
}
export async function updateVideo(data: Record<string, unknown>) {
  const id = idOf(data.id);
  const title = titleOf(data.title);
  const groups = data.groupIds;
  if (
    !Array.isArray(groups) ||
    groups.length > 100 ||
    !groups.every(validId) ||
    typeof data.published !== "boolean"
  )
    throw new HttpsError("invalid-argument", "Invalid video settings");
  const ref = videos.doc(id);
  const existing = await ref.get();
  if (!existing.exists) throw new HttpsError("not-found", "Video missing");
  if (existing.get("deletionState"))
    throw new HttpsError("failed-precondition", "Video deletion in progress");
  if (data.published && !groups.length)
    throw new HttpsError(
      "failed-precondition",
      "Assign at least one video group before publishing",
    );
  if (data.published && existing.get("status") !== 4)
    throw new HttpsError(
      "failed-precondition",
      "Video is not ready. Refresh encoding status before publishing",
    );
  for (const group of groups)
    if (!(await db.collection("VideoGroups").doc(group).get()).exists)
      throw new HttpsError("not-found", "Group missing");
  await ref.update({
    title,
    groupIds: [...new Set(groups)],
    published: data.published,
    description: String(data.description ?? "").slice(0, 5000),
    updatedAt: stamp(),
  });
  return { ok: true };
}
export async function myVideos(uid: string) {
  const groups = new Set((await myGroups(uid)).map((g) => g.id));
  const result = new Map<string, { id: string; title: string; description: string }>();
  const ids = [...groups];
  for (let i = 0; i < ids.length; i += 30) {
    const snap = await videos.where("groupIds", "array-contains-any", ids.slice(i, i + 30)).get();
    for (const doc of snap.docs)
      if (!doc.get("deletionState") && doc.get("published") === true && doc.get("status") === 4)
        result.set(doc.id, {
          id: doc.id,
          title: doc.get("title"),
          description: doc.get("description") || "",
        });
  }
  const direct = await myVideoIds(uid);
  for (let i = 0; i < direct.length; i += 100) {
    const docs = await db.getAll(...direct.slice(i, i + 100).map((id) => videos.doc(id)));
    for (const doc of docs)
      if (
        doc.exists &&
        !doc.get("deletionState") &&
        doc.get("published") === true &&
        doc.get("status") === 4
      )
        result.set(doc.id, {
          id: doc.id,
          title: doc.get("title"),
          description: doc.get("description") || "",
        });
  }
  return [...result.values()];
}
export async function playVideo(uid: string, value: unknown, admin = false) {
  const id = idOf(value);
  let doc = await videos.doc(id).get();
  if (!doc.exists) throw new HttpsError("not-found", "Video missing");
  if (doc.get("deletionState"))
    throw new HttpsError("failed-precondition", "Video deletion in progress");
  if (admin && doc.get("status") !== 4) {
    const status = await refreshVideo(id);
    if (status.status !== 4)
      throw new HttpsError(
        "failed-precondition",
        `Provider reports status ${status.status}. ${status.status === 0 ? "Upload has not been received. Check the provider dashboard or upload the original file again." : "Video is not ready for playback."}`,
      );
    doc = await videos.doc(id).get();
  }
  if (doc.get("status") !== 4) throw new HttpsError("failed-precondition", "Video not ready");
  if (!admin) {
    const groups = new Set((await myGroups(uid)).map((g) => g.id));
    if (
      doc.get("published") !== true ||
      (!((doc.get("groupIds") || []) as string[]).some((g) => groups.has(g)) &&
        !(await myVideoIds(uid)).includes(id))
    )
      throw new HttpsError("permission-denied", "Video access required");
  }
  return {
    url: await signedUrl(
      provider(doc.get("provider") || "bunny"),
      idOf(doc.get("remoteId") || id),
      doc.get("playbackId"),
    ),
  };
}
export async function listVideos() {
  const snap = await videos.get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
