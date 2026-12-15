import { HttpsError } from "firebase-functions/v2/https";
import { db, stamp } from "../config/firebase";
import { requireStreamingAdmin } from "./authorize";
export const actions = [
  "videos",
  "createUpload",
  "refreshVideo",
  "importVideos",
  "updateVideo",
  "previewVideo",
  "deleteVideo",
  "groups",
  "createGroup",
  "updateGroupVisibility",
  "grants",
  "users",
  "grant",
  "grantVideos",
  "revoke",
  "deletionHistory",
  "activityHistory",
];
export async function permissions(uid: string, role: string): Promise<string[]> {
  if (role !== "CustomerSupport")
    return [...actions, "providerSettings", "saveProviderSettings", "managePermissions"];
  const values = (await db.collection("StaffPermissions").doc(uid).get()).get("actions");
  return Array.isArray(values) ? actions.filter((a) => values.includes(a)) : [];
}
export async function managePermissions(actor: string, data: Record<string, unknown>) {
  const uid = data.userId;
  if (typeof uid !== "string" || !uid || uid.includes("/"))
    throw new HttpsError("invalid-argument", "Invalid user");
  const targetAuthorization = await requireStreamingAdmin(uid);

console.log("MatchFlix permission target", {
  actorUid: actor,
  targetUid: uid,
  targetRole: targetAuthorization.role,
});

if (targetAuthorization.role !== "CustomerSupport") {
  throw new HttpsError(
    "permission-denied",
    `Permissions can only be assigned to CustomerSupport users. Selected role: ${targetAuthorization.role}`,
  );
}
  const ref = db.collection("StaffPermissions").doc(uid);
  if (data.action === "getPermissions") return permissions(uid, "CustomerSupport");
  if (!Array.isArray(data.permissions) || !data.permissions.every((a) => actions.includes(a)))
    throw new HttpsError("invalid-argument", "Invalid permissions");
  await db.runTransaction(async (tx) => {
    const old = await tx.get(ref);
    tx.set(ref, {
      actions: [...new Set(data.permissions as string[])],
      updatedBy: actor,
      updatedAt: stamp(),
    });
    tx.set(db.collection("ActivityHistory").doc(), {
      action: "savePermissions",
      actorUid: actor,
      targetUid: uid,
      previous: old.get("actions") || [],
      permissions: data.permissions,
      createdAt: stamp(),
    });
  });
  return { ok: true };
}
