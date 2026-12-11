import { getAuth } from "firebase-admin/auth";
import { HttpsError } from "firebase-functions/v2/https";
import { app, db, stamp } from "../config/firebase";
export function validId(value: unknown): value is string { return typeof value === "string" && value.length > 0 && value.length <= 128 && !value.includes("/") && value !== "." && value !== ".."; }
export async function grant(userId: unknown, groupIds: unknown, actor: string) {
    if (!validId(userId) || !Array.isArray(groupIds) || !groupIds.length || groupIds.length > 100 || !groupIds.every(validId))
        throw new HttpsError("invalid-argument", "Invalid user or groups");
    await getAuth(app).getUser(userId);
    const ids: string[] = [...new Set<string>(groupIds)];
    const batch = db.batch();
    for (const groupId of ids) {
        if (!(await db.collection("VideoGroups").doc(groupId).get()).exists)
            throw new HttpsError("not-found", "Group missing");
        const id = Buffer.from(JSON.stringify([userId, groupId, "manual"])).toString("base64url");
        batch.set(db.collection("AccessGrants").doc(id), { userId, groupId, source: "manual", status: "active", updatedAt: stamp(), updatedBy: actor }, { merge: true });
    }
    await batch.commit();
    return { ok: true };
}
export async function revoke(id: unknown, actor: string) {
    if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,1000}$/.test(id))
        throw new HttpsError("invalid-argument", "Invalid grant ID");
    const ref = db.collection("AccessGrants").doc(id);
    await db.runTransaction(async (tx) => { const snap = await tx.get(ref); if (!snap.exists || snap.get("source") !== "manual")
        throw new HttpsError("permission-denied", "Only manual grants can be revoked here"); tx.update(ref, { status: "revoked", updatedAt: stamp(), updatedBy: actor }); });
    return { ok: true };
}
export async function myGroups(uid: string) {
    const grants = await db.collection("AccessGrants").where("userId", "==", uid).get();
    const now = Date.now();
    const ids = [...new Set<string>(grants.docs.filter(g => g.get("status") === "active" && (!g.get("accessStartsAt") || g.get("accessStartsAt").toMillis() <= now) && (!g.get("accessExpiresAt") || g.get("accessExpiresAt").toMillis() > now)).map(g => g.get("groupId")).filter(validId))];
    if (!ids.length)
        return [];
    const groups = await db.getAll(...ids.map(id => db.collection("VideoGroups").doc(id)));
    return groups.filter(g => g.exists && g.get("active") !== false).map(g => ({ id: g.id, name: g.get("name") }));
}
