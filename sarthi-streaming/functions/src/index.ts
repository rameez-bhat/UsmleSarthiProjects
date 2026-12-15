import { permissions, managePermissions } from "./auth/permissions";
import { deleteVideo } from "./videos/deleteVideo";
import { viewAs } from "./auth/viewAs";
import { encryptionKey, settings, saveSettings } from "./providers/settings";
import { apiKey, tokenKey } from "./bunny/client";
import {
  createUpload,
  refreshVideo,
  importVideos,
  updateVideo,
  myVideos,
  playVideo,
  listVideos,
} from "./videos/manage";
import { requireStreamingAdmin } from "./auth/authorize";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { db } from "./config/firebase";
import { grant, revoke, myGroups, grantVideos } from "./access/grants";
import { listUsers } from "./users/listUsers";
import { createGroup, updateGroupVisibility } from "./groups/createGroup";
async function list(collection: string) {
  return (await db.collection(collection).get()).docs.map((doc) => ({ ...doc.data(), id: doc.id }));
}
export const streamingAdmin = onCall(
  { region: "us-central1", secrets: [apiKey, tokenKey, encryptionKey] },
  async (req) => {
    if (!req.auth) throw new HttpsError("unauthenticated", "Sign in required");
    const data = req.data || {};
    if (
      ["viewAsStart", "viewAsLibrary", "viewAsPlay", "viewAsAdminRecords", "viewAsExit"].includes(
        data.action,
      )
    )
      return viewAs(req.auth.uid, data);
    if (data.action === "myGroups") return myGroups(req.auth.uid);
    if (data.action === "myVideos") return myVideos(req.auth.uid);
    if (data.action === "playVideo") return playVideo(req.auth.uid, data.id);
    const authorization = await requireStreamingAdmin(req.auth.uid);
    const allowed = await permissions(req.auth.uid, authorization.role);
    if (data.action === "authorize") return { ...authorization, permissions: allowed };
    if (["getPermissions", "savePermissions"].includes(data.action)) {
      if (!allowed.includes("managePermissions"))
        throw new HttpsError("permission-denied", "Permission management required");
      return managePermissions(req.auth.uid, data);
    }
    if (data.action === "uploadProviders" && allowed.includes("createUpload")) return settings();
    if (!allowed.includes(data.action))
      throw new HttpsError("permission-denied", "Action not permitted");
    switch (data.action) {
      case "deleteVideo":
        return deleteVideo(req.auth.uid, authorization.role, data);
      case "deletionHistory":
        return list("VideoDeletionHistory");
      case "activityHistory":
        return list("ActivityHistory");
      case "providerSettings":
        return settings();
      case "saveProviderSettings":
        if (authorization.role === "CustomerSupport")
          throw new HttpsError("permission-denied", "Admin role required");
        return saveSettings(data, req.auth.uid);
      case "authorize":
        return authorization;
      case "videos":
        return listVideos();
      case "createUpload":
        return createUpload(data.title, req.auth.uid, data.provider);
      case "refreshVideo":
        return refreshVideo(data.id);
      case "importVideos":
        return importVideos(data.page);
      case "updateVideo":
        return updateVideo(data);
      case "previewVideo":
        return playVideo(req.auth.uid, data.id, true);
      case "groups":
        return list("VideoGroups");
      case "grants":
        return list("AccessGrants");
      case "users":
        return listUsers(typeof data.search === "string" ? data.search : "");
      case "createGroup":
        return createGroup(data.name, req.auth.uid, data.visibility);
      case "updateGroupVisibility":
        return updateGroupVisibility(data.id, data.visibility, req.auth.uid);
      case "grantVideos":
        return grantVideos(data.userId, data.videoIds, req.auth.uid);
      case "grant":
        return grant(data.userId, data.groupIds, req.auth.uid);
      case "revoke":
        return revoke(data.id, req.auth.uid);
      default:
        throw new HttpsError("invalid-argument", "Unknown action");
    }
  },
);
