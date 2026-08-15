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

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

export interface JsonRequestOptions {
  method?: string;
  json?: unknown;
  body?: BodyInit;
  fallbackError?: string;
}

/** Authenticated JSON fetch that throws an ApiError carrying the server message and status. */
export async function requestJson<T>(
  user: SessionUser,
  getIdToken: () => Promise<string | null>,
  path: string,
  options: JsonRequestOptions = {},
): Promise<T> {
  const headers = await authHeaders(user, getIdToken);
  if (options.json !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(path, {
    method: options.method,
    headers,
    body: options.json !== undefined ? JSON.stringify(options.json) : options.body,
  });
  const data = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) throw new ApiError(data.error || options.fallbackError || "Request failed", response.status);
  return data;
}
