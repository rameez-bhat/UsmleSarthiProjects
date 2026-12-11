import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFunctions, httpsCallable } from "firebase/functions";
const app = initializeApp({
  apiKey: import.meta.env.VITE_APP_FIREBASE_apiKey,
  authDomain: import.meta.env.VITE_APP_FIREBASE_authDomain,
  projectId: import.meta.env.VITE_APP_FIREBASE_projectId,
  appId: import.meta.env.VITE_APP_FIREBASE_appId,
});
export const auth = getAuth(app);
const functions = getFunctions(app, "us-central1");
export async function api<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  return (await httpsCallable(functions, "streamingAdmin")({ action, ...payload })).data as T;
}
