import { legacy } from "../config/firebase";

export async function listUsers(search: string = "") {
  const usersRef = legacy.collection("Users");
  const searchTerm = search.trim();

  const mapUser = (doc: FirebaseFirestore.QueryDocumentSnapshot) => {
    const data = doc.data();

    return {
      createdAt: data.createdAt ?? null,

      id: doc.id,

      uid: data.uid || doc.id,

      name: data.displayName || data.DisplayNamePre || data.Name || data.name || "",

      displayName: data.displayName || data.DisplayNamePre || data.Name || data.name || "",

      email: data.email || data.Email || "",

      role: data.Role || data.role || "Default",

      studentUniqueId: data.StudentUniqueId || null,

      phoneNumber: data.phoneNumber || "",

      emailVerified: data.emailVerified === true,
    };
  };

  // Initial page: load the latest 100 users.
  if (!searchTerm) {
    const snapshot = await usersRef.orderBy("createdAt", "desc").limit(100).get();

    return snapshot.docs.map(mapUser);
  }

  // Search across the database using email and displayName.
  const searchValues = [
    ...new Set([
      searchTerm,
      searchTerm.toLowerCase(),
      searchTerm.toUpperCase(),
      searchTerm.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase()),
    ]),
  ];

  const queries = searchValues.flatMap((value) => [
    usersRef
      .where("email", ">=", value)
      .where("email", "<=", value + "\uf8ff")
      .limit(100)
      .get(),

    usersRef
      .where("displayName", ">=", value)
      .where("displayName", "<=", value + "\uf8ff")
      .limit(100)
      .get(),
  ]);

  const snapshots = await Promise.all(queries);

  const uniqueUsers = new Map<string, ReturnType<typeof mapUser>>();

  snapshots.forEach((snapshot) => {
    snapshot.docs.forEach((doc) => {
      uniqueUsers.set(doc.id, mapUser(doc));
    });
  });

  return Array.from(uniqueUsers.values()).sort((a, b) => a.name.localeCompare(b.name));
}
