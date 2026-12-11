import { legacy } from "../config/firebase";
export async function listUsers() {
    return (await legacy.collection("Users").limit(100).get()).docs.map(doc => ({ id: doc.id, name: doc.get("Name") || doc.get("name") || "", email: doc.get("Email") || doc.get("email") || "" }));
}
