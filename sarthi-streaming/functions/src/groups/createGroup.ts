import { HttpsError } from "firebase-functions/v2/https";
import { db, stamp } from "../config/firebase";
export async function createGroup(name: unknown, actor: string) {
    if (typeof name !== "string" || !name.trim() || name.length > 150)
        throw new HttpsError("invalid-argument", "Invalid group name");
    return { id: (await db.collection("VideoGroups").add({ name: name.trim(), active: true, createdAt: stamp(), createdBy: actor })).id };
}
