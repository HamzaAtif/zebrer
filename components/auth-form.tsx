"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/providers";

type Mode = "login" | "signup" | "reset";

function safeAuthMessage(error: unknown) {
  const message = error instanceof Error ? error.message : "Unable to continue";
  if (message.startsWith("Firebase:")) return "We could not complete that request. Check your details or try again later.";
  return message;
}

export function AuthForm({ mode }: { mode: Mode }) {
  const { login, signup, resetPassword, loginWithGoogle, firebaseEnabled } = useAuth();
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setBusy(true); setStatus("");
    const data = new FormData(event.currentTarget); const email = String(data.get("email")); const password = String(data.get("password") || "");
    try {
      if (mode === "login") await login(email, password);
      else if (mode === "signup") await signup(email, password);
      else { await resetPassword(email); setStatus("If an account exists, password-reset instructions have been sent."); setBusy(false); return; }
      router.push(mode === "signup" && firebaseEnabled ? "/account?verify=1" : "/account");
    } catch (error) { setStatus(safeAuthMessage(error)); } finally { setBusy(false); }
  };
  const title = mode === "login" ? "Sign in" : mode === "signup" ? "Create your account" : "Reset your password";
  return (
    <main className="auth-page page-shell"><section className="auth-card"><p className="eyebrow">Account required for checkout</p><h1>{title}</h1><p>{firebaseEnabled ? "Your account protects order history and lets your bag follow you across devices." : "Firebase credentials are not configured, so this local build uses a clearly isolated demo session. No production account is created."}</p><form onSubmit={submit}><label className="field"><span>Email</span><input type="email" name="email" autoComplete="email" required /></label>{mode !== "reset" && <label className="field"><span>Password</span><input type="password" name="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} required /></label>}<button className="button button-primary full" disabled={busy}>{busy ? "Please wait…" : title}</button>{status && <p className="form-status" role="status">{status}</p>}</form>{mode !== "reset" && process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH === "true" && <button className="button button-secondary full" onClick={() => loginWithGoogle().then(() => router.push("/account")).catch((error) => setStatus(safeAuthMessage(error)))}>Continue with Google</button>}<div className="auth-links">{mode === "login" && <><Link href="/signup">Create an account</Link><Link href="/forgot-password">Forgot password?</Link></>}{mode === "signup" && <Link href="/login">Already have an account?</Link>}{mode === "reset" && <Link href="/login">Return to sign in</Link>}</div></section></main>
  );
}

