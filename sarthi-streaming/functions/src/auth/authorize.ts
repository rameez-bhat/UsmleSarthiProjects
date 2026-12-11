import { HttpsError } from "firebase-functions/v2/https";
import { legacy } from "../config/firebase";

const ADMIN_ROLES = new Set(["Admin", "SuperAdmin", "CustomerSupport"]);

export async function requireStreamingAdmin(uid: string) {
  const snapshot = await legacy.collection("UsersRoles").where("uid", "==", uid).limit(2).get();
  if (snapshot.size !== 1) {
    throw new HttpsError("permission-denied", "Missing or ambiguous user role");
  }
  const data = snapshot.docs[0].data();
  const superadmin = data.superadmin === true || data.Role === "SuperAdmin";
  if (!superadmin && !ADMIN_ROLES.has(data.Role)) {
    throw new HttpsError("permission-denied", "Administrator access required");
  }
  return { ok: true, role: superadmin ? "SuperAdmin" : data.Role };
}
