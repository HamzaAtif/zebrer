import "server-only";
import { applicationDefault, cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getAppCheck } from "firebase-admin/app-check";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

function hasServiceAccount() {
  return Boolean(process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY);
}

export function firebaseServerAvailable() {
  return Boolean(process.env.FIRESTORE_EMULATOR_HOST || hasServiceAccount() || process.env.GOOGLE_APPLICATION_CREDENTIALS);
}

function getAdminApp(): App {
  if (getApps().length) return getApps()[0]!;
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "zebrer-local";
  if (process.env.FIRESTORE_EMULATOR_HOST) return initializeApp({ projectId });
  if (hasServiceAccount()) {
    return initializeApp({
      credential: cert({
        projectId,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
      }),
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    });
  }
  return initializeApp({ credential: applicationDefault(), projectId });
}

export function adminServices() {
  const app = getAdminApp();
  return { auth: getAuth(app), appCheck: getAppCheck(app), db: getFirestore(app), storage: getStorage(app) };
}
