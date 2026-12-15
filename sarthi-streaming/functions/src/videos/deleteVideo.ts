import { getAuth } from "firebase-admin/auth";
import { HttpsError } from "firebase-functions/v2/https";
import { app, db, stamp } from "../config/firebase";
import { request } from "../providers/client";
import { provider } from "../providers/settings";
export async function deleteVideo(uid: string, role: string, data: Record<string, unknown>) {
  const id = data.id;
  if (typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(id) || data.confirmed !== true)
    throw new HttpsError("invalid-argument", "Confirm video deletion");
  const actor = await getAuth(app).getUser(uid);
  const ref = db.collection("Videos").doc(id);
  const audit = db.collection("VideoDeletionHistory").doc();
  const video = await db.runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    if (!doc.exists) throw new HttpsError("not-found", "Video missing");
    if (doc.get("deletionState") === "pending")
      throw new HttpsError(
        "failed-precondition",
        "Deletion already pending; reconcile with provider before retrying",
      );
    const v = doc.data()!;
    tx.update(ref, { deletionState: "pending" });
    tx.set(audit, {
      videoId: id,
      title: v.title || "Untitled",
      provider: v.provider || "bunny",
      remoteId: v.remoteId || id,
      assetId: v.assetId || null,
      wasPublished: v.published ?? false,
      deletedBy: { uid, role, displayName: actor.displayName || "", email: actor.email || "" },
      reason: String(data.reason || "").slice(0, 1000),
      requestedAt: stamp(),
      status: "pending",
    });
    return v;
  });
  try {
    const p = provider(video.provider || "bunny");
    const remote = encodeURIComponent(video.remoteId || id);
    if (p === "mux") {
      const upload = video.assetId ? null : await request(p, "/uploads/" + remote);
      const asset = video.assetId || upload?.asset_id;
      if (asset) await request(p, "/assets/" + encodeURIComponent(asset), "DELETE");
      else {
        await request(p, "/uploads/" + remote + "/cancel", "PUT");
        const after = await request(p, "/uploads/" + remote);
        if (after?.asset_id)
          await request(p, "/assets/" + encodeURIComponent(after.asset_id), "DELETE");
        else if (!["cancelled", "errored", "timed_out"].includes(after?.status))
          throw new Error("Upload cancellation not confirmed");
      }
    } else await request(p, "/" + remote, "DELETE");
    const grants = await db.collection("AccessGrants").where("videoId", "==", id).get();
    for (const grant of grants.docs)
      await grant.ref.update({ status: "revoked", revokedAt: stamp(), revokedBy: uid });
    const batch = db.batch();
    batch.update(audit, { status: "deleted", providerDeleted: true, deletedAt: stamp() });
    batch.delete(ref);
    await batch.commit();
    return { ok: true };
  } catch (error) {
    await audit.update({ status: "failed", failedAt: stamp(), error: String(error).slice(0, 500) });
    await ref.update({ deletionState: "failed" });
    throw new HttpsError(
      "unavailable",
      "Deletion incomplete. Video blocked; check provider and retry.",
    );
  }
}
