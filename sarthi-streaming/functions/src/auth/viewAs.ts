import { permissions } from "./permissions";
import { getAuth } from "firebase-admin/auth";
import { HttpsError } from "firebase-functions/v2/https";
import { app, db, stamp } from "../config/firebase";
import { requireStreamingAdmin } from "./authorize";
import { myVideos, playVideo } from "../videos/manage";
import { validId } from "../access/grants";

export async function viewAs(actor: string, data: Record<string, unknown>) {
  const admin = await requireStreamingAdmin(actor);
  if (!["Admin", "SuperAdmin"].includes(admin.role))
    throw new HttpsError("permission-denied", "Admin role required");
  const uid = data.userId;
  if (!validId(uid) || uid === actor)
    throw new HttpsError("invalid-argument", "Select another user");
  const target = await getAuth(app).getUser(uid);
  if (target.disabled) throw new HttpsError("permission-denied", "Target account disabled");
  // Fail closed on ambiguous role records, including for ordinary administrators.
  const { legacy } = await import("../config/firebase");
  const roles = await legacy.collection("UsersRoles").where("uid", "==", uid).limit(2).get();
  if (roles.size > 1) throw new HttpsError("permission-denied", "Ambiguous target role");
  const r = roles.docs[0]?.data();
  const role =
    r?.superadmin === true || r?.Role === "SuperAdmin" ? "SuperAdmin" : r?.Role || "Viewer";
  if (role === "SuperAdmin" && admin.role !== "SuperAdmin")
    throw new HttpsError("permission-denied", "Only SuperAdmin may view this account");
  const action = data.action;
  if (
    !["viewAsStart", "viewAsLibrary", "viewAsPlay", "viewAsAdminRecords", "viewAsExit"].includes(
      String(action),
    )
  )
    throw new HttpsError("invalid-argument", "Invalid view action");
  await db
    .collection("ImpersonationAudit")
    .add({ actorUid: actor, targetUid: uid, action, createdAt: stamp() });
  if (action === "viewAsExit") return { ok: true };
  if (action === "viewAsStart")
    return {
      uid,
      name: target.displayName || target.email || uid,
      role,
      isAdmin: ["Admin", "SuperAdmin", "CustomerSupport"].includes(role),
    };
  if (action === "viewAsLibrary") return myVideos(uid);
  if (action === "viewAsPlay") return playVideo(uid, data.id);
  const targetAuth = await requireStreamingAdmin(uid);
  if (!(await permissions(uid, targetAuth.role)).includes(String(data.section)))
    throw new HttpsError("permission-denied", "Target lacks permission");
  // Explicit allowlist; never expose credentials or allow mutations.
  const collections: Record<string, string> = {
    videos: "Videos",
    groups: "VideoGroups",
    grants: "AccessGrants",
  };
  const collection = collections[String(data.section)];
  if (!collection || !Object.prototype.hasOwnProperty.call(collections, String(data.section)))
    throw new HttpsError("invalid-argument", "Invalid section");
  const snap = await db.collection(collection).limit(100).get();
  return snap.docs.map((d) => ({
    id: d.id,
    title: d.get("title") || d.get("name") || "",
    status: d.get("status") ?? "",
    userId: d.get("userId") || "",
    groupId: d.get("groupId") || "",
    videoId: d.get("videoId") || "",
    published: d.get("published") === true,
  }));
}
