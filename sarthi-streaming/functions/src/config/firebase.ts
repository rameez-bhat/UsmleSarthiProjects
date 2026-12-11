import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
export const app = initializeApp();
export const db = getFirestore(app, "sarthistreaming");
export const legacy = getFirestore(app);
export const stamp = () => FieldValue.serverTimestamp();
