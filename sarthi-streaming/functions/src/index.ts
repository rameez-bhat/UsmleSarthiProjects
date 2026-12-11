import { encryptionKey, settings, saveSettings } from "./providers/settings";
import { apiKey, tokenKey } from "./bunny/client";
import { createUpload, refreshVideo, importVideos, updateVideo, myVideos, playVideo, listVideos } from "./videos/manage";
import { requireStreamingAdmin } from "./auth/authorize";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { db } from "./config/firebase";
import { grant, revoke, myGroups } from "./access/grants";
import { listUsers } from "./users/listUsers";
import { createGroup } from "./groups/createGroup";
async function list(collection: string) { return (await db.collection(collection).limit(100).get()).docs.map(doc => ({ ...doc.data(), id: doc.id })); }
export const streamingAdmin = onCall({ region: "us-central1", secrets: [apiKey, tokenKey, encryptionKey] }, async (req) => {
    if (!req.auth)
        throw new HttpsError("unauthenticated", "Sign in required");
    const data = req.data || {};
    if (data.action === "myGroups")
        return myGroups(req.auth.uid);
    if (data.action === "myVideos") return myVideos(req.auth.uid);
    if (data.action === "playVideo") return playVideo(req.auth.uid, data.id);
    const authorization = await requireStreamingAdmin(req.auth.uid);
    switch (data.action) {
        case "providerSettings": return settings();
        case "saveProviderSettings": if(authorization.role === "CustomerSupport") throw new HttpsError("permission-denied","Admin role required"); return saveSettings(data,req.auth.uid);
        case "authorize": return authorization;
        case "videos": return listVideos();
        case "createUpload": return createUpload(data.title, req.auth.uid, data.provider);
        case "refreshVideo": return refreshVideo(data.id);
        case "importVideos": return importVideos(data.page);
        case "updateVideo": return updateVideo(data);
        case "previewVideo": return playVideo(req.auth.uid, data.id, true);
        case "groups": return list("VideoGroups");
        case "grants": return list("AccessGrants");
        case "users": return listUsers();
        case "createGroup": return createGroup(data.name, req.auth.uid);
        case "grant": return grant(data.userId, data.groupIds, req.auth.uid);
        case "revoke": return revoke(data.id, req.auth.uid);
        default: throw new HttpsError("invalid-argument", "Unknown action");
    }
});
