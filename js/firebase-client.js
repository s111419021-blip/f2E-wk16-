import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const isConfigured = ["apiKey", "authDomain", "projectId", "appId"]
  .every((field) => typeof firebaseConfig[field] === "string" && firebaseConfig[field].trim());

const app = isConfigured ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

export async function requireUser() {
  if (!auth) throw new Error("需要先設定 Firebase。");
  await auth.authStateReady();
  if (!auth.currentUser) throw new Error("請使用 Google 登入。");
  return auth.currentUser;
}
