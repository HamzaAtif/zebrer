"use client";

import type { SessionUser } from "@/components/providers";
import { getToken as getAppCheckToken } from "firebase/app-check";
import { getFirebaseClient } from "@/lib/firebase/client";

export async function authHeaders(user: SessionUser, getIdToken: () => Promise<string | null>): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  const token = await getIdToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const appCheck = getFirebaseClient()?.appCheck;
  if (appCheck) headers["X-Firebase-AppCheck"] = (await getAppCheckToken(appCheck)).token;
  if (token) return headers;
  if (user.demo) {
    headers["x-zebrer-demo-user"] = user.uid;
    headers["x-zebrer-demo-email"] = user.email;
    if (user.isAdmin) headers["x-zebrer-demo-admin"] = "1";
    return headers;
  }
  return headers;
}
