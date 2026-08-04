"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/providers";

export function AccountPage() {
  const { user, ready, logout, firebaseEnabled } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  if (!ready) return <main className="page-shell"><div className="skeleton-block" /></main>;
  if (!user) return <main className="page-shell gate-page"><h1>Your account is signed out.</h1><Link className="button button-primary" href="/login">Sign in</Link></main>;
  return (
    <main className="page-shell account-page"><header className="page-heading"><p className="eyebrow">Account</p><h1>Welcome back.</h1><p>{user.email}</p></header>{params.get("verify") && !user.verified && <div className="notice"><strong>Verify your email</strong><p>Use the message sent by Firebase, then sign in again to refresh verification.</p></div>}{user.demo && <div className="notice"><strong>Local demo session</strong><p>This account exists only in this browser. Production uses Firebase Authentication and verified email.</p></div>}<section className="account-grid"><Link href="/account/orders"><span>01</span><h2>Order history</h2><p>Review your stored COD orders and current status.</p></Link><Link href="/fit-guide"><span>02</span><h2>Fit guide</h2><p>Compare the provisional M, L, and XL garment measurements.</p></Link><Link href="/privacy"><span>03</span><h2>Privacy & account data</h2><p>Learn about access, export, deletion, and retention.</p></Link>{user.isAdmin && <Link href="/admin"><span>04</span><h2>Admin operations</h2><p>Process orders and manage launch configuration.</p></Link>}</section><button className="button button-secondary" onClick={() => logout().then(() => router.push("/"))}>Sign out{!firebaseEnabled ? " of demo" : ""}</button></main>
  );
}

