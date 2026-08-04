"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CartDrawer } from "@/components/cart-drawer";
import { useAuth, useCart } from "@/components/providers";

const links = [
  ["New drop", "/new-drops"],
  ["Shop", "/shop"],
  ["Sale", "/sale"],
  ["Lookbook", "/lookbook"],
  ["Fit guide", "/fit-guide"],
];

export function SiteHeader() {
  const pathname = usePathname();
  const { user } = useAuth();
  const { announcement } = useCart();
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current) return;
    if (open && !dialog.current.open) dialog.current.showModal();
    if (!open && dialog.current.open) dialog.current.close();
  }, [open]);
  return (
    <>
      <div className="announcement">{announcement}</div>
      <header className="site-header">
        <button className="menu-button" onClick={() => setOpen(true)} aria-label="Open navigation">Menu</button>
        <Link className="wordmark" href="/" aria-label="Zebrer home"><span>Z</span>ZEBRER</Link>
        <nav className="desktop-nav" aria-label="Primary navigation">{links.map(([label, href]) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}</Link>)}</nav>
        <div className="header-actions"><Link className="header-action account-link" href={user ? "/account" : "/login"}>{user ? "Account" : "Sign in"}</Link><CartDrawer /></div>
      </header>
      <dialog className="mobile-menu" ref={dialog} onClose={() => setOpen(false)}>
        <div className="mobile-menu-panel"><header><Link className="wordmark" href="/" onClick={() => setOpen(false)}>ZEBRER</Link><button className="icon-button" onClick={() => setOpen(false)} aria-label="Close navigation">×</button></header><nav>{links.map(([label, href], index) => <Link key={href} href={href} onClick={() => setOpen(false)}><span>0{index + 1}</span>{label}</Link>)}<Link href={user ? "/account" : "/login"} onClick={() => setOpen(false)}><span>06</span>{user ? "Account" : "Sign in"}</Link></nav><p>Wear Your Story · Pakistan</p></div>
      </dialog>
    </>
  );
}
