import { HttpsError } from "firebase-functions/v2/https";
import { db, stamp } from "../config/firebase";
export async function createGroup(
  name: unknown,
  actor: string,
  visibility: unknown = "restricted",
) {
  if (typeof name !== "string" || !name.trim() || name.length > 150)
    throw new HttpsError("invalid-argument", "Invalid group name");
  return {
    id: (
      await db.collection("VideoGroups").add({
        name: name.trim(),
        active: true,
        visibility: checkedVisibility(visibility),
        createdAt: stamp(),
        createdBy: actor,
      })
    ).id,
  };
}

function checkedVisibility(value: unknown) {
  if (value !== "public" && value !== "restricted")
    throw new HttpsError("invalid-argument", "Invalid visibility");
  return value;
}
export async function updateGroupVisibility(id: unknown, visibility: unknown, actor: string) {
  if (typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(id))
    throw new HttpsError("invalid-argument", "Invalid group ID");
  await db
    .collection("VideoGroups")
    .doc(id)
    .update({ visibility: checkedVisibility(visibility), updatedAt: stamp(), updatedBy: actor });
  return { ok: true };
}
