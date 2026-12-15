import { HttpsError } from "firebase-functions/v2/https";
import { legacy } from "../config/firebase";

const ADMIN_ROLES = new Set([
  "Admin",
  "SuperAdmin",
  "CustomerSupport",
]);

export async function requireStreamingAdmin(uid: string) {
  const snapshot = await legacy
    .collection("UsersRoles")
    .where("uid", "==", uid)
    .limit(2)
    .get();

  if (snapshot.size !== 1) {
    console.error("MatchFlix role lookup failed", {
      uid,
      recordsFound: snapshot.size,
    });

    throw new HttpsError(
      "permission-denied",
      "Missing or ambiguous user role",
    );
  }

  const data = snapshot.docs[0].data();

  const role = String(data.Role ?? data.role ?? "").trim();

  const isSuperAdmin =
    data.superadmin === true || role === "SuperAdmin";

  const resolvedRole = isSuperAdmin ? "SuperAdmin" : role;

  console.log("MatchFlix authorization", {
    uid,
    role,
    resolvedRole,
    isSuperAdmin,
  });

  if (!ADMIN_ROLES.has(resolvedRole)) {
    throw new HttpsError(
      "permission-denied",
      "MatchFlix: Invalid administrator role",
    );
  }

  return {
    ok: true,
    role: resolvedRole,
  };
}